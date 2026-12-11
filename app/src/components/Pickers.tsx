import { useState } from "react";
import { ALLERGEN_KEYS, DIET_KEYS, EU_ADDITION_KEYS, US9_KEYS, isValidatedKey, type AllergenKey, type DietKey } from "../../shared/constants";
import { ALLERGEN_DISPLAY } from "../../shared/ui/results-copy";
import { LANG_LABEL, UI_LANGS, useI18n, type UiLang } from "../i18n";
import type { StoredState } from "../lib/storage";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function LanguagePicker({ value, onChange }: { value: UiLang; onChange: (l: UiLang) => void }) {
  const { t } = useI18n();
  return (
    <fieldset>
      <legend>{t("onboard.language")}</legend>
      {UI_LANGS.map((l) => (
        <label key={l} className="radio">
          <input type="radio" name="lang" checked={value === l} onChange={() => onChange(l)} lang={l} />
          <span lang={l}>{LANG_LABEL[l]}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Pure state transitions so tests and screens share the S2 rules. */
export function toggleAllergen(s: StoredState, key: AllergenKey): StoredState {
  const has = s.profile.allergens.includes(key);
  const allergens = has ? s.profile.allergens.filter((k) => k !== key) : ALLERGEN_KEYS.filter((k) => k === key || s.profile.allergens.includes(k));
  return { ...s, noAllergies: false, profile: { ...s.profile, allergens, eu_mode: allergens.some((k) => (EU_ADDITION_KEYS as readonly string[]).includes(k)) } };
}
export function setNoAllergies(s: StoredState, on: boolean): StoredState {
  return on ? { ...s, noAllergies: true, profile: { ...s.profile, allergens: [], eu_mode: false } } : { ...s, noAllergies: false };
}

export function AllergenPicker({ state, update }: { state: StoredState; update: (fn: (s: StoredState) => StoredState) => void }) {
  const { t, lang } = useI18n();
  const [more, setMore] = useState(state.profile.eu_mode);
  const name = (k: AllergenKey) => cap(ALLERGEN_DISPLAY[lang][k]);
  const tile = (k: AllergenKey) => {
    const on = state.profile.allergens.includes(k);
    const unv = !isValidatedKey(k);
    return (
      <li key={k}>
        <button
          type="button"
          className={`tile${on ? " on" : ""}`}
          aria-pressed={on}
          aria-describedby={unv ? `unv-${k}` : undefined}
          onClick={() => update((s) => toggleAllergen(s, k))}
        >
          <span aria-hidden="true">{on ? "✓ " : ""}</span>
          {name(k)}
          {unv && <span className="tag"> {t("allergen.unvalidated.tag")}</span>}
        </button>
        {unv && (
          <p id={`unv-${k}`} className="help">
            {t("allergen.unvalidated.help", { allergen: name(k) })}
          </p>
        )}
      </li>
    );
  };
  const chosen = state.profile.allergens.map((k) => (isValidatedKey(k) ? name(k) : t("profile.chip.unvalidated", { allergen: name(k) })));
  return (
    <div>
      <ul className="tiles">{US9_KEYS.map(tile)}</ul>
      <button type="button" className="link" aria-expanded={more} onClick={() => setMore(!more)}>
        {t("profile.allergens.more", { n: EU_ADDITION_KEYS.length })}
      </button>
      {more && <ul className="tiles">{EU_ADDITION_KEYS.map(tile)}</ul>}
      <label className="check">
        <input type="checkbox" checked={state.noAllergies} onChange={(e) => update((s) => setNoAllergies(s, e.target.checked))} />
        <span>{t("profile.noAllergies")}</span>
      </label>
      <p aria-live="polite">{chosen.length ? t("profile.allergens.selected", { list: chosen.join(", ") }) : t("profile.allergens.none")}</p>
    </div>
  );
}

export function DietPicker({ state, update }: { state: StoredState; update: (fn: (s: StoredState) => StoredState) => void }) {
  const { t } = useI18n();
  return (
    <fieldset>
      <legend>{t("profile.diets.title")}</legend>
      <div className="chips">
        {DIET_KEYS.map((d: DietKey) => {
          const on = state.profile.diets.includes(d);
          return (
            <button
              key={d}
              type="button"
              className={`chip${on ? " on" : ""}`}
              aria-pressed={on}
              onClick={() => update((s) => ({ ...s, profile: { ...s.profile, diets: on ? s.profile.diets.filter((x) => x !== d) : DIET_KEYS.filter((x) => x === d || s.profile.diets.includes(x)) } }))}
            >
              {on ? "✓ " : ""}
              {t(`diet.${d}`)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function BudgetField({ state, update }: { state: StoredState; update: (fn: (s: StoredState) => StoredState) => void }) {
  const { t } = useI18n();
  const [raw, setRaw] = useState(state.profile.budget_max === null ? "" : String(state.profile.budget_max));
  return (
    <label className="field">
      <span>{t("profile.budget.label")}</span>
      <input
        type="text"
        inputMode="decimal"
        value={raw}
        onChange={(e) => {
          setRaw(e.target.value);
          const n = Number(e.target.value.replace(",", ".").trim());
          const v = e.target.value.trim() === "" || !Number.isFinite(n) || n < 0 ? null : n;
          update((s) => ({ ...s, profile: { ...s.profile, budget_max: v } }));
        }}
      />
      <small>{t("profile.budget.hint")}</small>
    </label>
  );
}
