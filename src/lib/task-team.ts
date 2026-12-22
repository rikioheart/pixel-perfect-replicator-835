/**
 * Équipe d'une tâche : un responsable principal (tasks.assigned_user_id) et, en plus,
 * les autres personnes affectées (task_assignees). Personne n'apparaît deux fois.
 */
export function splitTaskTeam(primary: string | null | undefined, assigneeIds: string[]) {
  const lead = primary || null;
  return { primary: lead, others: [...new Set(assigneeIds)].filter((id) => id !== lead) };
}

/** Ce qu'il faut ajouter ou retirer de task_assignees pour obtenir l'équipe voulue. */
export function taskTeamChanges(current: string[], primary: string | null | undefined, others: string[]) {
  const wanted = splitTaskTeam(primary, others).others;
  return { add: wanted.filter((id) => !current.includes(id)), remove: current.filter((id) => !wanted.includes(id)) };
}

/** « Responsable : Anne · avec Paul, Lina » ; chaîne vide si personne n'est affecté. */
export function taskTeamLine(primary: string | null | undefined, assigneeIds: string[], nameOf: (id: string) => string): string {
  const team = splitTaskTeam(primary, assigneeIds);
  const others = team.others.map(nameOf).join(", ");
  if (team.primary) return `Responsable : ${nameOf(team.primary)}${others ? ` · avec ${others}` : ""}`;
  return others ? `Sans responsable principal · avec ${others}` : "";
}
