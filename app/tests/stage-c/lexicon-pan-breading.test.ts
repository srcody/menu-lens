// Kai: `pan` must not hit English cooking methods; "breading" is a wheat+egg term. Free tests.
import { describe, expect, it } from "vitest";
import { atLeast, lvl, menuOf, okBatch, run, wire } from "./helpers.js";

const one = (name: string, desc: string | null = null, translated = name) =>
  run(menuOf([{ name: "Menu", dishes: [{ name, desc }] }]), [okBatch([wire("s1-d1", { name_translated: translated })])]);

describe("lexicon `pan` (es bread) vs English cooking methods", () => {
  it.each(["Pan-grilled halloumi cheese with tomato and mint", "Pan-fried halloumi", "Pan-seared scallops", "Pan-roasted chicken", "Pan grilled halloumi"])(
    "%s: no wheat from `pan`",
    (n) => {
      expect(lvl(one(n), "s1-d1", "wheat")).toBe("not_expected");
    },
  );
  it.each(["Pan con tomate", "Pan de ajo", "Pan casero con aceite"])("%s: wheat >= likely", (n) => {
    expect(atLeast(lvl(one(n), "s1-d1", "wheat"), "likely")).toBe(true);
  });
  it("Spanish pan in a description still hits when English cooking words are elsewhere", () => {
    expect(atLeast(lvl(one("Tapa", "pan-seared jamon sobre pan tostado"), "s1-d1", "wheat"), "likely")).toBe(true);
  });
});

describe("`breading` term", () => {
  it("raises wheat and egg to likely", () => {
    const m = one("Chicken tenders", "crispy breading, honey mustard");
    expect(atLeast(lvl(m, "s1-d1", "wheat"), "likely")).toBe(true);
    expect(atLeast(lvl(m, "s1-d1", "egg"), "likely")).toBe(true);
  });
});

describe("`pao` misfire (B3) and oats in any form", () => {
  it("nam prik pao does not hit Portuguese `pao`; Pao still does", () => {
    expect(lvl(one("Tom Yum", "lemongrass, chili paste (nam prik pao)"), "s1-d1", "wheat")).toBe("not_expected");
    expect(atLeast(lvl(one("Pão na chapa"), "s1-d1", "wheat"), "likely")).toBe(true);
  });
  it.each(["Oatmeal", "Granola bowl", "Bircher muesli"])("%s: gluten_cereals >= likely", (n) => {
    expect(atLeast(lvl(one(n), "s1-d1", "gluten_cereals"), "likely")).toBe(true);
  });
});
