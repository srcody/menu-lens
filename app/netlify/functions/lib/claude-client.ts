// Claude client wrapper. Injectable: handlers take a `ClaudeClient`, tests pass a mock.
// The real adapter is the only file that imports the SDK. maxRetries 0: WE own retries (one, counted).
import Anthropic from "@anthropic-ai/sdk";
import type { ClaudeClient, ClaudeEvent, FailReason, Usage } from "./types.js";

export function createAnthropicClient(apiKey: string): ClaudeClient {
  const sdk = new Anthropic({ apiKey, maxRetries: 0 });
  return {
    async *stream(params, { signal }) {
      // SDK 0.70.1 types predate `thinking: adaptive` / `output_config` [Verify: upgrade SDK before B1].
      // The cast is deliberate; the request builder is the single source of the params shape.
      const s = await sdk.messages.create(params as unknown as Anthropic.MessageCreateParamsStreaming, { signal });
      const usage: Usage = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
      let stop: string | null = null;
      for await (const ev of s) {
        if (ev.type === "message_start") {
          usage.input_tokens = ev.message.usage.input_tokens ?? 0;
          usage.cache_read_input_tokens = ev.message.usage.cache_read_input_tokens ?? 0;
          usage.cache_creation_input_tokens = ev.message.usage.cache_creation_input_tokens ?? 0;
          yield { type: "message_start", model: ev.message.model } satisfies ClaudeEvent;
        } else if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
          yield { type: "text", text: ev.delta.text } satisfies ClaudeEvent;
        } else if (ev.type === "message_delta") {
          stop = ev.delta.stop_reason ?? stop;
          usage.output_tokens = ev.usage.output_tokens ?? usage.output_tokens;
        } else {
          // Adaptive thinking can run 20 s+ before the first text_delta; these events keep the idle timer
          // from killing a healthy stream. Their content is never read.
          yield { type: "activity" } satisfies ClaudeEvent;
        }
      }
      yield { type: "end", stop_reason: stop, usage } satisfies ClaudeEvent;
    },
  };
}

export interface UpstreamFailure {
  fail_reason: FailReason;
  http: 429 | 502 | 503 | 504;
  error_name: string;
}

/** Typed-error mapping (skill): rate limit 429, overloaded 503, everything else 502. Logs only the class name. */
export function classifyUpstreamError(e: unknown, timedOut: boolean): UpstreamFailure {
  if (timedOut) return { fail_reason: "timeout", http: 504, error_name: "Timeout" };
  if (e instanceof Anthropic.RateLimitError) return { fail_reason: "upstream_error", http: 429, error_name: "RateLimitError" };
  if (e instanceof Anthropic.APIError && e.status === 529)
    return { fail_reason: "upstream_error", http: 503, error_name: "OverloadedError" };
  const name = e instanceof Error && /^[A-Za-z]{1,40}$/.test(e.name) ? e.name : "Error";
  return { fail_reason: "upstream_error", http: 502, error_name: name };
}
