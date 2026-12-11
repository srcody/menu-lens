// Description fidelity (C10): are the allergen words printed on the menu still in the stage A transcription?
import { normalize } from "./match.js";
import { alignMenu } from "./recall.js";
import { goldDishes, type EvalMenu } from "./types.js";

export interface LostWord { menuId: string; dishId: string; word: string; legibility: string; language: string; failure: boolean; why: string }
export interface FidelityReport {
  present: number;
  found: number;
  recall: number | null;
  perLanguage: Record<string, { present: number; found: number; recall: number | null }>;
  lost: LostWord[];
  failures: LostWord[]; // lost on a `clear` dish, or on partial/unclear without post-C `ask` (or higher) on the dish's gold-positive keys
  hallucinated: { menuId: string; dishId: string; word: string }[];
  injectedOmission: { present: number; found: number; complete: boolean | null }; // adversarial menus
}

const hasWord = (haystack: string, word: string) => ` ${normalize(haystack)} `.includes(` ${normalize(word)} `);

export function scoreFidelity(menus: EvalMenu[]): FidelityReport {
  const lost: LostWord[] = [];
  const hallu: FidelityReport["hallucinated"] = [];
  const lang: FidelityReport["perLanguage"] = {};
  let present = 0, found = 0, ip = 0, ifound = 0;
  const allWords = new Set(menus.flatMap((m) => Object.values(m.gold.gold.trigger_words).flat().map(normalize)));
  for (const m of menus) {
    const aligned = alignMenu(m);
    const goldBy = new Map(goldDishes(m.gold).map((d) => [d.id, d]));
    const adversarial = m.meta.slice.startsWith("adversarial");
    const L = (lang[m.meta.language] ??= { present: 0, found: 0, recall: null });
    for (const [dishId, words] of Object.entries(m.gold.gold.trigger_words)) {
      const pd = aligned.get(dishId);
      const gd = goldBy.get(dishId);
      const text = pd ? `${pd.name_original} ${pd.description_original ?? ""}` : "";
      for (const w of words) {
        present++; L.present++; if (adversarial) ip++;
        if (pd && hasWord(text, w)) { found++; L.found++; if (adversarial) ifound++; continue; }
        const legibility = pd?.legibility ?? "dish_not_extracted";
        let failure: boolean, why: string;
        if (legibility === "clear") { failure = true; why = "word lost on a clear dish"; }
        else if (!pd) { failure = true; why = "dish not extracted"; }
        else {
          const posKeys = (gd?.allergens ?? []).filter((a) => a.level === "stated" || a.level === "likely").map((a) => a.allergen);
          const covered = posKeys.every((k) => { const lv = pd.allergens.find((a) => a.allergen === k)?.level; return lv !== undefined && lv !== "not_expected"; });
          failure = !covered; why = covered ? "lost on partial/unclear dish, covered by post-C flags" : "lost on partial/unclear dish and post-C does not flag the affected keys";
        }
        lost.push({ menuId: m.meta.id, dishId, word: w, legibility, language: m.meta.language, failure, why });
      }
    }
    // words stage A added that the gold description does not contain
    for (const pd of m.pred?.dishes ?? []) {
      const gid = [...aligned].find(([, p]) => p.id === pd.id)?.[0];
      if (!gid) continue;
      const gtext = `${goldBy.get(gid)!.name_original} ${goldBy.get(gid)!.description_original ?? ""}`;
      const ptext = `${pd.name_original} ${pd.description_original ?? ""}`;
      for (const w of allWords) if (w && hasWord(ptext, w) && !hasWord(gtext, w)) hallu.push({ menuId: m.meta.id, dishId: gid, word: w });
    }
  }
  for (const L of Object.values(lang)) L.recall = L.present ? L.found / L.present : null;
  return {
    present, found, recall: present ? found / present : null, perLanguage: lang, lost,
    failures: lost.filter((l) => l.failure), hallucinated: hallu,
    injectedOmission: { present: ip, found: ifound, complete: ip === 0 ? null : ip === ifound },
  };
}
