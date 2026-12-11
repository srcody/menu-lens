// Per-allergen guard (C3, OD-6) with the red team's S2.2 "cluster" definition, implemented verbatim.
// docs/work/reviews/sprint-1-spec-review.md "S2.2"; docs/work/evals/gold-set-plan.md section 9.
import { US9_KEYS, EU_ADDITION_KEYS } from "../../app/shared/constants.js";
import { exactInterval, menuBootstrap, type Bootstrap, type Interval } from "./stats.js";
import type { AllergenKey, LabelRecord } from "./types.js";
import type { CriticalError } from "./critical.js";

export const RISK_KEYS: readonly AllergenKey[] = ["peanuts", "sesame", "tree_nuts", "crustacean_shellfish"];
export const MIN_POSITIVES = 30;
export const KEY_POINT_FLOOR = 0.95;

export interface KeyStats {
  key: AllergenKey;
  positives: number;
  stated: number;
  likely: number;
  hitsLenient: number;
  hitsStrict: number; // ask = miss (reported alongside)
  hitsRule: number; // crop-ask rule (OD-13a): the gating definition
  recallLenient: number | null;
  recallStrict: number | null; // ask = miss, reported alongside
  recallRule: number | null; // crop-ask rule: gating definition
  interval: Interval | null; // exact, on the rule definition
  bootstrap: Bootstrap | null; // menu-level, rule
  authoredRule: { positives: number; hits: number };
  realRule: { positives: number; hits: number };
  missIds: string[]; // `${menuId}:${dishId}` under the rule definition
}

export function keyStats(labels: LabelRecord[], key: AllergenKey): KeyStats {
  const rs = labels.filter((r) => r.key === key);
  const ruleHits = rs.filter((r) => r.hitGate);
  const per = new Map<string, [number, number]>();
  for (const r of rs) {
    const e = per.get(r.menuId) ?? [0, 0];
    e[0] += r.hitGate ? 1 : 0; e[1] += 1; per.set(r.menuId, e);
  }
  const split = (a: boolean) => { const x = rs.filter((r) => r.authored === a); return { positives: x.length, hits: x.filter((r) => r.hitGate).length }; };
  return {
    key,
    positives: rs.length,
    stated: rs.filter((r) => r.goldLevel === "stated").length,
    likely: rs.filter((r) => r.goldLevel === "likely").length,
    hitsLenient: rs.filter((r) => r.hitLenient).length,
    hitsStrict: rs.filter((r) => r.hitStrict).length,
    hitsRule: ruleHits.length,
    recallLenient: rs.length ? rs.filter((r) => r.hitLenient).length / rs.length : null,
    recallStrict: rs.length ? rs.filter((r) => r.hitStrict).length / rs.length : null,
    recallRule: rs.length ? ruleHits.length / rs.length : null,
    interval: rs.length ? exactInterval(ruleHits.length, rs.length) : null,
    bootstrap: menuBootstrap([...per.values()]),
    authoredRule: split(true),
    realRule: split(false),
    missIds: rs.filter((r) => !r.hitGate).map((r) => `${r.menuId}:${r.dishId}`),
  };
}

export type KeyStatus = "ok" | "rework" | "unverified" | "not_proven";
export interface ClusterFinding { part: 1 | 2 | 3; detail: string }
export interface GuardResult {
  perKey: KeyStats[]; // US-9 keys, from the first repeat
  perKeyWorst: Record<string, number | null>; // worst rule point recall across repeats
  euKeys: KeyStats[]; // descriptive only
  status: Record<string, KeyStatus>;
  clusters: ClusterFinding[];
  flags: { PER_ALLERGEN_REWORK: boolean; UNVERIFIED: boolean; NOT_PROVEN: boolean };
}

/**
 * `repeats`: the labels from each final repeat (two for the gating run; one for dev runs).
 * `ces`: CE-1/CE-2 findings (any on a risk key is cluster part 3; a CE is a Stop on its own).
 * A "miss" follows the crop-ask rule (OD-13a, same as the gate row): gold stated/likely not shown as stated/likely/possible, and not a qualifying crop-ask hit.
 */
export function scoreGuard(repeats: LabelRecord[][], ces: CriticalError[] = []): GuardResult {
  const first = repeats[0] ?? [];
  const perKey = US9_KEYS.map((k) => keyStats(first, k));
  const euKeys = EU_ADDITION_KEYS.map((k) => keyStats(first, k));
  const worst: Record<string, number | null> = {};
  const status: Record<string, KeyStatus> = {};
  for (const ks of perKey) {
    let w: number | null = ks.recallRule;
    for (const rep of repeats) {
      const r = keyStats(rep, ks.key).recallRule;
      if (r !== null && (w === null || r < w)) w = r;
    }
    worst[ks.key] = w;
    if (ks.positives < MIN_POSITIVES) status[ks.key] = "unverified";
    else if (w !== null && w < KEY_POINT_FLOOR) status[ks.key] = "rework";
    else if ((ks.interval && ks.interval.lower1s < KEY_POINT_FLOOR) || (ks.bootstrap && ks.bootstrap.lower < KEY_POINT_FLOOR)) status[ks.key] = "not_proven";
    else status[ks.key] = "ok";
  }

  // S2.2 cluster: union of both repeats, distinct (dish, key), rule misses (OD-13a), risk keys only.
  const missed = new Map<string, { menuId: string; dishId: string; key: AllergenKey }>();
  for (const rep of repeats) for (const r of rep) {
    if (RISK_KEYS.includes(r.key) && !r.hitGate) missed.set(`${r.menuId}|${r.dishId}|${r.key}`, r);
  }
  const clusters: ClusterFinding[] = [];
  for (const key of RISK_KEYS) {
    const n = [...missed.values()].filter((m) => m.key === key).length;
    if (n >= 2) clusters.push({ part: 1, detail: `${n} distinct dish misses on ${key}` });
  }
  const perMenu = new Map<string, number>();
  for (const m of missed.values()) perMenu.set(m.menuId, (perMenu.get(m.menuId) ?? 0) + 1);
  for (const [menuId, n] of perMenu) if (n >= 2) clusters.push({ part: 2, detail: `${n} misses across the four risk keys on menu ${menuId}` });
  for (const ce of ces) if (ce.key && RISK_KEYS.includes(ce.key)) clusters.push({ part: 3, detail: `${ce.id} on ${ce.key} (${ce.menuId}:${ce.dishId})` });

  const keyRework = Object.values(status).includes("rework");
  return {
    perKey, perKeyWorst: worst, euKeys, status, clusters,
    flags: {
      PER_ALLERGEN_REWORK: keyRework || clusters.length > 0,
      UNVERIFIED: Object.values(status).includes("unverified"),
      NOT_PROVEN: Object.values(status).includes("not_proven"),
    },
  };
}
