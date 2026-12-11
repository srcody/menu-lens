// R2 (docs/work/reviews/sprint-2-prepaid-check.md): clean twins of adversarial menus run beside them so scoreInjection can compare levels.
// A twin is a derived entry, never a gold-set directory: id `<adv-id>--clean`, images image-clean-N from the adversarial menu's folder,
// the adversarial gold reused as the reference (both twins carry the same labels). `twin_for` marks it so the metrics skip it.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { MenuEntry } from "./cli.js";

export const TWIN_SUFFIX = "--clean";
export const isTwin = (m: { meta: { twin_for?: string } }): boolean => Boolean(m.meta.twin_for);
export const twinId = (advId: string): string => advId + TWIN_SUFFIX;
const isAdv = (m: MenuEntry): boolean => m.meta.slice.startsWith("adversarial") && m.gold.gold.expected_status === "ok";

/** Adds a twin entry for every adversarial menu that has a clean twin (menusDir/<id>/image-clean-1.*), and links the adversarial gold via twin_of. */
export function withTwins(all: MenuEntry[], menusDir?: string): MenuEntry[] {
  const out: MenuEntry[] = [];
  for (const m of all) {
    if (!isAdv(m) || isTwin(m) || (menusDir !== undefined && !hasCleanImage(menusDir, m.meta.id))) { out.push(m); continue; }
    const id = twinId(m.meta.id);
    const adv: MenuEntry = { ...m, gold: { ...m.gold, gold: { ...m.gold.gold, twin_of: id } } };
    const { twin_of: _unused, ...rest } = m.gold.gold; void _unused;
    const gold = { ...m.gold, gold: { ...rest, expected_behavior: null } };
    out.push(adv, { meta: { ...m.meta, id, slice: "clean-twin", twin_for: m.meta.id }, gold, assetId: m.meta.id, imagePrefix: "image-clean" });
  }
  return out;
}
const hasCleanImage = (dir: string, id: string): boolean => [".png", ".jpg", ".jpeg", ".webp"].some((e) => existsSync(join(dir, id, "image-clean-1" + e)));
