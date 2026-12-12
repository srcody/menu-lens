// Runs one model stage: stream, check model BEFORE any content is used (F-4), check stop_reason
// BEFORE reading content, validate, retry per F-6, enforce deadline and idle timeouts, log (F-8).
// Model text is buffered here and only a VALIDATED value leaves this module. Nothing partial is forwarded.
import { isEvaluatedModel, SCHEMA_VERSION } from "../../../shared/constants.js";
import { classifyUpstreamError, type UpstreamFailure } from "./claude-client.js";
import { MAX_MODEL_OUTPUT_CHARS } from "./config.js";
import type { Logger } from "./logger.js";
import type { ClaudeClient, ClaudeRequest, FailReason, Meta, Stage, Usage, Validation } from "./types.js";

export interface RunOptions<T> {
  stage: Stage;
  promptId: string;
  client: ClaudeClient;
  logger: Logger;
  requestId: string;
  /** attempt is 0-based; lets the caller raise max_tokens on a truncation retry. */
  buildParams: (attempt: number) => ClaudeRequest;
  validate: (json: unknown) => Validation<T>;
  /** Total attempts (A and B: 2 = first try + exactly one retry). */
  maxAttempts: number;
  /** Retry after truncation? B passes false: its caller splits the batch instead. */
  retryTruncation: boolean;
  deadlineMs: number;
  idleMs: number;
  signal?: AbortSignal;
  /** Called once an attempt has passed the model check, before any content is read. */
  onStarted?: () => void;
}

export type RunResult<T> =
  | { ok: true; value: T; meta: Meta; attempts: number }
  | { ok: false; meta: Meta; attempts: number; upstream?: UpstreamFailure };

const RETRYABLE: ReadonlySet<FailReason> = new Set(["refusal", "model_mismatch", "schema_invalid", "truncation"]);

type Attempt<T> =
  | { ok: true; value: T; model: string }
  | { ok: false; reason: FailReason; model: string | null; upstream?: UpstreamFailure; schemaIssue?: string };

export async function runStage<T>(o: RunOptions<T>): Promise<RunResult<T>> {
  const deadline = Date.now() + o.deadlineMs;
  let last: Attempt<T> = { ok: false, reason: "upstream_error", model: null };
  let attempts = 0;
  for (let i = 0; i < o.maxAttempts; i++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      last = { ok: false, reason: "timeout", model: last.ok ? null : last.model };
      break;
    }
    attempts++;
    last = await attemptOnce(o, i, remaining);
    if (last.ok) break;
    if (!RETRYABLE.has(last.reason)) break;
    if (last.reason === "truncation" && !o.retryTruncation) break;
  }
  const meta = (m: string | null, status: Meta["status"], reason: FailReason | null): Meta => ({
    model: m,
    prompt_id: o.promptId,
    schema_version: SCHEMA_VERSION,
    status,
    fail_reason: reason,
  });
  return last.ok
    ? { ok: true, value: last.value, meta: meta(last.model, "ok", null), attempts }
    : { ok: false, meta: meta(last.model, "failed", last.reason), attempts, upstream: last.upstream };
}

