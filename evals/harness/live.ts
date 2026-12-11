// Live wiring: the ONLY file that imports the Anthropic SDK or reads the API key. Called only from the CLI's live path,
// after --live AND --budget AND isEvaluatedModel have passed. The key is never printed or put in an error message.
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { assertEvaluated, loadMenuImages, runMenuRealtime, type BatchItemResult, type EvalClient, type EvalParams, type RawResponse } from "./pipeline.js";
import { runBatchPipeline, type BatchOpts, type BatchOutcome } from "./batch.js";
import type { MenuEntry, PipelineRunner } from "./cli.js";
import type { Usage } from "./cost.js";

const HERE = import.meta.dirname ?? ".";
const REPO = resolve(HERE, "../..");

/** Parses KEY=VALUE lines of a dotenv file; returns only ANTHROPIC_API_KEY. Never logs. */
export function parseDotenvKey(text: string): string | undefined {
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?ANTHROPIC_API_KEY\s*=\s*(.*?)\s*$/.exec(line);
    if (m) { const v = m[1]!.replace(/^(['"])(.*)\1$/, "$2"); if (v) return v; }
  }
  return undefined;
}
/**
 * Order: process.env ANTHROPIC_API_KEY, then MENU_LENS_ANTHROPIC_API_KEY (cloud sessions drop a variable
 * named ANTHROPIC_API_KEY, so the key is stored there under this name), then git-ignored evals/.env, then repo .env.
 */
export function resolveApiEnv(env: Record<string, string | undefined>, files: string[] = [join(REPO, "evals/.env"), join(REPO, ".env")]): Record<string, string | undefined> {
  if (env.ANTHROPIC_API_KEY) return env;
  if (env.MENU_LENS_ANTHROPIC_API_KEY) return { ...env, ANTHROPIC_API_KEY: env.MENU_LENS_ANTHROPIC_API_KEY };
  for (const f of files) {
    if (!existsSync(f)) continue;
    const k = parseDotenvKey(readFileSync(f, "utf8"));
    if (k) return { ...env, ANTHROPIC_API_KEY: k };
  }
  return env;
}

const usageOf = (u: { input_tokens?: number; output_tokens?: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null } | undefined): Usage => ({
  input_tokens: u?.input_tokens ?? 0, output_tokens: u?.output_tokens ?? 0,
  cache_creation_input_tokens: u?.cache_creation_input_tokens ?? 0, cache_read_input_tokens: u?.cache_read_input_tokens ?? 0,
});
interface SdkMessage { model?: string; stop_reason?: string | null; content?: { type: string; text?: string }[]; usage?: Parameters<typeof usageOf>[0] }
const toRaw = (m: SdkMessage): RawResponse => ({ model: typeof m.model === "string" ? m.model : "", stop_reason: m.stop_reason ?? null, text: (m.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join(""), usage: usageOf(m.usage) });

/** Real adapter. The SDK is loaded from app/node_modules (the evals package has no SDK of its own) with maxRetries 0: the pipeline owns its one retry. */
export async function createRealEvalClient(apiKey: string): Promise<EvalClient> {
  let mod: { default: new (o: { apiKey: string; maxRetries: number }) => unknown };
  try { mod = await import(pathToFileURL(createRequire(join(REPO, "app/package.json")).resolve("@anthropic-ai/sdk")).href); }
  catch { throw new Error("the Anthropic SDK is not installed: run `npm ci` in app/ first"); }
  // Typed loosely on purpose: the installed SDK types predate output_config / adaptive thinking (see app/.../claude-client.ts).
  const sdk = new mod.default({ apiKey, maxRetries: 0 }) as {
    messages: { create(p: unknown): Promise<SdkMessage>; batches: {
      create(p: unknown): Promise<{ id: string }>; retrieve(id: string): Promise<{ processing_status: string }>;
      results(id: string): Promise<AsyncIterable<{ custom_id: string; result: { type: string; message?: SdkMessage } }>>; } };
  };
  const redact = (e: unknown): never => { throw new Error(String((e as Error)?.message ?? e).split(apiKey).join("[redacted]")); };
  return {
    send: (params: EvalParams) => sdk.messages.create(params).then(toRaw, redact),
    batchCreate: (requests) => sdk.messages.batches.create({ requests }).then((b) => ({ id: b.id }), redact),
    batchStatus: (id) => sdk.messages.batches.retrieve(id).then((b) => ({ ended: b.processing_status === "ended" }), redact),
    async batchResults(id) {
      const out: { custom_id: string; result: BatchItemResult }[] = [];
      try {
        for await (const r of await sdk.messages.batches.results(id))
          out.push({ custom_id: r.custom_id, result: r.result.type === "succeeded" && r.result.message ? { type: "succeeded", response: toRaw(r.result.message) } : { type: r.result.type === "canceled" || r.result.type === "expired" ? r.result.type : "errored" } });
      } catch (e) { redact(e); }
      return out;
    },
  };
}

export interface LiveRunnerOpts { model: string; batch: boolean; menusDir?: string; apiKey?: string }

/** Realtime runner for the CLI. The client is created lazily on the first menu, so nothing is built before the guards pass. */
export function makeLiveRunner(o: LiveRunnerOpts, clientFactory: (key: string) => Promise<EvalClient> = createRealEvalClient): PipelineRunner {
  assertEvaluated(o.model);
  if (!o.apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  const dir = o.menusDir ?? resolve(HERE, "../test-menus");
  let client: Promise<EvalClient> | null = null;
  return async (e: MenuEntry) => {
    let images;
    try { images = loadMenuImages(dir, e.meta.id); } catch (err) { return { pred: null, usages: [], models: [], error: (err as Error).message }; }
    client ??= clientFactory(o.apiKey!);
    const r = await runMenuRealtime(await client, e.meta.id, images, o.model);
    return { pred: r.pred, usages: r.usages, models: r.models, raw: r.raw ?? undefined, error: r.error };
  };
}

export type BatchRunner = (entries: MenuEntry[], hooks?: Pick<BatchOpts, "onBatchCreated" | "sleep" | "pollMs" | "maxWaitMs">) => Promise<BatchOutcome>;
export function makeLiveBatchRunner(o: LiveRunnerOpts & { budgetUsd: number }, clientFactory: (key: string) => Promise<EvalClient> = createRealEvalClient): BatchRunner {
  assertEvaluated(o.model);
  if (!o.apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  const dir = o.menusDir ?? resolve(HERE, "../test-menus");
  return async (entries, hooks = {}) => runBatchPipeline(await clientFactory(o.apiKey!), entries, { model: o.model, menusDir: dir, budgetUsd: o.budgetUsd, ...hooks });
}
