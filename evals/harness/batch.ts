// --batch path: Message Batches API. Round 1 = stage A for every menu in ONE batch; round 2 = stage B for every
// menu in ONE batch (chunks of <= 8 dishes, one request per chunk); stage C runs in code. Two polling rounds in total.
// Pricing: batch usage is halved in cost.ts. [Verify] whether the batch discount stacks with prompt caching: nothing here
// assumes it. The budget guard uses costNanoUpper (cache classes at full price), reports show both figures.
// Partial failure: an errored/canceled/expired request or an invalid answer fails only that menu (A) or that chunk (B, C-3
// fail-safe, scored honestly). There is no in-batch retry: rerun failed menus with --only. Latency is NOT measured here.
import { costNano, costNanoUpper, toNano, usd, type Usage } from "./cost.js";
import {
  chunkIds, dishIds, enrichParams, getEnrichPromptId, extractParams, loadMenuImages, parseEnrich, parseMenu, predFromRaw,
  type BatchRequest, type EvalClient, type PipelineOutput, type RawResponse, type RawStages, type WireBatch,
} from "./pipeline.js";
import type { MenuEntry } from "./cli.js";
import type { Menu } from "../../app/shared/schema.js";

export interface BatchOpts {
  model: string; menusDir: string; budgetUsd: number;
  sleep?: (ms: number) => Promise<void>; pollMs?: number; maxWaitMs?: number;
  onBatchCreated?: (stage: "A" | "B", batchId: string) => void;
}
export interface BatchOutcome {
  results: Map<string, PipelineOutput>; // only menus that reached a final answer; aborted menus are omitted, never faked
  aborted: boolean; abortReason: string | null; batchIds: string[];
  spentUsd: number; spentUpperUsd: number; // upper = discount does not stack with caching [Verify]
}

const ID_OK = /^[A-Za-z0-9_-]{1,64}$/; // custom_id rule of the Batches API [Verify against current docs]
const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function runRound(client: EvalClient, requests: BatchRequest[], o: BatchOpts, stage: "A" | "B"): Promise<{ id: string; byId: Map<string, { ok: true; r: RawResponse } | { ok: false; why: string }> }> {
  const { id } = await client.batchCreate(requests);
  o.onBatchCreated?.(stage, id);
  const sleep = o.sleep ?? defaultSleep, pollMs = o.pollMs ?? 30_000, maxWait = o.maxWaitMs ?? 25 * 3600_000; // batches expire after 24 h [Verify]
  for (let waited = 0; !(await client.batchStatus(id)).ended; waited += pollMs) {
    if (waited >= maxWait) throw new Error(`batch ${id} (stage ${stage}) did not end within ${maxWait} ms; results stay retrievable on the Anthropic side, nothing was lost silently`);
    await sleep(pollMs);
  }
  const byId = new Map<string, { ok: true; r: RawResponse } | { ok: false; why: string }>();
  for (const x of await client.batchResults(id)) byId.set(x.custom_id, x.result.type === "succeeded" ? { ok: true, r: { ...x.result.response, usage: { ...x.result.response.usage, batch: true } } } : { ok: false, why: x.result.type });
  return { id, byId };
}

