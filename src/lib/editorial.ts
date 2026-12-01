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