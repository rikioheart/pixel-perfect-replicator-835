import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CHARTER_FAMILY } from "@/lib/charter-text";

/** Pages de « Ressources » dont le Bureau peut réécrire le titre et le sous-titre (stockés dans config_options). */
export const EDITABLE_HEADING_PATHS = ["/avancees", "/documents", "/forms", "/inventory", "/help"] as const;
export const HEADING_TITLE_LIMIT = 80;
export const HEADING_SUBTITLE_LIMIT = 200;

export type PageHeading = { title: string; subtitle: string };

export function isEditableHeadingPath(path: string): boolean {
  return (EDITABLE_HEADING_PATHS as readonly string[]).includes(path);
}

export const headingCode = (path: string) => `heading:${path}`;

/** Titre et sous-titre affichés : la version du Bureau si elle existe, sinon ceux de la page ; un titre n'est jamais vide. */
export function resolveHeading(saved: unknown, fallback: { title: string; subtitle?: string | undefined }): PageHeading {
  const s = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  const title = typeof s["title"] === "string" ? s["title"].trim().slice(0, HEADING_TITLE_LIMIT) : "";
  const hasSubtitle = typeof s["subtitle"] === "string";
  return {
    title: title || fallback.title,
    subtitle: hasSubtitle ? (s["subtitle"] as string).trim().slice(0, HEADING_SUBTITLE_LIMIT) : fallback.subtitle ?? "",
  };
}

export function usePageHeadings(enabled: boolean) {
  return useQuery({
    queryKey: ["page-headings"],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("config_options").select("code,metadata").eq("family", CHARTER_FAMILY).like("code", "heading:%");
      if (error) throw error;
      return new Map((data ?? []).map((r) => [r.code, r.metadata as unknown] as const));
    },
  });
}

/** Enregistrement réservé au Bureau (règle de la base sur config_options). */
export async function savePageHeading(path: string, value: PageHeading): Promise<void> {
  if (!isEditableHeadingPath(path)) throw new Error("Ce titre ne peut pas être modifié.");
  if (value.title.trim().length < 2) throw new Error("Donnez un titre à la page.");
  const metadata = { title: value.title.trim().slice(0, HEADING_TITLE_LIMIT), subtitle: value.subtitle.trim().slice(0, HEADING_SUBTITLE_LIMIT) };
  const { data, error } = await supabase
    .from("config_options")
    .upsert({ family: CHARTER_FAMILY, code: headingCode(path), label: `Titre de la page ${path}`, is_active: true, is_system: true, metadata }, { onConflict: "family,code" })
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Ce titre n'a pas pu être enregistré.");
}
