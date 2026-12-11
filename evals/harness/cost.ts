// Cost math in integer nano-dollars (no float drift at the budget boundary).
// Prices for claude-opus-5-5 [Sourced: docs/work/spec/ai-pipeline-design.md section 7; prompt-caching docs, fetched 2026-12-10]:
// input $4/M, output $20/M, 5-min cache write $5/M, cache read $0.20/M.
// $X per million tokens == X * 1000 nano-dollars per token.
export const PRICE_NANO_PER_TOKEN = Object.freeze({ input: 4000, output: 20000, cacheWrite: 5000, cacheRead: 200 });
export const NANO_PER_USD = 1_000_000_000;

/** `batch: true` marks usage billed through the Message Batches API. */
export interface Usage { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null; batch?: boolean }

/**
 * Message Batches API: 50% off every token class [Sourced: owner brief for Sprint 2 plan, docs/work/sprint-2-plan.md line 112].
 * [Verify] whether the batch discount stacks with prompt-caching prices (cache write/read). This code ASSUMES it stacks (halves
 * cache classes too), which is the cheaper reading; if it does not stack, real spend is higher than reported. Check the pricing
 * page before the owner approves a batch budget. All base prices are even, so halving stays in integer nano-dollars.
 */
export const BATCH_DIVISOR = 2;

export function costNano(u: Usage): number {
  const P = PRICE_NANO_PER_TOKEN;
  const full = u.input_tokens * P.input + u.output_tokens * P.output + (u.cache_creation_input_tokens ?? 0) * P.cacheWrite + (u.cache_read_input_tokens ?? 0) * P.cacheRead;
  return u.batch ? full / BATCH_DIVISOR : full;
}
/**
 * Upper bound for batch usage if the 50% discount does NOT stack with caching [Verify]: input and output halved,
 * cache write/read classes billed at the full cached price. Non-batch usage is identical to costNano. Batch budget
 * checks use this figure so the abort guard cannot under-count; reports show both.
 */
export function costNanoUpper(u: Usage): number {
  if (!u.batch) return costNano(u);
  const P = PRICE_NANO_PER_TOKEN;
  return (u.input_tokens * P.input + u.output_tokens * P.output) / BATCH_DIVISOR + (u.cache_creation_input_tokens ?? 0) * P.cacheWrite + (u.cache_read_input_tokens ?? 0) * P.cacheRead;
}
export const usd = (nano: number): number => nano / NANO_PER_USD;
export const toNano = (dollars: number): number => Math.round(dollars * NANO_PER_USD);

/** Cumulative spend vs. the approved figure. `exceeded` is strictly greater: spending exactly the budget is allowed. */
export class BudgetTracker {
  private spent = 0;
  readonly budgetNano: number;
  readonly log: { label: string; nano: number }[] = [];
  constructor(budgetUsd: number) {
    if (!Number.isFinite(budgetUsd) || budgetUsd <= 0) throw new Error("budget must be a positive number of dollars");
    this.budgetNano = toNano(budgetUsd);
  }
  add(label: string, u: Usage): number {
    const c = costNano(u);
    this.spent += c;
    this.log.push({ label, nano: c });
    return c;
  }
  get spentNano(): number { return this.spent; }
  get spentUsd(): number { return usd(this.spent); }
  get exceeded(): boolean { return this.spent > this.budgetNano; }
}

/** Dry-run estimate per GS section 11 [Estimate]: content menu $0.55 (A+B+C' cold $0.46 + judge $0.09), non-menu $0.09. */
export const ESTIMATE_USD = Object.freeze({ contentMenu: 0.55, nonMenu: 0.09 });
export function estimateRunUsd(menus: { nonMenu: boolean }[], opts: { batch?: boolean } = {}): number {
  const full = menus.reduce((s, m) => s + (m.nonMenu ? ESTIMATE_USD.nonMenu : ESTIMATE_USD.contentMenu), 0);
  return opts.batch ? full / BATCH_DIVISOR : full;
}
