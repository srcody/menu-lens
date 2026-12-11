// Live pipeline for the eval harness: stage A (extract) -> stage B (enrich, batches of <= 8) -> stage C (code).
// It reuses the app's own prompt builders, validators and StageCSession, so the harness scores what users get.
// The Anthropic client is an INTERFACE (EvalClient): tests pass a fake; the real one is built in live.ts, only after the CLI guards.
// No API call, key or SDK import happens in this file.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ENRICH_BATCH_MAX_DISHES, isEvaluatedModel } from "../../app/shared/constants.js";
import { buildEnrichRequest as buildEnrichV1 } from "../../app/netlify/functions/prompts/enrich.v1.js";
import { buildEnrichRequest as buildEnrichV2 } from "../../app/netlify/functions/prompts/enrich.v2.js";
import { buildEnrichRequest as buildEnrichV3 } from "../../app/netlify/functions/prompts/enrich.v3.js";
import { buildExtractRequest } from "../../app/netlify/functions/prompts/extract.v1.js";
import type { ImageMediaType, MessagesRequestParams } from "../../app/netlify/functions/prompts/common.js";
import { validateEnrichResponse, validateMenu, type Menu } from "../../app/shared/schema.js";
import { StageCSession } from "../../app/shared/stage-c/index.js";
import { mergeEnriched } from "../../app/shared/wire.js";
import type { Usage } from "./cost.js";
import type { EnrichedDish, PredMenu } from "./types.js";

/** One model answer, reduced to what the harness needs. `model` is "" when the response did not report one. */
export interface RawResponse { model: string; stop_reason: string | null; text: string; usage: Usage }

/** Params sent upstream: the app's prompt-builder output with the model pinned. No fallbacks, betas, sampling params or prefill. */
export type EvalParams = MessagesRequestParams;

export interface BatchRequest { custom_id: string; params: EvalParams }
export type BatchItemResult = { type: "succeeded"; response: RawResponse } | { type: "errored" | "canceled" | "expired"; detail?: string };

/** Everything the harness needs from Anthropic. The real adapter is evals/harness/live.ts; tests use a fake. */
export interface EvalClient {
  send(params: EvalParams): Promise<RawResponse>;
  batchCreate(requests: BatchRequest[]): Promise<{ id: string }>;
  batchStatus(id: string): Promise<{ ended: boolean }>;
  batchResults(id: string): Promise<{ custom_id: string; result: BatchItemResult }[]>;
}

export type FailReason = "refusal" | "model_mismatch" | "schema_invalid" | "truncation" | "upstream_error";
export type Interpreted<T> = { ok: true; value: T } | { ok: false; reason: FailReason };

/** Same order as the app's stage runner: model first (F-3/F-4), then stop_reason, then parse and validate. Fails closed. */
export function interpret<T>(r: RawResponse, validate: (j: unknown) => { ok: true; value: T } | { ok: false }): Interpreted<T> {
  if (!isEvaluatedModel(r.model)) return { ok: false, reason: "model_mismatch" };
  if (r.stop_reason === "refusal") return { ok: false, reason: "refusal" };
  if (r.stop_reason === "max_tokens") return { ok: false, reason: "truncation" };
  if (r.stop_reason !== "end_turn" && r.stop_reason !== "stop_sequence") return { ok: false, reason: "upstream_error" };
  let json: unknown;
  try { json = JSON.parse(r.text); } catch { return { ok: false, reason: "schema_invalid" }; }
  const v = validate(json);
  return v.ok ? { ok: true, value: v.value } : { ok: false, reason: "schema_invalid" };
}

export interface WireBatch { ids: string[]; meta: { model: string | null; status: "ok" | "failed"; fail_reason: string | null }; body: unknown }
/** Raw per-menu answers, saved so stage C (lexicon, rules) can be re-run with zero API calls. */
export interface RawStages { menu: Menu | null; batches: WireBatch[]; language: string; enrichPromptId?: string }

