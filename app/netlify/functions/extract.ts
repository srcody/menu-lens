// POST /api/extract : stage A (vision -> Menu). Input: {images:[{media_type,data(base64)}], user_language}.
// Output: NDJSON {type:"menu",menu} + {type:"meta",meta}, or {type:"error"} + meta on failure.
// No profile is accepted (privacy rule). Images live in memory for this request only.
import { validateMenu } from "../../shared/schema.js";
import { MAX_EXTRACT_BODY_BYTES, RATE_LIMITS } from "./lib/config.js";
import { guard, respond, toErrorResponse, withDefaults, type HandlerDeps } from "./lib/handler-core.js";
import { TokenBucketLimiter } from "./lib/rate-limit.js";
import { EXTRACT_PROMPT, EXTRACT_PROMPT_ID } from "./prompts/extract.v1.js";
import { buildExtract } from "./lib/request-builder.js";
import { runStage } from "./lib/stage-runner.js";
import { parseExtractBody } from "./lib/validate-request.js";

const limiter = new TokenBucketLimiter(RATE_LIMITS.extract);

const FRIENDLY = "Menu Lens couldn't read this menu. Try a clearer, closer photo of one page.";
const UPSTREAM = "Menu Lens couldn't reach its reader. Please try again.";
const TOO_LONG = "This menu is too long to read at once. Scan fewer pages.";

export function createExtractHandler(overrides: Partial<HandlerDeps> = {}): (req: Request) => Promise<Response> {
  const d = withDefaults({ limiter, ...overrides });
  return async (req) => {
    const requestId = d.newRequestId();
    try {
      const raw = await guard(req, d, MAX_EXTRACT_BODY_BYTES);
      const input = parseExtractBody(raw);
      const client = d.getClient();
      const ac = new AbortController();
      req.signal?.addEventListener("abort", () => ac.abort(), { once: true });
      let markStarted!: () => void;
      const started = new Promise<void>((res) => (markStarted = res));
      const run = runStage({
        stage: "A",
        promptId: EXTRACT_PROMPT_ID,
        client,
        logger: d.logger,
        requestId,
        // Truncation: retry once with a higher max_tokens (PD §4.A).
        buildParams: (attempt) =>
          buildExtract(input.images, input.user_language, attempt === 0 ? {} : { maxTokens: EXTRACT_PROMPT.maxTokens * 2 }),
        validate: validateMenu,
        maxAttempts: 2,
        retryTruncation: true,
        deadlineMs: d.deadlineMs,
        idleMs: d.idleMs,
        signal: ac.signal,
        onStarted: markStarted,
      });
      return await respond(
        {
          run,
          started,
          abort: () => ac.abort(),
          render: (r) =>
            r.ok
              ? [{ type: "menu", menu: r.value }, { type: "meta", meta: r.meta }]
              : [
                  r.meta.fail_reason === "truncation"
                    ? { type: "error", code: "menu_too_long", message: TOO_LONG }
                    : r.upstream || r.meta.fail_reason === "timeout"
                      ? // Our side (key, quota, overload, timeout): never tell the user to retake the photo.
                        { type: "error", code: "upstream_unavailable", message: UPSTREAM }
                      : { type: "error", code: "unreadable", message: FRIENDLY },
                  { type: "meta", meta: r.meta },
                ],
        },
        d.heartbeatMs,
      );
    } catch (e) {
      return toErrorResponse(e, d, requestId, "A");
    }
  };
}

export default createExtractHandler();
export const config = { path: "/api/extract" };
