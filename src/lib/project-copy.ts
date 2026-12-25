/** Duplication de projet et modèles : mêmes limites que la base (titre 3 à 160, nom de modèle 3 à 120). */
export const PROJECT_TITLE_MAX = 160;
export const TEMPLATE_NAME_MAX = 120;
export const TEMPLATE_DESCRIPTION_MAX = 500;

/** Titre proposé pour une copie, sans dépasser la longueur autorisée. */
export function copyTitle(title: string): string {
  return `Copie de ${title.trim()}`.slice(0, PROJECT_TITLE_MAX).trim();
}

export function projectTitleError(title: string): string | null {
  const n = title.trim().length;
  return n < 3 || n > PROJECT_TITLE_MAX ? `Le titre du projet doit faire entre 3 et ${PROJECT_TITLE_MAX} caractères.` : null;
}

export function templateNameError(name: string): string | null {
  const n = name.trim().length;
  return n < 3 || n > TEMPLATE_NAME_MAX ? `Le nom du modèle doit faire entre 3 et ${TEMPLATE_NAME_MAX} caractères.` : null;
}

type TemplatePayload = { milestones?: unknown; tasks?: unknown } | null | undefined;

/** « 3 étapes · 8 tâches » : ce qu'un modèle apporte, lu dans son contenu enregistré. */
export function templateSummary(payload: unknown): string {
  const p = (payload && typeof payload === "object" ? payload : null) as TemplatePayload;
  const count = (v: unknown) => (Array.isArray(v) ? v.length : 0);
  const m = count(p?.milestones);
  const t = count(p?.tasks);
  return `${m} étape${m > 1 ? "s" : ""} · ${t} tâche${t > 1 ? "s" : ""}`;
}
