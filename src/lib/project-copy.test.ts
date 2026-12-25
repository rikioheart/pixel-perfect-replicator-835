import { describe, expect, it } from "vitest";
import { copyTitle, projectTitleError, templateNameError, templateSummary } from "./project-copy";

describe("duplication de projet et modèles", () => {
  it("propose « Copie de … » sans dépasser 160 caractères", () => {
    expect(copyTitle("  Balade d'automne ")).toBe("Copie de Balade d'automne");
    expect(copyTitle("x".repeat(200)).length).toBe(160);
  });
  it("refuse un titre de projet de moins de 3 ou de plus de 160 caractères", () => {
    expect(projectTitleError("ab")).not.toBeNull();
    expect(projectTitleError("x".repeat(161))).not.toBeNull();
    expect(projectTitleError("Fête des chiens")).toBeNull();
  });
  it("refuse un nom de modèle de moins de 3 ou de plus de 120 caractères", () => {
    expect(templateNameError(" a ")).not.toBeNull();
    expect(templateNameError("x".repeat(121))).not.toBeNull();
    expect(templateNameError("Sortie type")).toBeNull();
  });
  it("résume le contenu d'un modèle", () => {
    expect(templateSummary({ milestones: [1], tasks: [1, 2] })).toBe("1 étape · 2 tâches");
    expect(templateSummary(null)).toBe("0 étape · 0 tâche");
  });
});
