/**
 * Objectifs SMART du Bureau, rangés par fonction.
 * L'interface ne fait que guider, la base décide : tout le Bureau lit ; seule la fonction concernée écrit
 * (président et fondateurs sur tout) ; « atteint » demande la confirmation d'un autre membre du Bureau.
 */

export const OBJECTIVE_FUNCTIONS = [
  ["PRESIDENCE", "Fondateurs & Président"],
  ["TRESORERIE", "Trésorier"],
  ["SECRETARIAT", "Secrétaire"],
  ["REPRESENTANTS", "Représentants des pros et des particuliers"],
] as const;
export type ObjectiveFunction = (typeof OBJECTIVE_FUNCTIONS)[number][0];

export const OBJECTIVE_FUNCTION_LABEL: Record<string, string> = Object.fromEntries(OBJECTIVE_FUNCTIONS);

export const OBJECTIVE_STATUSES = [
  ["TODO", "À lancer"],
  ["IN_PROGRESS", "En cours"],
  ["TO_CONFIRM", "À confirmer"],
  ["DONE", "Atteint"],
  ["PAUSED", "En pause"],
] as const;
export const OBJECTIVE_STATUS_LABEL: Record<string, string> = Object.fromEntries(OBJECTIVE_STATUSES);

/** Les cinq critères SMART, dans l'ordre, avec la question qui aide à les remplir. */
export const SMART_CRITERIA = [
  { key: "specific", letter: "S", label: "Spécifique", question: "Quel résultat précis voulons-nous obtenir ?" },
  { key: "measurable", letter: "M", label: "Mesurable", question: "Quel chiffre ou quel signe montrera que c'est atteint ?" },
  { key: "achievable", letter: "A", label: "Atteignable", question: "Est-ce à notre portée ? Par quelles étapes y arriver ?" },
  { key: "relevant", letter: "R", label: "Réaliste", question: "Avec quels moyens, quel temps et quelles personnes ?" },
  { key: "due_date", letter: "T", label: "Temporel", question: "Pour quelle date l'objectif doit-il être atteint ?" },
] as const;

export type SmartFields = {
  specific: string | null;
  measurable: string | null;
  achievable: string | null;
  relevant: string | null;
  due_date: string | null;
};

/** Critères SMART encore vides : un objectif est « SMART » quand il n'en manque aucun. */
export function smartMissing(o: SmartFields): string[] {
  return SMART_CRITERIA.filter((c) => !(o[c.key] ?? "").trim()).map((c) => c.label);
}

/** Fonction du Bureau correspondant à une fonction associative, pour proposer la bonne rubrique à la création. */
export function objectiveFunctionFor(functionTypes: string[]): ObjectiveFunction {
  if (functionTypes.includes("PRESIDENT") || functionTypes.includes("FOUNDER")) return "PRESIDENCE";
  if (functionTypes.includes("TREASURER")) return "TRESORERIE";
  if (functionTypes.includes("SECRETARY")) return "SECRETARIAT";
  if (functionTypes.some((f) => f.startsWith("REPRESENTANT"))) return "REPRESENTANTS";
  return "PRESIDENCE";
}

/** Échéance dépassée : seulement tant que l'objectif n'est ni réalisé (à confirmer ou atteint) ni en pause. */
export function isObjectiveLate(o: { due_date: string | null; status: string }, today: string): boolean {
  return Boolean(o.due_date) && o.due_date! < today && !["DONE", "TO_CONFIRM", "PAUSED"].includes(o.status);
}

/** Agir sur un objectif (créer, modifier, supprimer, relier) : réservé aux fonctions que la base renvoie pour le membre. */
export function canManageObjective(manageable: readonly string[], bureauFunction: string): boolean {
  return manageable.includes(bureauFunction);
}

/** Confirmer un objectif déclaré réalisé : tout membre du Bureau, sauf la personne qui l'a déclaré. */
export function canConfirmObjective(o: { status: string; declared_by: string | null }, userId: string | null | undefined): boolean {
  return Boolean(userId) && o.status === "TO_CONFIRM" && o.declared_by !== userId;
}

/**
 * États proposés dans le formulaire : « Atteint » ne se choisit jamais directement,
 * il n'apparaît que pour un objectif déjà confirmé.
 */
export function selectableObjectiveStatuses(current: string): ReadonlyArray<readonly [string, string]> {
  return OBJECTIVE_STATUSES.filter(([code]) => code !== "DONE" || current === "DONE")
    .map(([code, label]) => [code, code === "TO_CONFIRM" ? "Réalisé — à faire confirmer" : label] as const);
}

/** Avancement enregistré : un objectif réalisé (à confirmer ou atteint) vaut 100 %, sinon la valeur saisie, bornée entre 0 et 100. */
export function objectiveProgress(status: string, percent: number): number {
  if (status === "DONE" || status === "TO_CONFIRM") return 100;
  if (!Number.isFinite(percent)) return 0;
  return Math.min(100, Math.max(0, Math.round(percent)));
}

export const OBJECTIVE_LINK_TYPES = [
  ["project", "Projet"],
  ["task", "Tâche"],
  ["activity", "Activité"],
  ["event", "Événement"],
  ["formation", "Formation"],
] as const;
export type ObjectiveLinkType = (typeof OBJECTIVE_LINK_TYPES)[number][0];
export const OBJECTIVE_LINK_LABEL: Record<string, string> = Object.fromEntries(OBJECTIVE_LINK_TYPES);

export type ObjectiveLink = { entity_type: string; entity_id: string };
const linkKey = (l: ObjectiveLink) => `${l.entity_type}:${l.entity_id}`;

/** Liens à ajouter et à retirer pour passer de l'état enregistré à l'état voulu, sans doublon. */
export function diffObjectiveLinks<T extends ObjectiveLink>(saved: T[], wanted: ObjectiveLink[]) {
  const wantedKeys = new Set(wanted.map(linkKey));
  const savedKeys = new Set(saved.map(linkKey));
  const seen = new Set<string>();
  const toAdd = wanted.filter((l) => {
    const k = linkKey(l);
    if (savedKeys.has(k) || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return { toAdd, toRemove: saved.filter((l) => !wantedKeys.has(linkKey(l))) };
}
