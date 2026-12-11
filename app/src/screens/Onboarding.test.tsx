import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import { loadState } from "../lib/storage";
import { AppStateProvider } from "../state";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const renderApp = () => render(<AppStateProvider><App /></AppStateProvider>);

describe("onboarding", () => {
  it("S2 cannot be skipped: Continue stays disabled until an allergen or 'no allergies' is chosen", async () => {
    const u = userEvent.setup();
    renderApp();
    await u.click(screen.getByRole("button", { name: /I understand/ }));
    const cont = screen.getByRole("button", { name: "Continue" });
    expect(cont).toHaveProperty("disabled", true);
    expect(screen.queryByRole("button", { name: /Skip/ })).toBeNull();
    await u.click(screen.getByRole("checkbox", { name: "I have no food allergies" }));
    expect(cont).toHaveProperty("disabled", false);
    // choosing an allergen clears the "none" choice
    await u.click(screen.getByRole("button", { name: /Peanuts/ }));
    expect(screen.getByRole("checkbox", { name: "I have no food allergies" })).toHaveProperty("checked", false);
    expect(cont).toHaveProperty("disabled", false);
    await u.click(screen.getByRole("button", { name: /Peanuts/ }));
    expect(cont).toHaveProperty("disabled", true);
  });

  it("completes to the Scan tab, saves the profile, and delete-all returns to first run", async () => {
    const u = userEvent.setup();
    renderApp();
    await u.click(screen.getByRole("button", { name: /I understand/ }));
    await u.click(screen.getByRole("button", { name: /Peanuts/ }));
    await u.click(screen.getByRole("button", { name: "Continue" }));
    await u.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(screen.getByText("Photograph a menu")).toBeTruthy();
    expect(loadState()?.profile.allergens).toEqual(["peanuts"]);

    await u.click(screen.getByRole("button", { name: "Profile" }));
    await u.click(screen.getByRole("button", { name: "Delete all my data" }));
    await u.click(screen.getByRole("button", { name: "Yes, delete everything" }));
    expect(loadState()).toBeNull();
    expect(screen.getByRole("button", { name: /I understand/ })).toBeTruthy();
  });

  it("no UI string uses the word 'safe'", async () => {
    const files = await Promise.all(["en", "es", "pt-BR"].map((l) => import(`../i18n/${l}.json`)));
    for (const f of files) for (const v of Object.values(f.default as Record<string, string>)) expect(v).not.toMatch(/\bsafe/i);
  });
});
