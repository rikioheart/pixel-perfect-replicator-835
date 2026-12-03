/**
 * Cycle de vie commun des contenus (messages, guides, fiches de poste) :
 * créer, modifier, archiver (réversible), supprimer (définitif, confirmé).
 * Miroir client des règles imposées par la base.
 */

export type CommentModeration = "VISIBLE" | "REPORTED" | "HIDDEN";

/** Seul l'auteur corrige son message, jamais un message masqué par le Bureau. */
export function canEditComment(
  userId: string | null | undefined,
  comment: { author_id: string; moderation_status: CommentModeration },
): boolean {
  return Boolean(userId) && comment.author_id === userId && comment.moderation_status !== "HIDDEN";
}

/** Un guide archivé ou refusé disparaît des listes actives, mais reste restaurable. */
export function isGuideActive(status: string): boolean {
  return status === "PUBLISHED" || status === "PENDING";
}

/** Une fiche de poste archivée disparaît des listes actives. */
export function isSheetActive(sheet: { archived_at: string | null }): boolean {
  return sheet.archived_at === null;
}
