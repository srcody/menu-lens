// The one module that touches localStorage. Profile and settings only: photos and menu results are never
// persisted here (photos stay in memory; History is out of scope this sprint).
import { validateProfile, type Profile } from "../../shared/schema";
import { detectLang } from "../i18n";

export const STORAGE_KEY = "menulens.profile.v1";
const KEY_PREFIX = "menulens.";

export interface StoredState {
  version: 1;
  profile: Profile;
  /** S2: the user explicitly chose "I have no food allergies" (distinct from "unanswered"). */
  noAllergies: boolean;
  /** S1: acknowledged the disclaimer (ALG-21). */
  acknowledged: boolean;
}

export function defaultState(lang = detectLang()): StoredState {
  return {
    version: 1,
    profile: { allergens: [], diets: [], language: lang, budget_max: null, likes: [], dislikes: [], eu_mode: false },
    noAllergies: false,
    acknowledged: false,
  };
}

/** S2 must be answered: at least one allergen, or the explicit "none" choice. */
export const allergensAnswered = (s: StoredState): boolean => s.profile.allergens.length > 0 || s.noAllergies;

/** First run is over once the disclaimer is acknowledged and S2 is answered. */
export const onboardingComplete = (s: StoredState): boolean => s.acknowledged && allergensAnswered(s);

function store(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Returns null on first run, on corrupt data or on an unknown version (never throws). */
export function loadState(): StoredState | null {
  const raw = store()?.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Partial<StoredState> | null;
    if (!o || o.version !== 1 || typeof o.acknowledged !== "boolean" || typeof o.noAllergies !== "boolean") return null;
    const p = validateProfile(o.profile);
    if (!p.ok) return null;
    return { version: 1, profile: p.value, noAllergies: o.noAllergies, acknowledged: o.acknowledged };
  } catch {
    return null;
  }
}

export function saveState(s: StoredState): void {
  try {
    store()?.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked: the in-memory state still works for this session */
  }
}

/** "Delete all my data": removes every key this app owns. */
export function deleteAllData(): void {
  const st = store();
  if (!st) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < st.length; i++) {
      const k = st.key(i);
      if (k?.startsWith(KEY_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => st.removeItem(k));
  } catch {
    /* ignore */
  }
}
