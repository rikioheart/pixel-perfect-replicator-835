import { describe, expect, it } from "vitest";
import { splitTaskTeam, taskTeamChanges, taskTeamLine } from "./task-team";

describe("équipe d'une tâche", () => {
  it("le responsable principal n'est jamais compté parmi les autres personnes", () => {
    expect(splitTaskTeam("a", ["a", "b", "b", "c"])).toEqual({ primary: "a", others: ["b", "c"] });
  });
  it("une tâche peut avoir d'autres personnes sans responsable principal", () => {
    expect(splitTaskTeam(null, ["b"])).toEqual({ primary: null, others: ["b"] });
  });
  it("n'ajoute et ne retire que ce qui change", () => {
    expect(taskTeamChanges(["b", "c"], "a", ["c", "d"])).toEqual({ add: ["d"], remove: ["b"] });
  });
  it("retire l'ancienne ligne d'une personne devenue responsable principal", () => {
    expect(taskTeamChanges(["a", "b"], "a", ["a", "b"])).toEqual({ add: [], remove: ["a"] });
  });
  it("présente le responsable avant les autres", () => {
    const name = (id: string) => id.toUpperCase();
    expect(taskTeamLine("a", ["b", "a"], name)).toBe("Responsable : A · avec B");
    expect(taskTeamLine("a", [], name)).toBe("Responsable : A");
    expect(taskTeamLine(null, [], name)).toBe("");
  });
});
