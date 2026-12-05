import { describe, expect, it } from "vitest";
import { budgetState } from "./project-budget";

describe("budget de projet", () => {
  it("sans budget prévu : aucun dépassement, solde recettes − dépenses", () => {
    expect(budgetState(null, 120, 200)).toEqual({ percent: null, remaining: null, over: false, balance: 80 });
  });
  it("dépenses égales au budget : pas encore dépassé", () => {
    expect(budgetState(500, 500, 0)).toMatchObject({ over: false, remaining: 0, percent: 100 });
  });
  it("dépenses au-delà du budget : dépassement signalé", () => {
    expect(budgetState(500, 500.01, 0)).toMatchObject({ over: true, remaining: -0.01 });
  });
  it("les recettes ne compensent pas un dépassement de dépenses", () => {
    expect(budgetState(100, 150, 1000).over).toBe(true);
  });
});
