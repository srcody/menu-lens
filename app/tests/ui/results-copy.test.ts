// C5 / B6 (crop-ask-rule-review.md): ask badge reason, crop note, disclaimer. Pins copy plus the stage-C -> UI path.
import { describe, expect, it } from "vitest";
import {
  ALLERGEN_DISPLAY,
  askBadgeA11y,
  askBadgeText,
  cropNoteFor,
  disclaimerText,
  RESULT_COPY,
  RESULT_COPY_APPROVED,
  type UiLang,
} from "../../shared/ui/results-copy.js";
import { ALLERGEN_KEYS } from "../../shared/constants.js";
import { lvl, menuOf, okBatch, run, wire, dishOf } from "../stage-c/helpers.js";

const LANGS: UiLang[] = ["en", "es", "pt-BR"];
const dishRun = (desc: string | null, legibility: "clear" | "partial" | "unclear") =>
  run(menuOf([{ name: "Main", dishes: [{ name: "Green Curry", desc, legibility }] }]), [okBatch([wire("s1-d1")])]);

describe("C5 ask badge", () => {
  it("EN is exactly 'Unknown: ask your server about {allergen}' (C5 ruling)", () => {
    expect(askBadgeText("ask", "peanuts", "en")).toBe("Unknown: ask your server about peanuts");
    expect(askBadgeA11y("ask", "peanuts", "en")).toBe(
      "Unknown: ask your server about peanuts. Menu Lens can't tell from this menu. Ask your server.",
    );
  });
  it.each(ALLERGEN_KEYS)("EN badge for %s names the allergen and says ask your server", (k) => {
    const t = askBadgeText("ask", k, "en")!;
    expect(t).toContain("ask your server");
    expect(t).toContain(ALLERGEN_DISPLAY.en[k]);
    expect(t).not.toContain("{");
  });
  it("all three languages approved (C5 ruling addendum)", () => {
    expect(RESULT_COPY_APPROVED).toEqual({ en: true, es: true, "pt-BR": true });
  });
  it("other levels get no ask text", () => {
    expect(askBadgeText("not_expected", "milk", "en")).toBeNull();
    expect(askBadgeText("likely", "milk", "en")).toBeNull();
    expect(askBadgeA11y("possible", "milk", "en")).toBeNull();
  });
  it.each(LANGS)("%s: reason and next step, not a bare 'Ask'", (l) => {
    const t = RESULT_COPY[l].badgeAsk;
    expect(t.length).toBeGreaterThan(12);
    expect(t).toMatch(/:/);
    expect(t).toContain("{allergen}");
  });
  it("a partial dish's not_expected allergen reaches the badge as ask (C-2 -> UI)", () => {
    const m = dishRun("Coconut curry", "partial");
    expect(askBadgeText(lvl(m, "s1-d1", "tree_nuts"), "tree_nuts", "en")).toBe("Unknown: ask your server about tree nuts");
  });
});

describe("C5 crop note", () => {
  const NOTE =
    "Part of this description is cut off or hard to read, so Menu Lens can't fully check this dish. Retake the photo or ask your server.";
  it("EN wording is exact for a stage-A partial dish", () => {
    expect(cropNoteFor(dishOf(dishRun("Coconut curry with rice.", "partial"), "s1-d1"), "en")).toBe(NOTE);
  });
  it("shown for unclear", () => {
    expect(cropNoteFor(dishOf(dishRun("Coconut curry with rice.", "unclear"), "s1-d1"), "en")).toBe(NOTE);
  });
  it("C-2T: stage A said clear but description ends 'your choice of' -> note shown and badge is ask", () => {
    const m = dishRun("Coconut curry with your choice of", "clear");
    expect(dishOf(m, "s1-d1").dish.legibility).toBe("partial");
    expect(cropNoteFor(dishOf(m, "s1-d1"), "en")).toBe(NOTE);
    expect(askBadgeText(lvl(m, "s1-d1", "tree_nuts"), "tree_nuts", "en")).toBe("Unknown: ask your server about tree nuts");
  });
  it("clear, complete dish: no note", () => {
    expect(cropNoteFor(dishOf(dishRun("Coconut curry with rice.", "clear"), "s1-d1"), "en")).toBeNull();
  });
  it.each(LANGS)("%s: ES/PT note exists and differs from EN where translated", (l) => {
    const m = dishRun("x", "partial");
    const t = cropNoteFor(dishOf(m, "s1-d1"), l);
    expect(t).toBeTruthy();
    if (l !== "en") expect(t).not.toBe(NOTE);
  });
});

describe("results-screen disclaimer and banned word", () => {
  it.each(LANGS)("%s: disclaimer present and non-empty", (l) => {
    expect(disclaimerText(l).length).toBeGreaterThan(40);
  });
  it("EN disclaimer is verbatim (docs/08)", () => {
    expect(disclaimerText("en")).toBe(
      "Menu Lens estimates ingredients from the menu and typical recipes. Always confirm allergens with restaurant staff.",
    );
  });
  it.each(LANGS)("%s: no string says safe/seguro", (l) => {
    for (const s of Object.values(RESULT_COPY[l])) expect(s).not.toMatch(/\bsafe\b|\bseguro\b|\bsegura\b/i);
    for (const s of Object.values(ALLERGEN_DISPLAY[l])) expect(s).not.toMatch(/\bsafe\b|\bseguro\b|\bsegura\b/i);
  });
});
