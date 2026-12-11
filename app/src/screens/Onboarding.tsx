import { useState } from "react";
import { disclaimerText } from "../../shared/ui/results-copy";
import { AllergenPicker, BudgetField, DietPicker, LanguagePicker } from "../components/Pickers";
import { useI18n } from "../i18n";
import { allergensAnswered } from "../lib/storage";
import { useAppState } from "../state";

/** S1 (language, disclaimer, privacy) -> S2 (allergens, cannot be skipped) -> S3 (diets, budget; skippable). */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const { state, update, lang } = useAppState();
  const { t } = useI18n();
  const [step, setStep] = useState<1 | 2 | 3>(state.acknowledged ? 2 : 1);
  const answered = allergensAnswered(state);
  const progress = <p className="step">{t("step.of", { n: step, total: 3 })}</p>;

  if (step === 1)
    return (
      <main className="screen">
        {progress}
        <h1>{t("app.name")}</h1>
        <LanguagePicker value={lang} onChange={(l) => update((s) => ({ ...s, profile: { ...s.profile, language: l } }))} />
        <h2>{t("onboard.does.title")}</h2>
        <p>{t("onboard.does")}</p>
        <h2>{t("onboard.doesnt.title")}</h2>
        <p>{t("onboard.doesnt")}</p>
        <p>{disclaimerText(lang)}</p>
        <p>{t("profile.unchecked")}</p>
        <h2>{t("onboard.privacy.title")}</h2>
        <p>{t("onboard.privacy")}</p>
        <button type="button" className="primary" onClick={() => { update((s) => ({ ...s, acknowledged: true })); setStep(2); }}>
          {t("onboard.understand")}
        </button>
      </main>
    );

  if (step === 2)
    return (
      <main className="screen">
        {progress}
        <button type="button" className="link" onClick={() => setStep(1)}>{t("common.back")}</button>
        <h1>{t("profile.allergens.title")}</h1>
        <AllergenPicker state={state} update={update} />
        {!answered && <p role="status">{t("profile.allergens.mustAnswer")}</p>}
        <button type="button" className="primary" disabled={!answered} onClick={() => setStep(3)}>
          {t("common.continue")}
        </button>
      </main>
    );

  return (
    <main className="screen">
      {progress}
      <button type="button" className="link" onClick={() => setStep(2)}>{t("common.back")}</button>
      <DietPicker state={state} update={update} />
      <BudgetField state={state} update={update} />
      <button type="button" className="primary" onClick={onDone}>{t("common.continue")}</button>
      <button type="button" className="link" onClick={onDone}>{t("common.skip")}</button>
    </main>
  );
}