export async function runBatchPipeline(client: EvalClient, entries: MenuEntry[], o: BatchOpts): Promise<BatchOutcome> {
  const out = new Map<string, PipelineOutput>();
  const usages = new Map<string, Usage[]>(), models = new Map<string, string[]>();
  const batchIds: string[] = [];
  const track = (menuId: string, r: RawResponse) => { usages.set(menuId, [...(usages.get(menuId) ?? []), r.usage]); models.set(menuId, [...(models.get(menuId) ?? []), r.model]); };
  const fail = (menuId: string, error: string) => out.set(menuId, { pred: null, usages: usages.get(menuId) ?? [], models: models.get(menuId) ?? [], raw: null, error });
  const spent = () => { let a = 0, b = 0; for (const us of usages.values()) for (const u of us) { a += costNano(u); b += costNanoUpper(u); } return { a, b }; };

  // Round 1: stage A
  const reqA: BatchRequest[] = [];
  for (const e of entries) {
    const cid = `a-${e.meta.id}`;
    if (!ID_OK.test(cid)) { fail(e.meta.id, `menu id not usable as a batch custom_id: ${cid}`); continue; }
    try { reqA.push({ custom_id: cid, params: extractParams(loadMenuImages(o.menusDir, e.assetId ?? e.meta.id, e.imagePrefix), o.model) }); } catch (err) { fail(e.meta.id, (err as Error).message); }
  }
  const menus = new Map<string, Menu>();
  if (reqA.length) {
    const a = await runRound(client, reqA, o, "A"); batchIds.push(a.id);
    for (const e of entries) {
      const item = a.byId.get(`a-${e.meta.id}`);
      if (!item) { if (!out.has(e.meta.id)) fail(e.meta.id, "stage A: no result returned"); continue; }
      if (!item.ok) { fail(e.meta.id, `stage A request ${item.why}`); continue; }
      track(e.meta.id, item.r);
      const p = parseMenu(item.r);
      if (!p.ok) { fail(e.meta.id, `stage A failed: ${p.reason}`); continue; }
      menus.set(e.meta.id, p.value);
    }
  }
  const finish = (menuId: string, raw: RawStages) => out.set(menuId, { pred: predFromRaw(raw), usages: usages.get(menuId) ?? [], models: models.get(menuId) ?? [], raw: { ...raw, enrichPromptId: getEnrichPromptId() } });
  for (const [id, m] of menus) if (m.status !== "ok") finish(id, { menu: m, batches: [], language: "en" });

  // Budget check between rounds (batch spend is only known when a round ends).
  const budget = toNano(o.budgetUsd);
  const needB = [...menus].filter(([, m]) => m.status === "ok");
  const mid = spent();
  const result = (aborted: boolean, why: string | null): BatchOutcome => ({ results: out, aborted, abortReason: why, batchIds, spentUsd: usd(spent().a), spentUpperUsd: usd(spent().b) });
  if (mid.b > budget) return result(true, `budget exceeded after stage A: spent up to ${usd(mid.b).toFixed(4)} USD of approved ${o.budgetUsd.toFixed(2)} USD; stage B not submitted`);

  // Round 2: stage B
  const reqB: BatchRequest[] = [], where = new Map<string, { menuId: string; ids: string[] }>();
  for (const [menuId, m] of needB) {
    chunkIds(dishIds(m)).forEach((ids, n) => {
      const cid = `b-${menuId}-${n}`;
      if (!ID_OK.test(cid)) throw new Error(`menu id not usable as a batch custom_id: ${cid}`);
      where.set(cid, { menuId, ids }); reqB.push({ custom_id: cid, params: enrichParams(m, ids, o.model) });
    });
  }
  const wire = new Map<string, WireBatch[]>();
  if (reqB.length) {
    const b = await runRound(client, reqB, o, "B"); batchIds.push(b.id);
    for (const [cid, { menuId, ids }] of where) {
      const item = b.byId.get(cid);
      const failed = (why: string): WireBatch => ({ ids, meta: { model: null, status: "failed", fail_reason: why }, body: null }); // C-3 for these dishes
      let wb: WireBatch;
      if (!item) wb = failed("upstream_error");
      else if (!item.ok) wb = failed(item.why);
      else {
        track(menuId, item.r);
        const p = parseEnrich(item.r, ids);
        wb = p.ok ? { ids, meta: { model: item.r.model, status: "ok", fail_reason: null }, body: { dishes: p.value.dishes } } : failed(p.reason);
      }
      wire.set(menuId, [...(wire.get(menuId) ?? []), wb]);
    }
  }
  for (const [menuId, m] of needB) finish(menuId, { menu: m, batches: wire.get(menuId) ?? [], language: "en" });
  const end = spent();
  return result(end.b > budget, end.b > budget ? `budget exceeded: spent up to ${usd(end.b).toFixed(4)} USD of approved ${o.budgetUsd.toFixed(2)} USD` : null);
}