/** Post-stage-C prediction from saved raw answers. Pure code: this is what --rescore re-runs. */
export function predFromRaw(raw: RawStages): PredMenu | null {
  if (!raw.menu) return null;
  if (raw.menu.status !== "ok") return { status: raw.menu.status, dishes: [] };
  const session = new StageCSession(raw.menu, { language: raw.language });
  for (const b of raw.batches) session.addBatch(b);
  const frozen = session.freeze(); // dishes no batch delivered get the C-3 fail-safe
  const byId = new Map(raw.menu.sections.flatMap((s) => s.dishes).map((d) => [d.id, d]));
  const rawB: EnrichedDish[] = [];
  for (const b of raw.batches) {
    if (b.meta.status !== "ok") continue;
    for (const w of (b.body as { dishes?: { id: string }[] } | null)?.dishes ?? []) {
      const a = byId.get(w.id);
      if (!a) continue;
      try { rawB.push(mergeEnriched(a, w as never)); } catch { /* invalid wire dish: already C-3 inside the session */ }
    }
  }
  return { status: "ok", dishes: frozen.dishes.map((d) => d.dish as EnrichedDish), rawB };
}

export const chunkIds = (ids: string[], n = ENRICH_BATCH_MAX_DISHES): string[][] => {
  const out: string[][] = [];
  for (let i = 0; i < ids.length; i += n) out.push(ids.slice(i, i + n));
  return out;
};
export const dishIds = (m: Menu): string[] => m.sections.flatMap((s) => s.dishes.map((d) => d.id));

const MEDIA: Record<string, ImageMediaType> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
/** evals/test-menus/<id>/image-N.<ext>, page order by N, at most 3 pages (stage A limit). Throws when there is none. */
export function loadMenuImages(menusDir: string, menuId: string, prefix = "image"): { mediaType: ImageMediaType; data: string }[] {
  const dir = join(menusDir, menuId);
  const files = (existsSync(dir) ? readdirSync(dir) : [])
    .map((f) => ({ f, m: new RegExp(`^${prefix}-(\\d+)\\.(jpg|jpeg|png|webp)$`, "i").exec(f) }))
    .filter((x): x is { f: string; m: RegExpExecArray } => x.m !== null)
    .sort((a, b) => Number(a.m[1]) - Number(b.m[1]))
    .slice(0, 3);
  if (!files.length) throw new Error(`no image-N file in ${dir}`);
  return files.map(({ f, m }) => ({ mediaType: MEDIA[m[2]!.toLowerCase()]!, data: readFileSync(join(dir, f)).toString("base64") }));
}

export const SAFE_LANG = "en"; // user_language for stage B text; allergen scoring does not depend on it
const pin = (p: EvalParams, model: string): EvalParams => { assertEvaluated(model); return { ...p, model: model as EvalParams["model"] }; };
export function assertEvaluated(model: string): void { if (!isEvaluatedModel(model)) throw new Error(`model "${model}" is not in EVALUATED_MODELS`); }

export const extractParams = (images: { mediaType: ImageMediaType; data: string }[], model: string): EvalParams => pin(buildExtractRequest({ images, userLanguage: SAFE_LANG }), model);
/** Stage B prompt choice for evals. Production (app/netlify/functions) stays on enrich.v1 (red-team P5); only the harness may select v2.
 *  Default for evals = enrich.v2 (the planned precision run). `--prompt enrich.v1` selects the shipped prompt. The id is saved with each menu (RawStages.enrichPromptId). */
