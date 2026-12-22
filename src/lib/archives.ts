/** Terminé = statut COMPLETED/CANCELLED, ou date de fin (sinon de début) passée. Rien n'est supprimé. */
export function isPast(
  item: { status?: string | null; date?: string | null; start_date?: string | null; end_date?: string | null },
  now: Date = new Date(),
): boolean {
  if (item.status === "COMPLETED" || item.status === "CANCELLED" || item.status === "ARCHIVED") return true;
  const ref = item.end_date ?? item.date ?? item.start_date;
  if (!ref) return false;
  const d = new Date(ref);
  // Un rendez-vous reste « en cours » toute la journée où il a lieu.
  const endOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
  return endOfDay < now;
}

export function splitArchive<T extends Parameters<typeof isPast>[0]>(items: T[], now: Date = new Date()) {
  const current: T[] = [];
  const past: T[] = [];
  for (const i of items) (isPast(i, now) ? past : current).push(i);
  return { current, past: past.reverse() };
}

/**
 * Avancement opérationnel : part des tâches validées parmi les tâches éligibles, poids égal.
 * Sous-tâches comprises (chacune compte pour une) ; annulées, refusées et archivées exclues.
 */
/** Tâches validées sur tâches comptées (annulées, refusées et archivées exclues) : même règle que operationalProgress. */
export function taskProgress(tasks: { id?: string; status: string }[]): { done: number; counted: number; percent: number | null } {
  // Une tâche reçue deux fois (deux rattachements, deux requêtes) ne compte qu'une fois.
  const seen = new Set<string>();
  const unique = tasks.filter((t) => { if (!t.id) return true; if (seen.has(t.id)) return false; seen.add(t.id); return true; });
  const counted = unique.filter((t) => !["CANCELLED", "REJECTED", "ARCHIVED"].includes(t.status));
  const done = counted.filter((t) => t.status === "COMPLETED" || t.status === "VALIDATED").length;
  return { done, counted: counted.length, percent: counted.length ? Math.round((done / counted.length) * 100) : null };
}

export function operationalProgress(tasks: { status: string }[]): number | null {
  const eligible = tasks.filter((t) => !["CANCELLED", "REJECTED", "ARCHIVED"].includes(t.status));
  if (eligible.length === 0) return null;
  const done = eligible.filter((t) => t.status === "COMPLETED" || t.status === "VALIDATED").length;
  return Math.round((done / eligible.length) * 100);
}
