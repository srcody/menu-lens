// Shared, prompt-text-free helpers for the versioned stage prompts (PD §2, §5, §8).
// Owner: ai-pipeline-architect. Prompt TEXT lives only in the versioned files (<stage>.v<N>.ts)
// so an old version is never changed by an edit here. Nothing in this file calls the API.

import type { JsonSchema } from "../../../shared/json-schema.js";

/** The one model every stage uses (PD §2). Must be in EVALUATED_MODELS (tested). */
export const STAGE_MODEL = "claude-opus-5-5" as const;

export type Effort = "low" | "medium" | "high";

/** Minimum cacheable prefix on Opus 5.5 (PD §7, prompt-caching docs). */
export const MIN_CACHEABLE_TOKENS = 512;

/**
 * Messages API request params as sent by the backend (PD §2), typed locally because the installed
 * SDK (0.70.x) predates `output_config` and adaptive thinking. There is deliberately NO `fallbacks`,
 * NO `betas`, NO `temperature`/`top_p`/`top_k`, NO `tool_choice` and NO assistant prefill (PD §2, §2.1 F-1).
 * `stream` is not set here: the backend picks `messages.stream()` or `create()` from `PromptSpec.streaming`.
 */
export interface MessagesRequestParams {
  model: typeof STAGE_MODEL;
  max_tokens: number;
  system: { type: "text"; text: string; cache_control: { type: "ephemeral" } }[];
  thinking: { type: "adaptive" };
  output_config: { effort: Effort; format: { type: "json_schema"; schema: JsonSchema } };
  messages: { role: "user"; content: UserContentBlock[] }[];
}

export type ImageMediaType = "image/jpeg" | "image/png" | "image/webp";
export type UserContentBlock =
  | { type: "image"; source: { type: "base64"; media_type: ImageMediaType; data: string } }
  | { type: "text"; text: string };

/** Metadata every versioned prompt exports (PD §8). Logged with every call and named in every eval report. */
export interface PromptSpec {
  id: string;
  schemaVersion: string;
  model: typeof STAGE_MODEL;
  effort: Effort;
  streaming: boolean;
  maxTokens: number;
  system: string;
}

/** Rough token estimate (~4 chars per token for English prose) [Estimate]; used only for the cacheability test. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/** BCP-47-ish language tag. Strict so the trusted instruction text cannot carry injected words. */
export const LANGUAGE_TAG_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8}){0,2}$/;

export function assertLanguageTag(tag: string): void {
  if (!LANGUAGE_TAG_RE.test(tag)) throw new PromptInputError(`invalid language tag: ${JSON.stringify(tag).slice(0, 40)}`);
}

export class PromptInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PromptInputError";
  }
}

/**
 * Serialize untrusted data as JSON that cannot close or open a delimiter tag: every `<`, `>` and `&`
 * is escaped as a JSON unicode escape, so "</menu_data>" printed on a menu stays inert text inside
 * the block. The JSON still parses to the original strings.
 */
export function safeJson(data: unknown): string {
  return JSON.stringify(data, null, 1)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/** Wrap untrusted JSON in one delimited block (PD §5 "Delimiting"). */
export function untrustedBlock(tag: string, data: unknown): string {
  return `<${tag}>\n${safeJson(data)}\n</${tag}>`;
}

/** The single system block with the cache breakpoint after it (PD §8). */
export function systemBlocks(text: string): MessagesRequestParams["system"] {
  return [{ type: "text", text, cache_control: { type: "ephemeral" } }];
}
