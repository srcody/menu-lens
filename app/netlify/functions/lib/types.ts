// Shared backend types (Omar, A6). Contract: docs/work/spec/ai-pipeline-design.md §2.1.
import type { MessagesRequestParams, UserContentBlock } from "../prompts/common.js";

export type Stage = "A" | "B" | "C'" | "D" | "E";

/** PD §2.1 F-5. */
export const FAIL_REASONS = [
  "refusal",
  "model_mismatch",
  "schema_invalid",
  "truncation",
  "timeout",
  "upstream_error",
] as const;
export type FailReason = (typeof FAIL_REASONS)[number];

export interface Meta {
  /** Model reported by the response's message_start, or null if none was read. Browser re-checks it (F-7). */
  model: string | null;
  prompt_id: string;
  schema_version: "1.1";
  status: "ok" | "failed";
  fail_reason: FailReason | null;
}

export interface Usage {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens: number;
  cache_creation_input_tokens: number;
}

export type { ImageMediaType } from "../prompts/common.js";
export type ContentBlock = UserContentBlock;

/** The exact params sent upstream: prompt-builder params plus `stream`. No `fallbacks`, no `betas` (F-1). */
export type ClaudeRequest = MessagesRequestParams & { stream: true };

/** Thin event model so tests can mock the stream without the SDK. */
export type ClaudeEvent =
  | { type: "message_start"; model: unknown }
  | { type: "text"; text: string }
  /** Any other upstream event (thinking deltas, pings, block start/stop): proof the stream is alive, no content. */
  | { type: "activity" }
  | { type: "end"; stop_reason: string | null; usage: Usage };

export interface ClaudeClient {
  stream(params: ClaudeRequest, opts: { signal: AbortSignal }): AsyncIterable<ClaudeEvent>;
}

export type Validation<T> = { ok: true; value: T } | { ok: false; errors: string[] };
