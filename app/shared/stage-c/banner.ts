// Failed-dish banner and whole-menu error E6 (PD §4.B 6c; ARR sign-off item 2; RT C16).
// More than 25% of dishes failed => E6; exactly 25% still shows the banner.
import { BANNER_FAILED_MANY, BANNER_FAILED_ONE, BANNER_FRYER_MANY, BANNER_FRYER_ONE } from "./strings.js";

export type BannerState =
  | { readonly kind: "none" }
  | {
      readonly kind: "banner";
      readonly count: number;
      readonly key: "banner.failed.one" | "banner.failed.many";
      readonly text: string;
      readonly fryer_key: "banner.failed.fryer.one" | "banner.failed.fryer.many" | null;
      readonly fryer_text: string | null;
    }
  | { readonly kind: "error_e6"; readonly count: number };

export function computeBanner(failed: number, total: number, c5fFired: boolean): BannerState {
  if (failed <= 0 || total <= 0) return { kind: "none" };
  if (failed * 4 > total) return { kind: "error_e6", count: failed }; // > 25%, integer math
  const one = failed === 1;
  return {
    kind: "banner",
    count: failed,
    key: one ? "banner.failed.one" : "banner.failed.many",
    text: one ? BANNER_FAILED_ONE : BANNER_FAILED_MANY.replace("{n}", String(failed)),
    fryer_key: c5fFired ? (one ? "banner.failed.fryer.one" : "banner.failed.fryer.many") : null,
    fryer_text: c5fFired ? (one ? BANNER_FRYER_ONE : BANNER_FRYER_MANY) : null,
  };
}
