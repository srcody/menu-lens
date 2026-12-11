// POST /api/enrich : stage B (Menu batch -> keyed-wire EnrichedDish[]). NO profile, NO allergen list.
// Output: NDJSON {type:"dish",dish} per validated dish + {type:"meta"}; on failure {type:"error"} + meta
// (status "failed": the browser applies C-3 to every dish ID in the batch, PD §2.1 F-6/F-7).
// Streaming is upstream (SDK stream) plus heartbeats; dishes are forwarded only after the whole batch
// validates, so a retry can never leak a partial answer. Per-dish progressive forwarding: see report.
import { validateEnrichResponse, type EnrichResponseWire } from "../../shared/schema.js";
import { MAX_ENRICH_BODY_BYTES, RATE_LIMITS } from "./lib/config.js";
import { guard, respond, toErrorResponse, withDefaults, type HandlerDeps } from "./lib/handler-core.js";
import { TokenBucketLimiter } from "./lib/rate-limit.js";
import { ENRICH_PROMPT_ID } from "./prompts/enrich.v2.js";
import { buildEnrich } from "./lib/request-builder.js";
import { runStage, type RunResult } from "./lib/stage-runner.js";
import { parseEnrichBody } from "./lib/validate-request.js";

const limiter = new TokenBucketLimiter(RATE_LIMITS.enrich);

/** ALG-18 string, exact (PD §4.B C-3). */
const FAILED_TEXT = "Menu Lens couldn't check allergens for these dishes. Ask your server.";

export function createEnrichHandler(overrides: Partial<HandlerDeps> = {}): (req: Request) => Promise<Response> {
  const d = withDefaults({ limiter, ...overrides });
  return async (req) => {
    const requestId = d.newRequestId();
    try {
      const raw = await guard(req, d, MAX_ENRICH_BODY_BYTES);
      const input = parseEnrichBody(raw);
      const client = d.getClient();
      const ac = new AbortController();
      req.signal?.addEventListener("abort", () => ac.abort(), { once: true });
      let markStarted!: () => void;
      const started = new Promise<void>((res) => (markStarted = res));
      const t0 = Date.now();

      const runBatch = (ids: string[], attempts: number): Promise<RunResult<EnrichResponseWire>> => {
        return runStage({
          stage: "B",
          promptId: ENRICH_PROMPT_ID,
          client,
          logger: d.logger,
          requestId,
          buildParams: () => buildEnrich(input, ids),
          validate: (j) => validateEnrichResponse(j, ids),
          maxAttempts: attempts,
          retryTruncation: false, // truncation is handled by splitting, below
          deadlineMs: Math.max(1, d.deadlineMs - (Date.now() - t0)),
          idleMs: d.idleMs,
          signal: ac.signal,
          onStarted: markStarted,
        });
      };

      const run = (async (): Promise<RunResult<EnrichResponseWire>> => {
        const first = await runBatch(input.batch_dish_ids, 2);
        if (first.ok || first.meta.fail_reason !== "truncation" || input.batch_dish_ids.length < 2) return first;
        // Truncation: split in half, each half once (PD §4.B). Any failed half fails the whole batch (closed).
        const mid = Math.ceil(input.batch_dish_ids.length / 2);
        const halves = [input.batch_dish_ids.slice(0, mid), input.batch_dish_ids.slice(mid)];
        const [a, b] = await Promise.all(halves.map((h) => runBatch(h, 1)));
        if (a && b && a.ok && b.ok)
          return { ok: true, value: { dishes: [...a.value.dishes, ...b.value.dishes] }, meta: a.meta, attempts: first.attempts + 2 };
        const bad = a && !a.ok ? a : b;
        return bad && !bad.ok ? bad : first;
      })();

      return await respond(
        {
          run,
          started,
          abort: () => ac.abort(),
          render: (r) =>
            r.ok
              ? [...r.value.dishes.map((dish) => ({ type: "dish", dish })), { type: "meta", meta: r.meta }]
              : [{ type: "error", code: "enrich_failed", message: FAILED_TEXT }, { type: "meta", meta: r.meta }],
        },
        d.heartbeatMs,
      );
    } catch (e) {
      return toErrorResponse(e, d, requestId, "B");
    }
  };
}

export default createEnrichHandler();
export const config = { path: "/api/enrich" };
