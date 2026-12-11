// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { STORAGE_KEY, allergensAnswered, defaultState, deleteAllData, loadState, onboardingComplete, saveState } from "./storage";

beforeEach(() => localStorage.clear());

describe("profile storage", () => {
  it("round-trips a profile under the versioned key", () => {
    const s = defaultState("es");
    s.acknowledged = true;
    s.profile.allergens = ["peanuts", "mustard"];
    s.profile.diets = ["vegan"];
    s.profile.budget_max = 18.5;
    saveState(s);
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(loadState()).toEqual(s);
  });
  it("distinguishes unanswered from 'no allergies'", () => {
    const s = defaultState("en");
    expect(allergensAnswered(s)).toBe(false);
    expect(allergensAnswered({ ...s, noAllergies: true })).toBe(true);
    expect(onboardingComplete({ ...s, noAllergies: true })).toBe(false); // not acknowledged
  });
  it("ignores corrupt or unknown-version data", () => {
    localStorage.setItem(STORAGE_KEY, "{oops");
    expect(loadState()).toBeNull();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2 }));
    expect(loadState()).toBeNull();
  });
  it("delete all removes every menulens key and nothing else", () => {
    saveState({ ...defaultState("en"), acknowledged: true, noAllergies: true });
    localStorage.setItem("menulens.other", "1");
    localStorage.setItem("unrelated", "keep");
    deleteAllData();
    expect(loadState()).toBeNull();
    expect(localStorage.getItem("menulens.other")).toBeNull();
    expect(localStorage.getItem("unrelated")).toBe("keep");
  });
});
