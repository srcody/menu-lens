import { createElement, useState } from "react";
import { ALLERGEN_DISPLAY } from "../../shared/ui/results-copy";
import { CHECK_FAILED } from "../../shared/stage-c";
import { localizeStageC } from "../../shared/ui/stage-c-copy";
import { useI18n } from "../i18n";
import type { BadgeModel, DietModel, RowModel } from "../lib/row-model";
import { AllergenBadge } from "./AllergenBadge";

const SHOW_INDIVIDUALLY = 3;
const COLLAPSE_QUIET_OVER = 2;

/**
 * Badge group for one row (ux-flows 4.2). Pre-freeze nothing collapses. Post-freeze: the first 3 non-quiet badges show,
 * the rest sit behind "+N more"; `not_expected` badges fold into one "Not expected: ..." line when there are more than 2,
 * and unvalidated keys are ask-family so they are never folded.
 */
export function BadgeList({ badges }: { badges: readonly BadgeModel[] }) {
  const { t, lang } = useI18n();
  const [more, setMore] = useState(false);
  const quiet = badges.filter((b) => b.kind === "not_expected");
  const checking = badges.filter((b) => b.kind === "checking");
  const loud = badges.filter((b) => b.kind !== "not_expected" && b.kind !== "checking");
  const fold = quiet.length > COLLAPSE_QUIET_OVER;
  const shown = more ? loud : loud.slice(0, SHOW_INDIVIDUALLY);
  const hidden = loud.length - shown.length;
  const names = quiet.map((b) => ALLERGEN_DISPLAY[lang][b.allergen]);
  const list = names.length > 3 ? `${names.slice(0, 3).join(", ")}, +${names.length - 3}` : names.join(", ");
  return (
    <div className="badges">
      {shown.map((b) => <AllergenBadge key={b.allergen} allergen={b.allergen} kind={b.kind} evidence={b.evidence} />)}
      {hidden > 0 && <button type="button" className="link" aria-expanded={false} onClick={() => setMore(true)}>{t("badge.more", { n: hidden })}</button>}
      {checking.map((b) => <AllergenBadge key={b.allergen} allergen={b.allergen} kind="checking" />)}
      {fold
        ? <p className="badge-collapsed">{t("badge.collapsed", { list })}</p>
        : quiet.map((b) => <AllergenBadge key={b.allergen} allergen={b.allergen} kind={b.kind} evidence={b.evidence} />)}
    </div>
  );
}

export function dietLine(t: ReturnType<typeof useI18n>["t"], d: DietModel): string {
  const diet = t(`diet.${d.diet}`);
  return d.fit === "no" ? t("diet.conflict", { diet }) : d.fit === "yes" ? t("diet.fits", { diet }) : t("diet.unclear", { diet });
}

export function DishRow({ row, level = 3, onOpen, reason }: { row: RowModel; level?: 3 | 4; onOpen?: (id: string) => void; reason?: string }) {
  const { t, lang } = useI18n();
  const title = row.nameTranslated ?? row.nameOriginal;
  const heading = createElement(
    `h${level}`,
    { className: "dish-title" },
    onOpen ? <button type="button" className="link dish-open" onClick={() => onOpen(row.id)}>{title}</button> : title,
  );
  return (
    <li className="dish-row" data-dish={row.id}>
      <div className="dish-head">
        {heading}
        {row.priceText && <span className="price">{row.priceText}</span>}
      </div>
      {row.nameTranslated && row.nameTranslated !== row.nameOriginal && <p className="dish-original">{row.nameOriginal}</p>}
      {row.explanation && <p className="dish-explanation">{localizeStageC(row.explanation, lang)}</p>}
      {reason && <p className="why">{t("picks.why", { reason: localizeStageC(reason, lang) })}</p>}
      {row.awaitingText && <p className="dish-checking">{t("dish.checkingIngredients")}</p>}
      {row.failed && <p className="dish-failed">{localizeStageC(CHECK_FAILED, lang)}</p>}
      {row.cropNote && <p className="crop-note">{row.cropNote}</p>}
      {row.badges.length > 0 && <BadgeList badges={row.badges} />}
      {row.diets.length > 0 && (
        <ul className="diet-chips">{row.diets.map((d) => <li key={d.diet} className={`diet diet-${d.fit}`}>{dietLine(t, d)}</li>)}</ul>
      )}
    </li>
  );
}
