import { describe, expect, it } from "vitest";
import { diffObjectiveLinks, isObjectiveLate, objectiveFunctionFor, objectiveProgress, smartMissing } from "./bureau-objectives";

const full = { specific: "a", measurable: "b", achievable: "c", relevant: "d", due_date: "2027-06-01" };

describe("objectif SMART : cinq critères", () => {
  it("est complet quand les cinq critères sont remplis", () => {
    expect(smartMissing(full)).toEqual([]);
  });
  it("signale chaque critère vide, espaces compris", () => {
    expect(smartMissing({ ...full, measurable: "  ", due_date: null })).toEqual(["Mesurable", "Temporel"]);
  });
});

describe("rubrique proposée selon la fonction", () => {
  it("fondateur ou président → Fondateurs & Président", () => {
    expect(objectiveFunctionFor(["FOUNDER"])).toBe("PRESIDENCE");
    expect(objectiveFunctionFor(["PRESIDENT", "TREASURER"])).toBe("PRESIDENCE");
  });
  it("trésorier, secrétaire et représentants ont leur rubrique", () => {
    expect(objectiveFunctionFor(["TREASURER"])).toBe("TRESORERIE");
    expect(objectiveFunctionFor(["SECRETARY"])).toBe("SECRETARIAT");
    expect(objectiveFunctionFor(["REPRESENTANT_PRO"])).toBe("REPRESENTANTS");
    expect(objectiveFunctionFor(["REPRESENTANT_PARTICULIER"])).toBe("REPRESENTANTS");
  });
});

describe("échéance et avancement", () => {
  it("un objectif en cours dont la date est passée est en retard", () => {
    expect(isObjectiveLate({ due_date: "2026-12-01", status: "IN_PROGRESS" }, "2026-12-20")).toBe(true);
  });
  it("atteint, en pause ou sans date : jamais en retard", () => {
    expect(isObjectiveLate({ due_date: "2026-12-01", status: "DONE" }, "2026-12-20")).toBe(false);
    expect(isObjectiveLate({ due_date: "2026-12-01", status: "PAUSED" }, "2026-12-20")).toBe(false);
    expect(isObjectiveLate({ due_date: null, status: "TODO" }, "2026-12-20")).toBe(false);
  });
  it("un objectif atteint vaut 100 %, sinon la valeur est bornée", () => {
    expect(objectiveProgress("DONE", 20)).toBe(100);
    expect(objectiveProgress("IN_PROGRESS", 140)).toBe(100);
    expect(objectiveProgress("TODO", -5)).toBe(0);
  });
});

describe("liens d'un objectif", () => {
  it("n'ajoute que les nouveaux liens, sans doublon, et retire ceux qui ne sont plus voulus", () => {
    const saved = [{ id: "1", entity_type: "task", entity_id: "t1" }, { id: "2", entity_type: "project", entity_id: "p1" }];
    const out = diffObjectiveLinks(saved, [
      { entity_type: "task", entity_id: "t1" },
      { entity_type: "activity", entity_id: "a1" },
      { entity_type: "activity", entity_id: "a1" },
    ]);
    expect(out.toAdd).toEqual([{ entity_type: "activity", entity_id: "a1" }]);
    expect(out.toRemove.map((l) => l.id)).toEqual(["2"]);
  });
});
