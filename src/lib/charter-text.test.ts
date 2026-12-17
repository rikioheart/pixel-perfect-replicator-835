import { describe, expect, it } from "vitest";
import { CHARTER_LIMIT, DEFAULT_CHARTER, mergeCharter } from "./charter-text";

describe("textes de « Notre façon de travailler »", () => {
  it("sans version du Bureau, les textes d'origine s'affichent", () => {
    expect(mergeCharter(null)).toEqual(DEFAULT_CHARTER);
  });
  it("un texte modifié par le Bureau remplace l'original, les autres restent", () => {
    const merged = mergeCharter({ intro: "Nouveau texte", principles: [{ title: "Ensemble" }] });
    expect(merged.intro).toBe("Nouveau texte");
    expect(merged.principles[0]?.title).toBe("Ensemble");
    expect(merged.principles[0]?.body).toBe(DEFAULT_CHARTER.principles[0]?.body);
    expect(merged.principles).toHaveLength(DEFAULT_CHARTER.principles.length);
  });
  it("un champ laissé vide revient au texte d'origine", () => {
    expect(mergeCharter({ tagline: "   " }).tagline).toBe(DEFAULT_CHARTER.tagline);
  });
  it("un texte trop long est coupé", () => {
    expect(mergeCharter({ intro: "a".repeat(CHARTER_LIMIT + 50) }).intro).toHaveLength(CHARTER_LIMIT);
  });
});
