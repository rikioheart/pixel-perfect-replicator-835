export function safeEditorialUrl(value: string): string {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

export function canEditArticle(post: { author_id: string | null; status: string }, userId: string | undefined, bureau: boolean): boolean {
  return Boolean(userId) && (bureau || (post.author_id === userId && post.status === "DRAFT"));
}
type ArticleStatus = "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED";

/** Mirrors guard_blog_publication: authors only submit or withdraw; the Bureau decides. */
export function canChangeArticleStatus(post: { author_id: string | null; status: string }, next: ArticleStatus, userId: string | undefined, bureau: boolean): boolean {
  if (!userId || post.status === next) return false;
  if (bureau) return true;
  if (post.author_id !== userId) return false;
  return (post.status === "DRAFT" && next === "IN_REVIEW") || (post.status === "IN_REVIEW" && next === "DRAFT");
}
