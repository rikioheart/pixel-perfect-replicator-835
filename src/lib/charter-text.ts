import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CHARTER_TAGLINE, PRINCIPLES, type Principle } from "@/lib/philosophy";

/** Textes de « Notre façon de travailler » : valeurs d'origine dans philosophy.ts, version du Bureau dans config_options. */
export type CharterText = {
  tagline: string;
  intro: string;
  article2: string;
  article9: string;
  commitment: string;
  principles: Principle[];
};

export const CHARTER_FAMILY = "PAGE_TEXT";
export const CHARTER_CODE = "charter";
export const CHARTER_LIMIT = 600;

export const DEFAULT_CHARTER: CharterText = {
  tagline: CHARTER_TAGLINE,
  intro:
    "Cette plateforme est un outil de coopération, pas une couche administrative supplémentaire. Chaque principe ci-dessous correspond à une fonction concrète : rien n'est obligatoire pour « faire joli », tout sert à avancer ensemble.",
  article2:
    "l'association promeut une « approche respectueuse, éthique et scientifiquement fondée du chien, prenant en compte ses besoins physiques, émotionnels et sociaux ».",
  article9: "constitue un motif grave de radiation « l'utilisation de pratiques portant atteinte au bien-être ou à la santé du chien ».",
  commitment: "Chaque membre, particulier comme professionnel, s'engage sur ces bases en rejoignant La Voix du Chien.",
  principles: PRINCIPLES,
};

const text = (value: unknown, fallback: string) => {
  const v = typeof value === "string" ? value.trim().slice(0, CHARTER_LIMIT) : "";
  return v || fallback;
};

/** Version enregistrée par le Bureau, complétée par les textes d'origine : un champ vide ou absent ne laisse jamais un trou. */
export function mergeCharter(saved: unknown): CharterText {
  const s = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  const list = Array.isArray(s["principles"]) ? (s["principles"] as unknown[]) : [];
  return {
    tagline: text(s["tagline"], DEFAULT_CHARTER.tagline),
    intro: text(s["intro"], DEFAULT_CHARTER.intro),
    article2: text(s["article2"], DEFAULT_CHARTER.article2),
    article9: text(s["article9"], DEFAULT_CHARTER.article9),
    commitment: text(s["commitment"], DEFAULT_CHARTER.commitment),
    principles: DEFAULT_CHARTER.principles.map((d, i) => {
      const p = (list[i] && typeof list[i] === "object" ? list[i] : {}) as Record<string, unknown>;
      return { title: text(p["title"], d.title), body: text(p["body"], d.body), concrete: text(p["concrete"], d.concrete) };
    }),
  };
}

export function useCharterText() {
  return useQuery({
    queryKey: ["charter-text"],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<CharterText> => {
      const { data, error } = await supabase.from("config_options").select("metadata").eq("family", CHARTER_FAMILY).eq("code", CHARTER_CODE).maybeSingle();
      if (error) throw error;
      return mergeCharter(data?.metadata);
    },
  });
}

/** Enregistrement réservé au Bureau (règle de la base sur config_options). */
export async function saveCharterText(value: CharterText): Promise<void> {
  const { data, error } = await supabase
    .from("config_options")
    .upsert({ family: CHARTER_FAMILY, code: CHARTER_CODE, label: "Notre façon de travailler", is_active: true, is_system: true, metadata: mergeCharter(value) }, { onConflict: "family,code" })
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Ces textes n'ont pas pu être enregistrés.");
}
