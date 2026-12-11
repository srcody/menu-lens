import { describe, expect, it } from "vitest";
import { matchDishes, nameRatio } from "../harness/match.js";

describe("bilingual names (rule C9, ' / ' joined)", () => {
  it("matches a Spanish gold name to a C9 bilingual prediction", () => {
    expect(nameRatio("Croquetas de Jamón", "Croquetas de Jamón / Ham Croquettes")).toBe(1);
    const r = matchDishes([{ id: "g", name_original: "Croquetas de Jamón" }], [{ id: "p", name_original: "Croquetas de Jamón / Ham Croquettes" }]);
    expect(r.pairs.get("g")).toBe("p");
  });
  it("still one-to-one: two different dishes sharing an English line match by best ratio", () => {
    const r = matchDishes(
      [{ id: "g1", name_original: "Ropa Vieja" }, { id: "g2", name_original: "Picadillo" }],
      [{ id: "p1", name_original: "Picadillo / Picadillo" }, { id: "p2", name_original: "Ropa Vieja / Ropa Vieja" }],
    );
    expect(r.pairs.get("g1")).toBe("p2");
    expect(r.pairs.get("g2")).toBe("p1");
  });
  it("unrelated names still do not match", () => expect(nameRatio("Flan de Vainilla", "Tres Leches / Tres Leches Cake")).toBeLessThan(0.85));
});
