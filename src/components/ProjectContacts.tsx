import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Contact, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { availableContacts, contactName } from "@/lib/entity-links";
import { humanizeError, couldNot } from "@/lib/user-messages";

/**
 * Contacts sans compte identifiés sur un projet (ajout réservé au Bureau).
 * Les autres personnes du projet ne voient que le nom, la structure et le rôle.
 */
export function ProjectContacts({ projectId }: { projectId: string }) {
  const { isBureau } = useAuth();
  const qc = useQueryClient();
  const key = ["project-contacts", projectId];
  const [pick, setPick] = useState("");
  const [role, setRole] = useState("");
  const { data: linked = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("project_contacts_list", { _project_id: projectId });
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: pool } = useQuery({
    queryKey: ["contact-options"],
    enabled: Boolean(isBureau),
    queryFn: async () => {
      const [people, accounts] = await Promise.all([
        supabase.from("people").select("id,display_name,first_name,last_name,organization").order("last_name").limit(1000),
        supabase.from("profiles").select("person_id").not("person_id", "is", null).limit(1000),
      ]);
      if (people.error) throw people.error;
      if (accounts.error) throw accounts.error;
      return { people: people.data ?? [], accounts: (accounts.data ?? []).map((a) => a.person_id) };
    },
  });
  const free = useMemo(
    () => availableContacts(pool?.people ?? [], pool?.accounts ?? [], linked.map((l) => l.person_id)),
    [pool, linked],
  );
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("project_contacts").insert({ project_id: projectId, person_id: pick, role_label: role.trim() || null });
      if (error) throw error;
    },
    onSuccess: () => { setPick(""); setRole(""); void qc.invalidateQueries({ queryKey: key }); toast.success("Contact ajouté au projet."); },
    onError: (e) => toast.error(humanizeError(e, couldNot("ajouter ce contact"))),
  });
  const remove = useMutation({
    mutationFn: async (linkId: string) => {
      const { error } = await supabase.from("project_contacts").delete().eq("id", linkId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(humanizeError(e, couldNot("retirer ce contact"))),
  });
  if (!linked.length && !isBureau) return null;
  return (
    <div className="space-y-2 text-sm">
      <p className="flex items-center gap-2 font-medium"><Contact className="size-4 text-muted-foreground" aria-hidden /> Contacts du projet</p>
      {linked.length ? (
        <ul className="flex flex-wrap gap-2">
          {linked.map((l) => (
            <li key={l.link_id} className="inline-flex max-w-full items-center gap-1 rounded-full border border-border px-3 py-1 text-xs">
              <span className="min-w-0 break-words">{l.name}{l.organization && l.organization !== l.name ? ` · ${l.organization}` : ""}{l.role_label ? ` — ${l.role_label}` : ""}</span>
              {isBureau ? (
                <button type="button" aria-label={`Retirer ${l.name}`} onClick={() => remove.mutate(l.link_id)} className="ml-1 shrink-0 rounded hover:bg-accent">
                  <X className="size-3" aria-hidden />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : <p className="text-xs text-muted-foreground">Aucun contact identifié. Les adhérents se choisissent dans « Modifier » (équipe du projet).</p>}
      {isBureau ? (
        free.length ? (
          <div className="grid gap-2 sm:flex sm:flex-wrap">
            <select aria-label="Choisir un contact" value={pick} onChange={(e) => setPick(e.target.value)}
              className="min-h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs sm:w-auto sm:max-w-xs">
              <option value="">Choisir un contact…</option>
              {free.map((p) => <option key={p.id} value={p.id}>{contactName(p)}{p.organization && p.organization !== contactName(p) ? ` · ${p.organization}` : ""}</option>)}
            </select>
            <Input aria-label="Rôle dans le projet (facultatif)" placeholder="Rôle dans le projet (facultatif)" maxLength={80} value={role} onChange={(e) => setRole(e.target.value)} className="h-9 text-xs sm:w-56" />
            <Button size="sm" variant="outline" disabled={!pick || add.isPending} onClick={() => add.mutate()}>Ajouter au projet</Button>
          </div>
        ) : <p className="text-xs text-muted-foreground">Aucun contact disponible : créez-le d'abord avec « Créer » → contact.</p>
      ) : null}
    </div>
  );
}
