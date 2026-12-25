/** Équipe d'une activité : chaque personne y tient un rôle défini (liste fixée par la base). */
export const ACTIVITY_TEAM_ROLES = ["ENCADREMENT", "CO_ANIMATION", "ACCUEIL", "LOGISTIQUE", "PHOTOS", "SOUTIEN"] as const;
export type ActivityTeamRole = (typeof ACTIVITY_TEAM_ROLES)[number];

export const ACTIVITY_TEAM_ROLE_LABEL: Record<ActivityTeamRole, string> = {
  ENCADREMENT: "Encadrement",
  CO_ANIMATION: "Co-animation",
  ACCUEIL: "Accueil",
  LOGISTIQUE: "Logistique",
  PHOTOS: "Photos",
  SOUTIEN: "Soutien",
};

export function activityTeamRoleLabel(role: string): string {
  return ACTIVITY_TEAM_ROLE_LABEL[role as ActivityTeamRole] ?? role;
}

/** Ordre d'affichage : par rôle (ordre de la liste), puis par nom. Jamais un classement des personnes. */
export function sortActivityTeam<T extends { role: string; user_id: string }>(rows: T[], nameOf: (id: string) => string): T[] {
  const rank = (role: string) => {
    const i = ACTIVITY_TEAM_ROLES.indexOf(role as ActivityTeamRole);
    return i < 0 ? ACTIVITY_TEAM_ROLES.length : i;
  };
  return [...rows].sort((a, b) => rank(a.role) - rank(b.role) || nameOf(a.user_id).localeCompare(nameOf(b.user_id), "fr"));
}

/** Personnes encore proposables : une personne ne figure qu'une fois dans l'équipe. */
export function activityTeamCandidates<T extends { id: string }>(members: T[], teamUserIds: Iterable<string>): T[] {
  const taken = new Set(teamUserIds);
  return members.filter((m) => !taken.has(m.id));
}
