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
