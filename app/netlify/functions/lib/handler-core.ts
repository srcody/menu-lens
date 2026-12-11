// Shared handler plumbing: deps, the pre-model guard chain, and the stream/early-error decision.
import { randomUUID } from "node:crypto";
import { createAnthropicClient } from "./claude-client.js";
import { STAGE_DEADLINE_MS, STREAM_IDLE_MS, HEARTBEAT_MS } from "./config.js";
import { errorResponse, ndjsonResponse, readJsonBody, streamResponse } from "./http.js";
import { createLogger, type Logger } from "./logger.js";
import { getClientIp, type TokenBucketLimiter } from "./rate-limit.js";
import type { RunResult } from "./stage-runner.js";
import type { ClaudeClient } from "./types.js";
import { HttpError } from "./validate-request.js";

export interface HandlerDeps {
  /** Throws HttpError(500) when the key is missing. Lazy so a missing key never crashes cold start. */
  getClient: () => ClaudeClient;
  limiter: TokenBucketLimiter;
  logger: Logger;
  newRequestId: () => string;
  deadlineMs: number;
  idleMs: number;
  heartbeatMs: number;
}

let cached: ClaudeClient | undefined;
export function defaultGetClient(): ClaudeClient {
  if (cached) return cached;
  const key = process.env["ANTHROPIC_API_KEY"];
  if (!key) throw new HttpError(500, "not_configured", "The service is not configured.");
  cached = createAnthropicClient(key);
  return cached;
}

export function withDefaults(d: Partial<HandlerDeps> & { limiter: TokenBucketLimiter }): HandlerDeps {
  return {
    getClient: defaultGetClient,
    logger: createLogger(),
    newRequestId: () => randomUUID(),
    deadlineMs: STAGE_DEADLINE_MS,
    idleMs: STREAM_IDLE_MS,
    heartbeatMs: HEARTBEAT_MS,
    ...d,
  };
}

/** method -> rate limit -> capped JSON body. Throws HttpError; nothing here touches the model. */
export async function guard(req: Request, d: HandlerDeps, maxBodyBytes: number): Promise<unknown> {
  if (req.method !== "POST") throw new HttpError(405, "method_not_allowed", "Use POST.");
  const decision = d.limiter.take(getClientIp(req));
  if (!decision.allowed) throw new HttpError(429, "rate_limited", `Too many requests. Try again in ${decision.retryAfterSec} s.`);
  return readJsonBody(req, maxBodyBytes);
}

export function toErrorResponse(e: unknown, d: HandlerDeps, requestId: string, stage: "A" | "B"): Response {
  if (e instanceof HttpError) {
    const extra: Record<string, string> = e.status === 405 ? { allow: "POST" } : {};
    if (e.status === 429) extra["retry-after"] = (/in (\d+) s/.exec(e.message)?.[1] ?? "60");
    d.logger.log({ event: "request_rejected", stage, request_id: requestId, http_status: e.status });
    return errorResponse(e.status, e.code, e.message, extra);
  }
  d.logger.log({ event: "handler_error", stage, request_id: requestId, http_status: 500, error_name: "Unexpected" });
  return errorResponse(500, "internal", "Something went wrong.");
}

export interface Respond<T> {
  run: Promise<RunResult<T>>;
  started: Promise<void>;
  render: (r: RunResult<T>) => object[];
  abort: () => void;
}

/**
 * If the run finishes before any attempt passed the model check (connect errors, 429, overload, timeout),
 * answer with a real HTTP status. Otherwise stream: heartbeats while waiting, then the VALIDATED result
 * and `meta`. No model content is ever written before validation (F-4, F-5).
 */
export async function respond<T>(a: Respond<T>, heartbeatMs: number): Promise<Response> {
  const first = await Promise.race([a.started.then(() => "started" as const), a.run.then(() => "done" as const)]);
  if (first === "done") {
    const r = await a.run;
    const status = !r.ok && r.upstream ? r.upstream.http : 200;
    return ndjsonResponse(status, a.render(r));
  }
  return streamResponse((write, close) => {
    const hb = setInterval(() => write({ type: "progress" }), heartbeatMs);
    void a.run.then((r) => {
      clearInterval(hb);
      for (const line of a.render(r)) write(line);
      close();
    });
  }, a.abort);
}
