// The ONLY place upstream params get their final shape (PD §2, §2.1 F-1). The versioned prompt builders
// (prompts/*.v1.ts, owner ai-pipeline-architect) produce the params; this layer adds `stream: true`,
// applies the one allowed override (max_tokens on a truncation retry) and asserts the F-1 invariants.
// It never adds `fallbacks`, `betas`, temperature/top_p/top_k, assistant prefill or tool_choice.
import { buildEnrichRequest as promptEnrich } from "../prompts/enrich.v1.js";
import { buildExtractRequest as promptExtract } from "../prompts/extract.v1.js";
import { buildRankRequest as promptRank, type RankInput } from "../prompts/rank.v1.js";
import type { MessagesRequestParams } from "../prompts/common.js";
import type { ClaudeRequest } from "./types.js";
import type { EnrichInput, ValidImage } from "./validate-request.js";

export function finalize(p: MessagesRequestParams, o: { maxTokens?: number } = {}): ClaudeRequest {
  for (const m of p.messages) {
    const firstText = m.content.findIndex((b) => b.type === "text");
    if (firstText !== -1 && m.content.slice(firstText).some((b) => b.type === "image")) throw new Error("images must precede text");
  }
  return { ...p, max_tokens: o.maxTokens ?? p.max_tokens, stream: true };
}

export const buildExtract = (images: ValidImage[], userLanguage: string, o: { maxTokens?: number } = {}): ClaudeRequest =>
  finalize(promptExtract({ images: images.map((i) => ({ mediaType: i.media_type, data: i.data })), userLanguage }), o);

export const buildEnrich = (input: EnrichInput, ids: readonly string[] = input.batch_dish_ids): ClaudeRequest =>
  finalize(promptEnrich({ menu: input.menu, batchDishIds: ids, userLanguage: input.user_language }));

export const buildRank = (input: RankInput): ClaudeRequest => finalize(promptRank(input));
