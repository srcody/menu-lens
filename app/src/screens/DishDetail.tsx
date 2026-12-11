import { ALLERGEN_KEYS } from "../../shared/constants";
import { badgeFor, type FrozenDish } from "../../shared/stage-c";
import type { Profile } from "../../shared/schema";
import { cropNoteFor } from "../../shared/ui/results-copy";
import { CHECK_FAILED } from "../../shared/stage-c";
import { localizeStageC } from "../../shared/ui/stage-c-copy";
import { AllergenBadge } from "../components/AllergenBadge";
import { DisclaimerBlock } from "../components/DisclaimerBlock";
import { dietLine } from "../components/DishRow";
import { useI18n } from "../i18n";
import { sortBadges } from "../lib/row-model";

interface Props {
  fd: FrozenDish;
  profile: Profile;
  onBack: () => void;
  onCard: () => void;
}

/** S8 dish detail (post-freeze only). Evidence is always on the page; the disclaimer sits under the profile badges and at the bottom. */
export function DishDetail({ fd, profile, onBack, onCard }: Props) {
  const { t, lang } = useI18n();
  const d = fd.dish;
  const failed = d.analysis_failed === true;
  const all = ALLERGEN_KEYS.map((k) => ({ allergen: k, kind: badgeFor(d, k, profile), evidence: d.allergens.find((f) => f.allergen === k)?.evidence ?? null }));
  const mine = sortBadges(all.filter((b) => profile.allergens.includes(b.allergen)));
  const others = sortBadges(all.filter((b) => !profile.allergens.includes(b.allergen)));
  const stated = d.likely_ingredients.filter((i) => i.source === "stated").map((i) => i.name);
  const typical = d.likely_ingredients.filter((i) => i.source === "typical").map((i) => i.name);
  const crop = cropNoteFor(fd, lang);
  const n = profile.allergens.length;
  return (
    <main className="screen detail">
      <button type="button" className="link" onClick={onBack}>{t("common.back")}</button>
      <h1>{failed ? d.name_original : d.name_translated}</h1>
      {!failed && d.name_translated !== d.name_original && <p className="dish-original">{t("detail.original", { name: d.name_original })}</p>}
      {(d.price_text ?? d.price) !== null && <p className="price">{d.price_text ?? String(d.price)}</p>}
      <p className="dish-explanation">{localizeStageC(failed ? CHECK_FAILED : d.explanation, lang)}</p>
      {crop && <p className="crop-note">{crop}</p>}

      <h2>{t("detail.yourAllergens")}</h2>
      {mine.length === 0 ? <p>{t("detail.noneChecked")}</p> : mine.map((b) => <AllergenBadge key={b.allergen} allergen={b.allergen} kind={b.kind} evidence={b.evidence} alwaysDetail />)}
      <DisclaimerBlock />

      <h2>{t("detail.allAllergens")}</h2>
      {others.map((b) => <AllergenBadge key={b.allergen} allergen={b.allergen} kind={b.kind} evidence={b.evidence} alwaysDetail />)}
      {d.menu_claims.map((c, i) => <p key={i} className="menu-claim">{t("detail.menuSays", { claim: c })}</p>)}

      {profile.diets.length > 0 && (
        <>
          <h2>{t("detail.diets")}</h2>
          <ul className="diet-chips">{profile.diets.map((diet) => <li key={diet} className={`diet diet-${d.diets[diet]}`}>{dietLine(t, { diet, fit: d.diets[diet] })}</li>)}</ul>
          {d.diet_notes && <p>{localizeStageC(d.diet_notes, lang)}</p>}
        </>
      )}

      {(stated.length > 0 || typical.length > 0) && (
        <>
          <h2>{t("detail.ingredients")}</h2>
          {stated.length > 0 && <p>{t("detail.stated", { list: stated.join(", ") })}</p>}
          {typical.length > 0 && <p>{t("detail.typical", { list: typical.join(", ") })}</p>}
        </>
      )}

      {d.calories && (
        <>
          <h2>{t("detail.calories")}</h2>
          <p>{t(d.calories.basis === "stated" ? "detail.calories.stated" : "detail.calories.estimate", { min: d.calories.min, max: d.calories.max })}</p>
        </>
      )}

      <DisclaimerBlock />
      {n > 0 && <button type="button" className="primary" onClick={onCard}>{t(n === 1 ? "action.card.one" : "action.card.many", { n })}</button>}
    </main>
  );
}
