import { useCallback, useState } from "react";
import { ServerCard } from "../components/ServerCard";
import { disclaimerText } from "../../shared/ui/results-copy";
import { AllergenPicker, BudgetField, DietPicker, LanguagePicker } from "../components/Pickers";
import { useI18n } from "../i18n";
import { useAppState } from "../state";

/** S13: edit language, allergens, diets, budget (autosaved); delete all data with a confirm step. */
export function ProfileScreen() {
  const { state, update, lang, deleteAll } = useAppState();
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  const [card, setCard] = useState(false);
  const closeCard = useCallback(() => setCard(false), []);
  return (
    <main className="screen">
      <h1>{t("profile.title")}</h1>
      <LanguagePicker value={lang} onChange={(l) => update((s) => ({ ...s, profile: { ...s.profile, language: l } }))} />
      <h2>{t("profile.allergens.title")}</h2>
      <p>{t("profile.unchecked")}</p>
      <AllergenPicker state={state} update={update} />
      <DietPicker state={state} update={update} />
      <BudgetField state={state} update={update} />
      <p>{disclaimerText(lang)}</p>
      {state.profile.allergens.length > 0 && <button type="button" onClick={() => setCard(true)}>{t("profile.showCard")}</button>}
      {card && <ServerCard allergens={state.profile.allergens} onClose={closeCard} />}
      {confirming ? (
        <div role="alertdialog" aria-labelledby="del-q" className="confirm">
          <p id="del-q">{t("profile.delete.confirm")}</p>
          <button type="button" className="danger" onClick={() => { deleteAll(); setConfirming(false); }}>{t("profile.delete.yes")}</button>
          <button type="button" onClick={() => setConfirming(false)}>{t("common.cancel")}</button>
        </div>
      ) : (
        <button type="button" className="danger" onClick={() => setConfirming(true)}>{t("profile.delete")}</button>
      )}
    </main>
  );
}
