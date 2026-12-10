// Per-IP token bucket. BEST EFFORT: in-memory, per function instance. Netlify functions are stateless
// and instances recycle, so this does not give a global limit (docs/work/spec/netlify-limits.md).
export interface LimiterOptions {
  capacity: number;
  windowMs: number;
  now?: () => number;
  maxKeys?: number;
}
export interface LimitDecision {
  allowed: boolean;
  retryAfterSec: number;
}

export class TokenBucketLimiter {
  private readonly buckets = new Map<string, { tokens: number; at: number }>();
  private readonly now: () => number;
  private readonly maxKeys: number;
  constructor(private readonly opts: LimiterOptions) {
    this.now = opts.now ?? (() => Date.now());
    this.maxKeys = opts.maxKeys ?? 5000;
  }

  take(key: string): LimitDecision {
    const t = this.now();
    const rate = this.opts.capacity / this.opts.windowMs; // tokens per ms
    const b = this.buckets.get(key) ?? { tokens: this.opts.capacity, at: t };
    b.tokens = Math.min(this.opts.capacity, b.tokens + (t - b.at) * rate);
    b.at = t;
    let decision: LimitDecision;
    if (b.tokens >= 1) {
      b.tokens -= 1;
      decision = { allowed: true, retryAfterSec: 0 };
    } else {
      decision = { allowed: false, retryAfterSec: Math.max(1, Math.ceil((1 - b.tokens) / rate / 1000)) };
    }
    this.buckets.delete(key);
    this.buckets.set(key, b); // keeps Map in recency order
    if (this.buckets.size > this.maxKeys) {
      const oldest = this.buckets.keys().next().value;
      if (oldest !== undefined) this.buckets.delete(oldest);
    }
    return decision;
  }
}

/**
 * Client IP from the platform-set header only. `X-Forwarded-For` is client-controlled and is NEVER read.
 * `x-nf-client-connection-ip` is set by Netlify's edge [Verify: docs.netlify.com blocked, see C17 note].
 */
export function getClientIp(req: Request): string {
  const v = req.headers.get("x-nf-client-connection-ip")?.trim() ?? "";
  return /^[0-9a-fA-F:.]{3,45}$/.test(v) ? v : "unknown";
}
