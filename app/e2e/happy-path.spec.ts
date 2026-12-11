// Happy path with mocked functions: onboarding (en, peanuts) -> scan -> read -> results -> dish detail -> server card.
// NDJSON shapes follow src/lib/api.ts. Each enrich batch ends with the meta line or stage C treats dishes as C-3.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ALLERGEN_KEYS } from "../shared/constants";
import { askBadgeText, disclaimerText } from "../shared/ui/results-copy";

/** Axe on the current screen: log every violation, fail on serious/critical (Sprint 3 gate, C3 label-in-name included). */
async function axeGate(page: Page, screen: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  console.log(`axe ${screen}:`, JSON.stringify(violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.html.slice(0, 200)) }))));
  const blocking = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(blocking.map((v) => `${v.id} (${v.impact})`), `axe serious/critical on ${screen}`).toEqual([]);
}

const nd = (...lines: unknown[]) => lines.map((l) => JSON.stringify(l)).join("\n") + "\n";
const dish = (id: string, name: string, desc: string | null) => ({
  id, name_original: name, description_original: desc, price: 10, price_text: "$10", legibility: "clear",
});
const MENU = {
  schema_version: "1.1", status: "ok", status_reason: null, menu_language: "en", cuisine_guess: [], currency: "USD",
  menu_allergen_notices: [],
  sections: [{ id: "s1", name_original: "Mains", dishes: [dish("s1-d1", "Pad Thai", "Rice noodles, crushed peanuts"), dish("s1-d2", "Green curry", "Tofu and vegetables"), dish("s1-d3", "Garden salad", "Greens and cucumber")] }],
};
const allergens = (over: Record<string, { level: string; evidence: string | null }> = {}) =>
  Object.fromEntries(ALLERGEN_KEYS.map((k) => [k, over[k] ?? { level: "not_expected", evidence: null }]));
const diets = Object.fromEntries(["vegetarian", "vegan", "pescatarian", "gluten_free", "dairy_free", "halal", "kosher_style"].map((k) => [k, "unclear"]));
const wire = (id: string, name: string, explanation: string, al: ReturnType<typeof allergens>) => ({
  id, name_translated: name, explanation, likely_ingredients: [], allergens: al, diets, diet_notes: null,
  calories: null, spice_level: null, deep_fried: "no", menu_claims: [],
});
const META = { type: "meta", meta: { model: "claude-opus-5-5", status: "ok" } };

/** A small real JPEG, drawn on a canvas in the page (a hand-typed byte string may not decode). */
async function makeJpeg(page: Page): Promise<Buffer> {
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 120; c.height = 160;
    const g = c.getContext("2d") as CanvasRenderingContext2D;
    g.fillStyle = "#fff"; g.fillRect(0, 0, 120, 160);
    g.fillStyle = "#000"; g.font = "14px sans-serif"; g.fillText("Pad Thai 10", 8, 40);
    return c.toDataURL("image/jpeg", 0.8).split(",")[1] ?? "";
  });
  return Buffer.from(b64, "base64");
}

async function mock(page: Page) {
  await page.route("**/.netlify/functions/extract", (r) =>
    r.fulfill({ status: 200, contentType: "application/x-ndjson", body: nd({ type: "progress" }, { type: "menu", menu: MENU }) }));
  await page.route("**/.netlify/functions/enrich", (r) =>
    r.fulfill({
      status: 200, contentType: "application/x-ndjson",
      body: nd(
        { type: "dish", dish: wire("s1-d1", "Pad Thai", "Stir-fried rice noodles with crushed peanuts.", allergens({ peanuts: { level: "stated", evidence: "menu: crushed peanuts" } })) },
        { type: "dish", dish: wire("s1-d2", "Green curry with tofu", "Coconut curry with tofu.", allergens({ peanuts: { level: "ask", evidence: "menu does not say" } })) },
        { type: "dish", dish: wire("s1-d3", "Garden salad", "Fresh greens.", allergens()) },
        META,
      ),
    }));
}

test("happy path: onboarding to server card", async ({ page }) => {
  await mock(page);
  const disclaimer = disclaimerText("en");
  await page.goto("/");

  await page.getByRole("button", { name: "I understand, continue" }).click();
  await page.getByText("Peanuts", { exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click(); // S3 diets/budget, nothing chosen

  await page.getByTestId("gallery-input").setInputFiles({ name: "menu.jpg", mimeType: "image/jpeg", buffer: await makeJpeg(page) });
  await page.getByRole("button", { name: "Read menu" }).click();

  await expect(page.getByRole("heading", { name: "Best matches for your profile" })).toBeVisible();
  await expect(page.getByTestId("disclaimer").first()).toHaveText(disclaimer);
  await expect(page.getByText(askBadgeText("ask", "peanuts", "en") as string).first()).toBeVisible(); // exact C5 string
  await expect(page.getByRole("button", { name: /Ask your server first/ })).toBeVisible();
  await axeGate(page, "S7 results");

  await page.getByRole("button", { name: "Pad Thai" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Pad Thai" })).toBeVisible();
  await expect(page.getByTestId("disclaimer").first()).toHaveText(disclaimer);
  await axeGate(page, "S8 dish detail");
  await page.getByRole("button", { name: "Back" }).click();

  await page.getByRole("button", { name: /Show server card/ }).first().click();
  const card = page.getByRole("dialog");
  await expect(card).toBeVisible();
  await expect(card.getByText("peanuts", { exact: false }).first()).toBeVisible();
  await expect(card.getByText("Please also tell me if food is cooked in shared fryers, pans or on shared surfaces.")).toBeVisible();
  await expect(card.getByTestId("disclaimer")).toHaveText(disclaimer);
  await axeGate(page, "S11 server card");
  await card.getByRole("button", { name: "Close" }).click();
  await expect(card).toBeHidden();
  expect(await page.locator("body").innerText()).not.toMatch(/\bsafe\b/i);
});
