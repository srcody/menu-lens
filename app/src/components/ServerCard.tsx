import { useEffect, useRef, useState } from "react";
import type { AllergenKey } from "../../shared/constants";
import { useI18n, type UiLang } from "../i18n";
import { CARD_LANGS, CARD_LANG_LABEL, CARD_REVIEWED, GAP_NOTICE, UNREVIEWED_NOTICE, buildCardText, cardLangFor, type CardLang, type CardText } from "../lib/server-card";
import { DisclaimerBlock } from "./DisclaimerBlock";

type Choice = CardLang | "gap";
const SIZES = [28, 36, 48] as const;

function CardBlock({ card, heading }: { card: CardText; heading?: string }) {
  return (
    <section className="card-block" lang={card.lang}>
      {heading && <p className="card-sub">{heading}</p>}
      <h2 className="card-intro">{card.intro}</h2>
      <p>{card.cannotEat}</p>
      <ul className="card-allergens">{card.items.map((a, i) => <li key={i}>{a}</li>)}</ul>
      <p>{card.small}</p>
      <p>{card.ask}</p>
      <p className="card-cross">{card.crossContact}</p>
      <p>{card.thanks}</p>
    </section>
  );
}

/** First reviewed language that is not the user's own (generic card from Profile has no menu language). */
const defaultChoice = (user: UiLang): CardLang => (CARD_LANGS.find((l) => l !== user) ?? "en");

/**
 * S11 full-screen modal. Fixed template + fixed glossary, built on the device (src/lib/server-card.ts). Lists every profile
 * allergen, always carries the cross-contact line, never names a dish. Layout: menu language above, your language below.
 * A gap language falls back to English with the not-reviewed notice (no model translation this sprint).
 */
export function ServerCard({ allergens, menuLanguage, onClose }: { allergens: readonly AllergenKey[]; menuLanguage?: string | null; onClose: () => void }) {
  const { t, lang } = useI18n();
  const known = cardLangFor(menuLanguage);
  const isGap = !!menuLanguage && known === null;
  const [choice, setChoice] = useState<Choice>(known ?? (isGap ? "gap" : defaultChoice(lang)));
  const [size, setSize] = useState(0);
  const [dark, setDark] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCloseRef.current(); };
    document.addEventListener("keydown", onKey);
    let lock: { release: () => Promise<void> } | null = null;
    try { void navigator.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => undefined); } catch { /* unsupported: fine */ }
    return () => {
      document.removeEventListener("keydown", onKey);
      void lock?.release().catch(() => undefined);
      opener?.focus?.();
    };
  }, []);

  const top: CardLang = choice === "gap" ? "en" : choice;
  const topCard = buildCardText(top, allergens);
  const notice = choice === "gap";
  // C1: a card whose language is not native-reviewed gets a user-area notice and the full English card right under it.
  const unreviewed = choice !== "gap" && !CARD_REVIEWED[top];
  const englishCard = unreviewed ? buildCardText("en", allergens) : null;
  // When the English card is already shown as the unreviewed fallback, the user's own English block would repeat it.
  const userCard = lang !== top && !(unreviewed && lang === "en") ? buildCardText(lang, allergens) : null;
  return (
    <div className={`card-modal ${dark ? "card-dark" : "card-light"}`} role="dialog" aria-modal="true" aria-label={t("card.title")}>
      <div className="card-bar">
        <button type="button" ref={closeRef} onClick={onClose}>{t("card.close")}</button>
        <label>
          {t("card.langLabel")}{" "}
          <select value={choice} onChange={(e) => setChoice(e.target.value as Choice)}>
            {CARD_LANGS.map((l) => <option key={l} value={l}>{CARD_LANG_LABEL[l]}</option>)}
            {isGap && <option value="gap">{t("card.gapOption", { code: menuLanguage as string })}</option>}
          </select>
        </label>
        <button type="button" disabled={size >= SIZES.length - 1} onClick={() => setSize((s) => s + 1)}>{t("card.bigger")}</button>
        <button type="button" disabled={size <= 0} onClick={() => setSize((s) => s - 1)}>{t("card.smaller")}</button>
        <button type="button" aria-pressed={dark} onClick={() => setDark((d) => !d)}>{t("card.contrast")}</button>
      </div>
      {unreviewed && <div className="card-user"><p role="note" className="card-notice" lang={lang}>{UNREVIEWED_NOTICE[lang]}</p></div>}
      <div className="card-sheet" data-testid="server-card" style={{ fontSize: `${SIZES[size]}px` }}>
        <CardBlock card={topCard} />
        {englishCard && <CardBlock card={englishCard} heading={CARD_LANG_LABEL.en} />}
        {userCard && <CardBlock card={userCard} heading={t("card.yourLang")} />}
        {notice && <p className="card-notice" lang={lang}>{GAP_NOTICE[lang]}</p>}
      </div>
      <div className="card-user"><DisclaimerBlock /></div>
    </div>
  );
}