export const ENRICH_PROMPT_BUILDERS = { "enrich.v1": buildEnrichV1, "enrich.v2": buildEnrichV2, "enrich.v3": buildEnrichV3 } as const;
export type EnrichPromptId = keyof typeof ENRICH_PROMPT_BUILDERS;
export const DEFAULT_ENRICH_PROMPT_ID: EnrichPromptId = "enrich.v2";
export const isEnrichPromptId = (x: string): x is EnrichPromptId => Object.prototype.hasOwnProperty.call(ENRICH_PROMPT_BUILDERS, x);
let activeEnrichPrompt: EnrichPromptId = DEFAULT_ENRICH_PROMPT_ID;
export const setEnrichPrompt = (id: EnrichPromptId): void => { activeEnrichPrompt = id; };
export const getEnrichPromptId = (): EnrichPromptId => activeEnrichPrompt;
export const enrichParams = (menu: Menu, ids: string[], model: string): EvalParams => pin(ENRICH_PROMPT_BUILDERS[activeEnrichPrompt]({ menu, batchDishIds: ids, userLanguage: SAFE_LANG }), model);
export const parseMenu = (r: RawResponse): Interpreted<Menu> => interpret(r, validateMenu);
export const parseEnrich = (r: RawResponse, ids: string[]): Interpreted<{ dishes: unknown[] }> => interpret(r, (j) => validateEnrichResponse(j, ids));

export interface PipelineOutput { pred: PredMenu | null; usages: Usage[]; models: string[]; raw: RawStages | null; error?: string }

/** Retry like the app: one retry after refusal, model mismatch, invalid output or an upstream error (usage of every attempt is kept: it was paid). */
async function callWithRetry<T>(client: EvalClient, params: EvalParams, parse: (r: RawResponse) => Interpreted<T>, acc: { usages: Usage[]; models: string[] }): Promise<Interpreted<T> & { resp?: RawResponse }> {
  let last: Interpreted<T> = { ok: false, reason: "upstream_error" };
  for (let attempt = 0; attempt < 2; attempt++) {
    let resp: RawResponse;
    try { resp = await client.send(params); } catch { last = { ok: false, reason: "upstream_error" }; continue; }
    acc.usages.push(resp.usage); acc.models.push(resp.model);
    last = parse(resp);
    if (last.ok) return { ...last, resp };
    if (last.reason === "truncation") return last; // B: caller splits the batch; A: caller retries bigger
  }
  return last;
}

/** Realtime path for one menu. Never throws for model or validation problems: a failed stage becomes pred null (A) or a C-3 batch (B). */
export async function runMenuRealtime(client: EvalClient, menuId: string, images: { mediaType: ImageMediaType; data: string }[], model: string): Promise<PipelineOutput> {
  const acc = { usages: [] as Usage[], models: [] as string[] };
  let a = await callWithRetry(client, extractParams(images, model), parseMenu, acc);
  if (!a.ok && a.reason === "truncation") { // PD 4.A: retry once with doubled max_tokens
    const p = extractParams(images, model);
    a = await callWithRetry(client, { ...p, max_tokens: p.max_tokens * 2 }, parseMenu, acc);
  }
  if (!a.ok) return { pred: null, ...acc, raw: null, error: `stage A failed: ${a.reason}` };
  const menu = a.value;
  const batches: WireBatch[] = [];
  if (menu.status === "ok") {
    const runIds = async (ids: string[], canSplit: boolean): Promise<void> => {
      const r = await callWithRetry(client, enrichParams(menu, ids, model), (x) => parseEnrich(x, ids), acc);
      if (r.ok) { batches.push({ ids, meta: { model: r.resp!.model, status: "ok", fail_reason: null }, body: { dishes: r.value.dishes } }); return; }
      if (r.reason === "truncation" && canSplit && ids.length > 1) { // PD 4.B: split in half, each half once
        const mid = Math.ceil(ids.length / 2);
        await runIds(ids.slice(0, mid), false); await runIds(ids.slice(mid), false); return;
      }
      batches.push({ ids, meta: { model: null, status: "failed", fail_reason: r.reason }, body: null });
    };
    for (const ids of chunkIds(dishIds(menu))) await runIds(ids, true);
  }
  const raw: RawStages = { menu, batches, language: SAFE_LANG, enrichPromptId: getEnrichPromptId() };
  return { pred: predFromRaw(raw), ...acc, raw };
}
