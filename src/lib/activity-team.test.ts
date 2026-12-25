import { describe, expect, it } from "vitest";
import { ACTIVITY_TEAM_ROLES, activityTeamCandidates, activityTeamRoleLabel, sortActivityTeam } from "./activity-team";

describe("équipe d'une activité", () => {
  it("chaque rôle défini a un libellé lisible", () => {
    expect(ACTIVITY_TEAM_ROLES.map(activityTeamRoleLabel)).toEqual(["Encadrement", "Co-animation", "Accueil", "Logistique", "Photos", "Soutien"]);
  });
  it("une personne déjà dans l'équipe n'est plus proposée", () => {
    expect(activityTeamCandidates([{ id: "a" }, { id: "b" }, { id: "c" }], ["b"])).toEqual([{ id: "a" }, { id: "c" }]);
  });
  it("affiche l'équipe par rôle puis par nom", () => {
    const names: Record<string, string> = { a: "Zoé", b: "Anne", c: "Paul" };
    const rows = [{ role: "SOUTIEN", user_id: "c" }, { role: "ENCADREMENT", user_id: "a" }, { role: "ENCADREMENT", user_id: "b" }];
    expect(sortActivityTeam(rows, (id) => names[id] ?? "").map((r) => r.user_id)).toEqual(["b", "a", "c"]);
  });
});
