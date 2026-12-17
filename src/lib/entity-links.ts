/** Fiches qui peuvent être reliées entre elles et recevoir un référent. */
export type LinkKind = "activity" | "event" | "formation" | "proposal";

export const LINK_KIND_LABEL: Record<Exclude<LinkKind, "proposal">, string> = {
  activity: "Activité",
  event: "Événement",
  formation: "Formation",
};

/** Ce qu'une fiche peut porter : un référent partout ; un projet et des tâches sauf pour une idée ; un événement pour une activité. */
export function linkCapabilities(kind: LinkKind) {
  return {
    referent: true,
    project: kind !== "proposal",
    event: kind === "activity",
    tasks: kind !== "proposal",
  };
}

/** Colonne de la table des tâches qui porte le lien vers ce type de fiche. */
export function taskLinkColumn(kind: Exclude<LinkKind, "proposal">): "activity_id" | "event_id" | "formation_id" {
  return kind === "activity" ? "activity_id" : kind === "event" ? "event_id" : "formation_id";
}

type Contact = { id: string; display_name: string | null; first_name: string | null; last_name: string | null; organization: string | null };

/** Nom affiché d'un contact : nom d'usage, sinon prénom et nom, sinon sa structure. */
export function contactName(c: Pick<Contact, "display_name" | "first_name" | "last_name" | "organization">): string {
  return c.display_name?.trim() || [c.first_name, c.last_name].filter(Boolean).join(" ").trim() || c.organization?.trim() || "Contact";
}

/** Contacts proposables sur un projet : sans compte sur la plateforme et pas déjà identifiés. */
export function availableContacts<T extends Contact>(people: T[], accountPersonIds: Iterable<string | null>, linkedPersonIds: Iterable<string>): T[] {
  const taken = new Set<string>([...linkedPersonIds]);
  for (const id of accountPersonIds) if (id) taken.add(id);
  return people.filter((p) => !taken.has(p.id));
}

/** Une activité partage date, heure et lieu avec son événement quand elle est la seule à y être reliée (règle appliquée par la base). */
export function sharesSchedule(linkedActivityCount: number): boolean {
  return linkedActivityCount === 1;
}

/**
 * Événements à ne pas répéter dans le calendrier : ceux qui n'ont qu'une activité reliée, le même jour.
 * L'activité reste affichée et mène à l'événement depuis sa fiche.
 */
export function duplicateEventIds(
  activities: { event_id: string | null; day: string | null }[],
  events: { id: string; day: string | null }[],
): Set<string> {
  const linked = new Map<string, (string | null)[]>();
  for (const a of activities) if (a.event_id) linked.set(a.event_id, [...(linked.get(a.event_id) ?? []), a.day]);
  const out = new Set<string>();
  for (const e of events) {
    const days = linked.get(e.id);
    if (days?.length === 1 && e.day !== null && days[0] === e.day) out.add(e.id);
  }
  return out;
}

/** Date ISO → valeur d'un champ « date et heure » dans le fuseau de l'appareil. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Un événement ne peut pas finir avant d'avoir commencé. */
export function scheduleError(start: string, end: string): string | null {
  if (!start) return "Indiquez la date et l'heure.";
  if (end && new Date(end).getTime() < new Date(start).getTime()) return "La fin ne peut pas précéder le début.";
  return null;
}