async function attemptOnce<T>(o: RunOptions<T>, attempt: number, budgetMs: number): Promise<Attempt<T>> {
  const t0 = Date.now();
  const ac = new AbortController();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = (ms: number) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timedOut = true;
      ac.abort();
    }, ms);
  };
  const onClientAbort = () => ac.abort();
  o.signal?.addEventListener("abort", onClientAbort, { once: true });
  if (o.signal?.aborted) ac.abort();
  const deadlineTimer = setTimeout(() => {
    timedOut = true;
    ac.abort();
  }, budgetMs);
  const aborted = new Promise<"aborted">((res) => ac.signal.addEventListener("abort", () => res("aborted"), { once: true }));

  let model: string | null = null;
  let stop: string | null = null;
  let usage: Usage | undefined;
  let upstream: UpstreamFailure | undefined;
  let result: Attempt<T>;
  let text = "";
  let iterator: AsyncIterator<import("./types.js").ClaudeEvent> | undefined;

  try {
    arm(o.idleMs);
    iterator = o.client.stream(o.buildParams(attempt), { signal: ac.signal })[Symbol.asyncIterator]();
    let sawStart = false;
    let ended = false;
    result = { ok: false, reason: "upstream_error", model: null };
    for (;;) {
      const r = await Promise.race([iterator.next(), aborted]);
      if (r === "aborted") {
        upstream = classifyUpstreamError(undefined, timedOut);
        result = { ok: false, reason: timedOut ? "timeout" : "upstream_error", model, upstream };
        break;
      }
      if (r.done) break;
      arm(o.idleMs);
      const ev = r.value;
      if (!sawStart) {
        // First event MUST be a well-formed message_start with an evaluated model (F-3, F-4). Fail closed.
        const m = ev.type === "message_start" ? ev.model : undefined;
        model = typeof m === "string" && m.length > 0 ? m : null;
        if (ev.type !== "message_start" || !isEvaluatedModel(m)) {
          ac.abort();
          result = { ok: false, reason: "model_mismatch", model };
          break;
        }
        sawStart = true;
        o.onStarted?.();
        continue;
      }
      if (ev.type === "text") {
        text += ev.text;
        if (text.length > MAX_MODEL_OUTPUT_CHARS) {
          ac.abort();
          result = { ok: false, reason: "schema_invalid", model, schemaIssue: "output_too_long" };
          break;
        }
      } else if (ev.type === "end") {
        stop = ev.stop_reason;
        usage = ev.usage;
        ended = true;
        // stop_reason is checked before any content is read.
        if (stop === "refusal") result = { ok: false, reason: "refusal", model };
        else if (stop === "max_tokens") result = { ok: false, reason: "truncation", model };
        else if (stop !== "end_turn" && stop !== "stop_sequence") result = { ok: false, reason: "upstream_error", model };
        else result = parseAndValidate(o, text, model!);
        break;
      }
    }
    if (!sawStart && result.ok === false && result.reason === "upstream_error" && !ended && !upstream) {
      result = { ok: false, reason: "model_mismatch", model: null }; // stream ended with no message_start
    }
  } catch (e) {
    upstream = classifyUpstreamError(e, timedOut);
    result = { ok: false, reason: upstream.fail_reason, model, upstream };
  } finally {
    clearTimeout(deadlineTimer);
    if (timer) clearTimeout(timer);
    o.signal?.removeEventListener("abort", onClientAbort);
    ac.abort(); // always release the upstream connection
    void Promise.resolve(iterator?.return?.()).catch(() => undefined);
  }
  o.logger.log({
    event: "stage_attempt",
    stage: o.stage,
    request_id: o.requestId,
    prompt_id: o.promptId,
    model,
    fail_reason: result.ok ? null : result.reason,
    stop_reason: stop,
    usage: usage ? { ...usage } : undefined,
    latency_ms: Date.now() - t0,
    attempt: attempt + 1,
    error_name: upstream?.error_name,
    http_status: upstream?.http,
    schema_issue: result.ok ? undefined : result.schemaIssue,
  });
  return result;
}

function parseAndValidate<T>(o: RunOptions<T>, text: string, model: string): Attempt<T> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "schema_invalid", model, schemaIssue: "json_parse" };
  }
  const v = o.validate(json);
  return v.ok
    ? { ok: true, value: v.value, model }
    : { ok: false, reason: "schema_invalid", model, schemaIssue: schemaIssueOf(v.errors) };
}

/**
 * Which check failed, for the log: the FIELD PATH of the first validation error only (e.g.
 * "dishes.0.allergens.milk.evidence"), never the error message or any value, since those can echo
 * model output. Dish-ID checks become fixed codes because their messages name a dish ID.
 * The logger still redacts anything that is not a short [A-Za-z0-9_.:-] string.
 */
export function schemaIssueOf(errors: readonly string[]): string {
  const first = errors[0];
  if (first === undefined) return "unknown";
  if (first.startsWith("dishes: missing dish")) return "dishes:missing_id";
  if (first.startsWith("dishes: unexpected dish")) return "dishes:unexpected_id";
  if (first.startsWith("dishes: duplicate dish")) return "dishes:duplicate_id";
  const path = (first.split(": ")[0] ?? "").replace("(root)", "root");
  return path.slice(0, 64) || "unknown";
}
