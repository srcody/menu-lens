import { describe, expect, it } from "vitest";
import {
  BANNER_FAILED_MANY, BANNER_FAILED_ONE, BANNER_FRYER_MANY, BANNER_FRYER_ONE, C1_MISSING_EVIDENCE, C2_EVIDENCE, C5F_DIET_NOTE,
  C5F_EVIDENCE, C5_EVIDENCE_PREFIX, C6_BAKERY_EVIDENCE, C7F_CLAIM_LABELS, CHECK_FAILED, EMPTY_STATE, FALLBACK_CHAT,
  FALLBACK_DIET_NOTES, FALLBACK_EVIDENCE, FALLBACK_EXPLANATION, FALLBACK_REASON, REASON_MATCHES_PREFIX, c7fEvidence,
} from "../../shared/stage-c/strings";
import * as C from "../../shared/ui/stage-c-copy";
import { localizeStageC } from "../../shared/ui/stage-c-copy";


describe("localizeStageC", () => {
  const cases: [string, Record<"en" | "es" | "pt-BR", string>][] = [
    [CHECK_FAILED, C.CHECK_FAILED_COPY], [C5F_EVIDENCE, C.C5F_EVIDENCE_COPY], [C5F_DIET_NOTE, C.C5F_DIET_NOTE_COPY],
    [BANNER_FAILED_ONE, C.BANNER_FAILED_ONE_COPY], [BANNER_FRYER_ONE, C.BANNER_FRYER_ONE_COPY], [BANNER_FRYER_MANY, C.BANNER_FRYER_MANY_COPY],
    [EMPTY_STATE, C.EMPTY_STATE_COPY], [C2_EVIDENCE, C.C2_EVIDENCE_COPY], [C1_MISSING_EVIDENCE, C.C1_MISSING_EVIDENCE_COPY],
    [C6_BAKERY_EVIDENCE, C.C6_BAKERY_EVIDENCE_COPY], [FALLBACK_EVIDENCE, C.FALLBACK_EVIDENCE_COPY],
    [FALLBACK_EXPLANATION, C.FALLBACK_EXPLANATION_COPY], [FALLBACK_DIET_NOTES, C.FALLBACK_DIET_NOTES_COPY],
    [FALLBACK_REASON, C.FALLBACK_REASON_COPY], [FALLBACK_CHAT, C.FALLBACK_CHAT_COPY],
  ];
  for (const lang of ["es", "pt-BR"] as const) {
    it(`maps every exact constant (${lang})`, () => {
      for (const [en, copy] of cases) expect(localizeStageC(en, lang)).toBe(copy[lang]);
    });
    it(`maps the templates (${lang})`, () => {
      expect(localizeStageC(BANNER_FAILED_MANY.replace("{n}", "12"), lang)).toBe(C.BANNER_FAILED_MANY_COPY[lang].replace("{n}", "12"));
      expect(localizeStageC(`${C5_EVIDENCE_PREFIX}Pad Thai`, lang)).toBe(`${C.C5_EVIDENCE_PREFIX_COPY[lang]}Pad Thai`);
      expect(localizeStageC(`${REASON_MATCHES_PREFIX}seafood`, lang)).toBe(`${C.REASON_MATCHES_PREFIX_COPY[lang]}seafood`);
      for (const c of C7F_CLAIM_LABELS) expect(localizeStageC(c7fEvidence(c), lang)).toBe(C.c7fEvidenceCopy[lang](c));
    });
    it(`passes unknown strings through (${lang})`, () => {
      for (const s of ["", "Pad Thai", "Menu claims banana-free. Not verified. Confirm with your server.", "Menu Lens couldn't check allergens for x dishes. Ask your server about them.", C5_EVIDENCE_PREFIX]) {
        expect(localizeStageC(s, lang)).toBe(s);
      }
    });
  }
  it("en is the identity", () => {
    expect(localizeStageC(CHECK_FAILED, "en")).toBe(CHECK_FAILED);
  });
});
