import { describe, expect, it } from "vitest";
import { isEditableHeadingPath, resolveHeading } from "./page-headings";

describe("titres des pages de Ressources", () => {
  it("seules les pages de Ressources ont un titre modifiable", () => {
    expect(isEditableHeadingPath("/forms")).toBe(true);
    expect(isEditableHeadingPath("/avancees")).toBe(true);
    expect(isEditableHeadingPath("/admin")).toBe(false);
    expect(isEditableHeadingPath("/finance")).toBe(false);
  });
  it("sans version du Bureau, le titre de la page s'affiche", () => {
    expect(resolveHeading(undefined, { title: "Formulaires", subtitle: "Sous-titre" })).toEqual({ title: "Formulaires", subtitle: "Sous-titre" });
  });
  it("la version du Bureau remplace le titre ; un sous-titre vidé reste vide", () => {
    expect(resolveHeading({ title: "Nos formulaires", subtitle: "" }, { title: "Formulaires", subtitle: "Sous-titre" })).toEqual({ title: "Nos formulaires", subtitle: "" });
  });
  it("un titre vide revient au titre de la page", () => {
    expect(resolveHeading({ title: "  " }, { title: "Formulaires" }).title).toBe("Formulaires");
  });
});
