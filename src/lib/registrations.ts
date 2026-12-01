/** Cycle de vie des inscriptions (Lot 3). La base reste l'autorité : ces fonctions reflètent ses règles pour l'affichage et les tests. */
export type RegistrationStatus = "PENDING" | "CONFIRMED" | "WAITLIST" | "REJECTED" | "CANCELLED" | "ATTENDED" | "VALIDATED";

export const REGISTRATION_STATUS_LABEL: Record<string, string> = {
  PENDING: "En attente de validation",
  CONFIRMED: "Inscription confirmée",
  WAITLIST: "Sur liste d'attente",
  REJECTED: "Non retenue",
  CANCELLED: "Annulée",
  ATTENDED: "Présence confirmée",
  VALIDATED: "Présence confirmée",
};

/** Statuts qui occupent une place. */
export const OCCUPYING: readonly string[] = ["PENDING", "CONFIRMED", "ATTENDED", "VALIDATED"];
/** Statuts encore « actifs » pour le membre (il peut annuler). */
export const isActiveRegistration = (s: string | null | undefined) => s === "PENDING" || s === "CONFIRMED" || s === "WAITLIST";

/** The Bureau guard preserves supplied decision metadata; other validators are stamped again by the DB. */
export function registrationDecision(status: "CONFIRMED" | "REJECTED", validatorId: string, now = new Date()) {
  return { registration_status: status, validated_by: validatorId, validated_at: now.toISOString() };
}

/** Statut obtenu à l'inscription, identique à register_participation. */
export function registrationOutcome(o: {
  requiresValidation: boolean;
  capacity: number | null;
  taken: number;
  people: number;
  waitlistEnabled: boolean;
}): RegistrationStatus | "FULL" {
  if (o.capacity == null || o.taken + o.people <= o.capacity) return o.requiresValidation ? "PENDING" : "CONFIRMED";
  return o.waitlistEnabled ? "WAITLIST" : "FULL";
}

/** Personnes promues depuis la liste d'attente, dans l'ordre d'arrivée strict (comme promote_waitlist). */
export function promoteFromWaitlist(
  waitlist: { id: string; people: number }[],
  capacity: number | null,
  taken: number,
): string[] {
  const out: string[] = [];
  let used = taken;
  for (const w of waitlist) {
    if (capacity != null && used + w.people > capacity) break;
    out.push(w.id);
    used += w.people;
  }
  return out;
}

export const CANCEL_REASON_MIN = 5;
export const CANCEL_REASON_MAX = 500;
export function cancelReasonProblem(reason: string): string | null {
  const r = reason.trim();
  if (r.length < CANCEL_REASON_MIN) return "Indiquez le motif de l'annulation : les inscrits le recevront.";
  if (r.length > CANCEL_REASON_MAX) return `Le motif ne doit pas dépasser ${CANCEL_REASON_MAX} caractères.`;
  return null;
}
