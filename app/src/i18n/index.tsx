// UI strings. All fixed text goes through t(). Allergen badge, disclaimer and crop-note strings are NOT here:
// they come from app/shared/ui/results-copy.ts (C5 ruling) so they cannot drift.
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { UiLang } from "../../shared/ui/results-copy";
import en from "./en.json";
import es from "./es.json";
import ptBR from "./pt-BR.json";

export type { UiLang };
export const UI_LANGS: readonly UiLang[] = ["en", "es", "pt-BR"];
export type MessageKey = keyof typeof en;
const CATALOGS: Record<UiLang, Record<string, string>> = { en, es, "pt-BR": ptBR };

export const LANG_LABEL: Record<UiLang, string> = { en: "English", es: "Español", "pt-BR": "Português (Brasil)" };

export function isUiLang(x: unknown): x is UiLang {
  return typeof x === "string" && (UI_LANGS as readonly string[]).includes(x);
}

/** S0: pre-select from navigator.language, else English. */
export function detectLang(nav: string | undefined = typeof navigator === "undefined" ? undefined : navigator.language): UiLang {
  const l = (nav ?? "").toLowerCase();
  if (l.startsWith("pt")) return "pt-BR";
  if (l.startsWith("es")) return "es";
  return "en";
}

export function translate(lang: UiLang, key: MessageKey, vars?: Record<string, string | number>): string {
  const raw = CATALOGS[lang][key] ?? en[key] ?? key;
  return vars ? raw.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : raw;
}

export type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;
interface I18nValue {
  lang: UiLang;
  t: TFn;
}
const Ctx = createContext<I18nValue>({ lang: "en", t: (k, v) => translate("en", k, v) });

export function I18nProvider({ lang, children }: { lang: UiLang; children: ReactNode }) {
  const value = useMemo<I18nValue>(() => ({ lang, t: (k, v) => translate(lang, k, v) }), [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** `const { t, lang } = useI18n()`. */
export const useI18n = (): I18nValue => useContext(Ctx);
export const useT = (): TFn => useContext(Ctx).t;
