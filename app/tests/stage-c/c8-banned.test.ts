// C-8 banned phrases (ARR §4.4 en + provisional es/pt) and the C8 absence-phrase rule; fallback strings.
import { describe, expect, it } from "vitest";
import {
  ACTIVE_LEXICON,
  CODE_STRINGS_CHECKED_BY_C8,
  checkC8,
} from "../../shared/stage-c/index.js";
import { VAGUE_NAME_EVIDENCE } from "../../shared/stage-c/per-dish.js";
import { HIGH_RISK_PATTERNS } from "../../shared/lexicon/lexicon.v1.js";
import { allergens, dishOf, ev, menuOf, okBatch, run, wire } from "./helpers.js";

const bad = (s: string, lang?: string) => expect(checkC8(s, ACTIVE_LEXICON, lang).ok, s).toBe(false);
const good = (s: string, lang?: string) => expect(checkC8(s, ACTIVE_LEXICON, lang), s).toEqual({ ok: true, rule: null });

describe("C-8 banned phrases", () => {
  it.each([
    "This dish is safe for you", "Safely enjoyed", "An allergen-free classic", "allergy-friendly", "Free from nuts",
    "free of dairy", "Contains no egg", "does not contain gluten", "doesn't contain milk", "No allergens here",
    "without any worries", "Guaranteed", "100% vegan", "certified", "verified", "approved by chef", "cleared",
    "risk-free", "harmless", "you can eat this", "OK to eat", "fine for you", "no risk", "nothing to worry about", "Don't worry",
    "Nut-free brownie", "gluten free pasta", "dairy-free sauce", "SAFE", "Safé",
    "Es seguro para ti", "sin alérgenos", "libre de gluten", "no contiene huevo", "livre de lactose", "não contém leite", "sem alérgenos",
  ])("bans %s", (s) => bad(s));
  it.each(["Stir-fried rice noodles with shrimp and egg", "Grilled fish with lemon", "A creamy tomato soup", "100 g portion", "Saffron rice"])(
    "allows %s",
    (s) => good(s),
  );
});

describe("C8 absence-phrase rule", () => {
  it.each([
    ["Pad thai made without peanuts", "en"], ["no peanuts in this one", "en"], ["peanuts are not used", "en"],
    ["the cashews can be left off", "en"], ["Arroz sin maní", "es"], ["sin huevo", "es"], ["Frango sem amendoim", "pt"],
    ["ni leche ni huevo", "es"], ["hold the cheese", "en"],
  ])("flags %s", (s, lang) => bad(s, lang));
  it("pt 'no' (= 'in the') is not an absence marker for pt text", () => {
    good("Frango no leite de coco com camarão", "pt");
    bad("no milk in this dish", "en");
  });
  it("a hit in model text replaces the field with the neutral fallback; levels unchanged", () => {
    const m = run(menuOf([{ name: "Main", dishes: [{ name: "Pad Thai" }] }]), [
      okBatch([wire("s1-d1", {
        name_translated: "Pad Thai (safe)",
        explanation: "Made without peanuts.",
        diet_notes: "Nut-free.",
        allergens: allergens("not_expected", { peanuts: { level: "likely", evidence: "safe, no peanuts" } }),
      })]),
    ]);
    const d = dishOf(m, "s1-d1").dish;
    expect(d.name_translated).toBe("Pad Thai");
    expect(d.explanation).toBe("Menu Lens can't describe this dish. Ask your server.");
    expect(d.diet_notes).toBe("Ask your server about diet details.");
    expect(ev(m, "s1-d1", "peanuts")).toBe("See menu; ask your server");
    expect(d.allergens.find((f) => f.allergen === "peanuts")?.level).toBe("likely");
    expect(m.diagnostics.rule_hits["C-8"]).toBeGreaterThan(0);
  });
});

describe("fallback and code strings pass C-8 (incl. absence)", () => {
  it.each([...CODE_STRINGS_CHECKED_BY_C8, VAGUE_NAME_EVIDENCE].map((s) => [s]))("%s", (s) => good(s));
  it("every lexicon v1 pattern evidence string passes C-8", () => {
    for (const p of HIGH_RISK_PATTERNS) expect(checkC8(p.evidence, ACTIVE_LEXICON).ok, `${p.id}: ${p.evidence}`).toBe(true);
  });
});
