import { ALLERGEN_DISPLAY } from "../../shared/ui/results-copy";
import { isValidatedKey } from "../../shared/constants";
import { useI18n } from "../i18n";
import { useAppState } from "../state";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One-line profile summary chip (S4/S7); opens the Profile tab. Unvalidated keys keep their tag (OD-4). */
export function ProfileSummary({ onOpen }: { onOpen: () => void }) {
  const { state, lang } = useAppState();
  const { t } = useI18n();
  const parts = state.profile.allergens.map((k) => {
    const n = cap(ALLERGEN_DISPLAY[lang][k]);
    return isValidatedKey(k) ? n : t("profile.chip.unvalidated", { allergen: n });
  });
  if (parts.length === 0) parts.push(state.noAllergies ? t("profile.summary.none") : t("profile.summary.empty"));
  parts.push(...state.profile.diets.map((d) => t(`diet.${d}`)));
  return (
    <button type="button" className="chip summary" onClick={onOpen}>
      {t("profile.summary")}: {parts.join(", ")} · {lang}
    </button>
  );
}
