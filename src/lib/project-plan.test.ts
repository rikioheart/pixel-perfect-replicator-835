import { describe, expect, it } from "vitest";
import { planProgress, progressBreakdown, progressLabel, taskCopy } from "./project-plan";
import { taskProgress } from "./archives";

const t = (id: string, status: string, milestone_id: string | null, theme_id: string | null = null) => ({ id, status, milestone_id, theme_id });

describe("progression du projet", () => {
  it("compte chaque tâche une seule fois, même si elle apparaît deux fois", () => {
    const r = progressBreakdown([t("1", "VALIDATED", "m1"), t("1", "VALIDATED", "m1"), t("2", "TODO", "m1")], ["m1"], []);
    expect(r.project).toEqual({ done: 1, counted: 2, percent: 50, blocked: 0 });
  });
  it("calcule par étape et regroupe les tâches sans étape", () => {
    const r = progressBreakdown([t("1", "COMPLETED", "m1"), t("2", "TODO", "m2"), t("3", "VALIDATED", null)], ["m1", "m2"], []);
    expect(r.byMilestone).toEqual([
      { id: "m1", done: 1, counted: 1, percent: 100, blocked: 0 },
      { id: "m2", done: 0, counted: 1, percent: 0, blocked: 0 },
      { id: null, done: 1, counted: 1, percent: 100, blocked: 0 },
    ]);
  });
  it("exclut les tâches annulées du calcul par catégorie", () => {
    const r = progressBreakdown([t("1", "CANCELLED", null, "c1"), t("2", "VALIDATED", null, "c1")], [], ["c1"]);
    expect(r.byTheme[0]).toEqual({ id: "c1", done: 1, counted: 1, percent: 100, blocked: 0 });
  });
  it("la somme des étapes égale le total du projet", () => {
    const r = progressBreakdown([t("1", "VALIDATED", "m1"), t("2", "TODO", null), t("3", "TODO", "m1")], ["m1"], []);
    expect(r.byMilestone.reduce((s, g) => s + g.counted, 0)).toBe(r.project.counted);
  });
});

describe("progression sans double comptage et tâches bloquées", () => {
  it("une tâche rattachée deux fois ne compte qu'une fois dans le projet, l'étape et la catégorie", () => {
    const twice = [t("1", "VALIDATED", "m1", "c1"), t("1", "VALIDATED", "m1", "c1"), t("2", "TODO", "m1", "c1")];
    const r = progressBreakdown(twice, ["m1"], ["c1"]);
    expect([r.project.counted, r.byMilestone[0]?.counted, r.byTheme[0]?.counted]).toEqual([2, 2, 2]);
    expect(r.project.percent).toBe(50);
  });
  it("le calcul général ignore aussi une tâche reçue deux fois", () => {
    expect(taskProgress([{ id: "1", status: "COMPLETED" }, { id: "1", status: "COMPLETED" }, { id: "2", status: "TODO" }])).toEqual({ done: 1, counted: 2, percent: 50 });
  });
  it("dénombre les tâches bloquées, une seule fois chacune", () => {
    expect(planProgress([{ id: "1", status: "BLOCKED" }, { id: "1", status: "BLOCKED" }, { id: "2", status: "BLOCKED" }, { id: "3", status: "TODO" }]).blocked).toBe(2);
  });
  it("une tâche bloquée reste comptée mais n'est pas terminée", () => {
    expect(planProgress([{ id: "1", status: "BLOCKED" }, { id: "2", status: "VALIDATED" }])).toEqual({ done: 1, counted: 2, percent: 50, blocked: 1 });
  });
  it("dénombre les tâches bloquées par étape", () => {
    const r = progressBreakdown([t("1", "BLOCKED", "m1"), t("2", "BLOCKED", "m2"), t("3", "TODO", "m2")], ["m1", "m2"], []);
    expect(r.byMilestone.map((g) => g.blocked)).toEqual([1, 1]);
    expect(r.project.blocked).toBe(2);
  });
  it("le libellé mentionne les tâches bloquées seulement s'il y en a", () => {
    expect(progressLabel({ done: 1, counted: 2, percent: 50, blocked: 1 })).toBe("50% · 1/2 · 1 bloquée");
    expect(progressLabel({ done: 1, counted: 4, percent: 25, blocked: 2 })).toBe("25% · 1/4 · 2 bloquées");
    expect(progressLabel({ done: 1, counted: 2, percent: 50, blocked: 0 })).toBe("50% · 1/2");
    expect(progressLabel({ done: 0, counted: 0, percent: null, blocked: 0 })).toBe("—");
  });
});

describe("duplication de tâche", () => {
  it("repart à faire et garde étape et catégorie", () => {
    const c = taskCopy({ title: "Affiches", description: null, priority: "HIGH", deadline: null, project_id: "p", milestone_id: "m", theme_id: "c" }, "u");
    expect(c).toMatchObject({ title: "Affiches (copie)", status: "TODO", milestone_id: "m", theme_id: "c", created_by: "u" });
  });
});
