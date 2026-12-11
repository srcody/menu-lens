import { describe, expect, it } from "vitest";
import { ALLERGEN_KEYS } from "../../shared/constants";
import { CARD_GLOSSARY, CARD_LANGS, buildCardText, cardLangFor } from "./server-card";

describe("server card text", () => {
  it("lists every allergen it is given, in every language, with examples, from the fixed glossary", () => {
    for (const lang of CARD_LANGS) {
      const c = buildCardText(lang, ALLERGEN_KEYS);
      expect(c.items).toEqual(ALLERGEN_KEYS.map((k) => CARD_GLOSSARY[lang][k]));
      for (const i of c.items) expect(i).toMatch(/\(.+,.+\)/); // 2 to 3 plain examples
      expect(c.crossContact.length).toBeGreaterThan(20);
    }
  });
  it("en master matches ARR 4.3 and no language says safe or asks which dishes are free of anything", () => {
    const en = buildCardText("en", ["peanuts"]);
    expect([en.intro, en.cannotEat, en.small, en.ask, en.crossContact, en.thanks]).toEqual([
      "I have a serious food allergy.",
      "I cannot eat:",
      "Even a small amount can make me very ill.",
      "Please tell me which dishes contain these, including in sauces, oils, stocks, dressings and garnishes.",
      "Please also tell me if food is cooked in shared fryers, pans or on shared surfaces.",
      "Thank you very much for your help.",
    ]);
    for (const lang of CARD_LANGS) {
      expect(JSON.stringify(buildCardText(lang, ALLERGEN_KEYS))).not.toMatch(/\bsafe\b|\bseguro\b|\bsem\b|\bsin\b|free|libre|livre/i);
    }
  });
  it("maps menu languages to reviewed templates and leaves gap languages null", () => {
    expect(cardLangFor("es-MX")).toBe("es");
    expect(cardLangFor("pt")).toBe("pt-BR");
    expect(cardLangFor("th")).toBeNull();
  });
});
