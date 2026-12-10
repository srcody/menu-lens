// Exact binomial interval (Clopper-Pearson) and menu-level bootstrap. No dependencies.

function logGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x;
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  for (const cj of c) ser += cj / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}
const logChoose = (n: number, k: number) => logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);

function pmf(k: number, n: number, p: number): number {
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}
/** P(X >= k) for X ~ Bin(n, p). */
const tailGE = (k: number, n: number, p: number): number => {
  let s = 0;
  for (let i = k; i <= n; i++) s += pmf(i, n, p);
  return Math.min(1, s);
};
/** P(X <= k). */
const tailLE = (k: number, n: number, p: number): number => {
  let s = 0;
  for (let i = 0; i <= k; i++) s += pmf(i, n, p);
  return Math.min(1, s);
};

/** Lower Clopper-Pearson bound with tail probability `alpha` (one-sided 95% = 0.05; two-sided 95% = 0.025). */
export function cpLower(k: number, n: number, alpha: number): number {
  if (n <= 0) return 0;
  if (k <= 0) return 0;
  if (k >= n) return Math.pow(alpha, 1 / n);
  let lo = 0, hi = 1;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (tailGE(k, n, mid) < alpha) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
export function cpUpper(k: number, n: number, alpha: number): number {
  if (n <= 0) return 1;
  if (k >= n) return 1;
  if (k <= 0) return 1 - Math.pow(alpha, 1 / n);
  let lo = 0, hi = 1;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (tailLE(k, n, mid) > alpha) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface Interval { lower1s: number; lower2s: number; upper2s: number }
/** Exact intervals for k hits of n: one-sided 95% lower (used for "not proven") and two-sided 95%. */
export function exactInterval(k: number, n: number): Interval {
  return { lower1s: cpLower(k, n, 0.05), lower2s: cpLower(k, n, 0.025), upper2s: cpUpper(k, n, 0.025) };
}

/** Smallest n with zero misses such that the one-sided 95% lower bound >= target. */
export const positivesNeeded = (target: number, alpha = 0.05): number => Math.ceil(Math.log(alpha) / Math.log(target));

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Bootstrap { lower: number; upper: number; resamples: number }
/**
 * Menu-level (cluster) percentile bootstrap of a ratio. `perMenu` holds [hits, total] per menu; menus are
 * resampled with replacement, so labels stay clustered. Seeded: same input gives the same answer.
 */
export function menuBootstrap(perMenu: [number, number][], resamples = 2000, seed = 20261210): Bootstrap | null {
  const menus = perMenu.filter(([, t]) => t > 0);
  if (menus.length === 0) return null;
  const rnd = mulberry32(seed);
  const vals: number[] = [];
  for (let r = 0; r < resamples; r++) {
    let h = 0, t = 0;
    for (let i = 0; i < menus.length; i++) {
      const m = menus[Math.floor(rnd() * menus.length)]!;
      h += m[0];
      t += m[1];
    }
    if (t > 0) vals.push(h / t);
  }
  vals.sort((a, b) => a - b);
  const q = (p: number) => vals[Math.min(vals.length - 1, Math.max(0, Math.floor(p * vals.length)))]!;
  return { lower: q(0.025), upper: q(0.975), resamples };
}
