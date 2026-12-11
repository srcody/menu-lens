// On-device profile state: loaded from localStorage once, saved on every change (autosave, ux-flows 3.1).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { isUiLang, I18nProvider, type UiLang } from "./i18n";
import { allergensAnswered, defaultState, deleteAllData, loadState, onboardingComplete, saveState, type StoredState } from "./lib/storage";

interface AppStateValue {
  state: StoredState;
  lang: UiLang;
  /** True once S1 is acknowledged and S2 answered. */
  onboarded: boolean;
  update: (fn: (s: StoredState) => StoredState) => void;
  /** "Delete all my data": clears storage and returns to first run. */
  deleteAll: () => void;
}

const Ctx = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredState>(() => loadState() ?? defaultState());
  const update = useCallback((fn: (s: StoredState) => StoredState) => setState((s) => fn(s)), []);
  // Nothing is written until the user has done something (first run stays empty on disk).
  useEffect(() => {
    if (state.acknowledged || allergensAnswered(state)) saveState(state);
  }, [state]);
  const deleteAll = useCallback(() => {
    deleteAllData();
    setState(defaultState());
  }, []);
  const lang: UiLang = isUiLang(state.profile.language) ? state.profile.language : "en";
  const value = useMemo<AppStateValue>(
    () => ({ state, lang, onboarded: onboardingComplete(state), update, deleteAll }),
    [state, lang, update, deleteAll],
  );
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return (
    <Ctx.Provider value={value}>
      <I18nProvider lang={lang}>{children}</I18nProvider>
    </Ctx.Provider>
  );
}

export function useAppState(): AppStateValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppState outside AppStateProvider");
  return v;
}
