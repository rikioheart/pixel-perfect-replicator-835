import { describe, expect, it } from "vitest";
import { canEditComment, isGuideActive, isSheetActive } from "./content-lifecycle";

describe("cycle de vie des contenus", () => {
  it("l'auteur peut corriger son message visible ou signalé", () => {
    expect(canEditComment("a", { author_id: "a", moderation_status: "VISIBLE" })).toBe(true);
    expect(canEditComment("a", { author_id: "a", moderation_status: "REPORTED" })).toBe(true);
  });
  it("personne ne corrige le message d'autrui", () => {
    expect(canEditComment("b", { author_id: "a", moderation_status: "VISIBLE" })).toBe(false);
    expect(canEditComment(null, { author_id: "a", moderation_status: "VISIBLE" })).toBe(false);
  });
  it("un message masqué par le Bureau n'est plus modifiable", () => {
    expect(canEditComment("a", { author_id: "a", moderation_status: "HIDDEN" })).toBe(false);
  });
  it("un guide archivé ou refusé sort des listes actives", () => {
    expect(isGuideActive("PUBLISHED")).toBe(true);
    expect(isGuideActive("PENDING")).toBe(true);
    expect(isGuideActive("ARCHIVED")).toBe(false);
    expect(isGuideActive("REFUSED")).toBe(false);
  });
  it("une fiche de poste archivée sort des listes actives", () => {
    expect(isSheetActive({ archived_at: null })).toBe(true);
    expect(isSheetActive({ archived_at: "2026-12-03T10:00:00Z" })).toBe(false);
  });
});
