import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Dog, Users, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { humanizeError } from "@/lib/user-messages";

/**
 * File « Inscriptions à valider » : Bureau (toutes) ou référent/organisateur (les siennes).
 * La base filtre par droits (registrations_to_validate) et revérifie chaque décision.
 */
export function RegistrationsQueue({ activityId, eventId, hideWhenEmpty = false }: { activityId?: string; eventId?: string; hideWhenEmpty?: boolean }) {
  const qc = useQueryClient();
  const [refusing, setRefusing] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const { data = [], isLoading } = useQuery({
    queryKey: ["registrations-to-validate"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("registrations_to_validate");
      if (error) throw error;
      return data ?? [];
    },
  });
  const rows = data.filter((r) => (activityId ? r.activity_id === activityId : eventId ? r.event_id === eventId : true));

  const decide = useMutation({
    mutationFn: async ({ id, status, message }: { id: string; status: "CONFIRMED" | "REJECTED"; message?: string }) => {
      const patch: { registration_status: string; notes?: string } = { registration_status: status };
      if (message?.trim()) patch.notes = message.trim().slice(0, 500);
      const { error } = await supabase.from("participations").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      toast.success(v.status === "CONFIRMED" ? "Inscription confirmée. La personne est prévenue." : "Inscription non retenue. La personne est prévenue.");
      setRefusing(null); setNote("");
      for (const k of ["registrations-to-validate", "participations", "event-participations", "spots"]) void qc.invalidateQueries({ queryKey: [k] });
    },
    onError: (e: Error) => toast.error(humanizeError(e)),
  });

  if (isLoading || (hideWhenEmpty && rows.length === 0)) return null;
  return (
    <section className="panel space-y-3 p-5" aria-labelledby="regq-title">
      <h2 id="regq-title" className="text-lg">Inscriptions à valider {rows.length ? `(${rows.length})` : ""}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune inscription n'attend de décision.</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {rows.map((r) => (
            <li key={r.id} className="space-y-2 py-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="min-w-0">
                  <p className="font-medium">{r.member_name}</p>
                  {!activityId && !eventId ? (
                    <p className="truncate text-muted-foreground">
                      {r.activity_id ? (
                        <Link to="/activities/$activityId" params={{ activityId: r.activity_id }} className="hover:underline">{r.target_title}</Link>
                      ) : r.event_id ? (
                        <Link to="/events/$eventId" params={{ eventId: r.event_id }} className="hover:underline">{r.target_title}</Link>
                      ) : r.target_title}
                      {r.target_date ? ` · ${new Date(r.target_date).toLocaleDateString("fr-FR", { dateStyle: "medium" })}` : ""}
                    </p>
                  ) : null}
                  <p className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Users className="size-3.5" aria-hidden />{r.people_count} pers.</span>
                    {r.dogs_count ? <span className="flex items-center gap-1"><Dog className="size-3.5" aria-hidden />{r.dogs_count} chien(s)</span> : null}
                    <span>demandée le {new Date(r.registered_at).toLocaleDateString("fr-FR")}</span>
                  </p>
                  {r.notes ? <p className="mt-1 text-xs italic text-muted-foreground">« {r.notes} »</p> : null}
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" className="gap-1" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, status: "CONFIRMED" })}>
                    <Check className="size-4" aria-hidden />Confirmer
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1" disabled={decide.isPending} onClick={() => { setRefusing(r.id); setNote(""); }}>
                    <X className="size-4" aria-hidden />Refuser
                  </Button>
                </div>
              </div>
              {refusing === r.id ? (
                <div className="space-y-2 rounded-md border border-border p-3">
                  <label htmlFor={`regq-note-${r.id}`} className="text-xs font-medium">Petit mot pour la personne (facultatif)</label>
                  <Textarea id={`regq-note-${r.id}`} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
                  <div className="flex gap-2">
                    <Button size="sm" variant="destructive" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, status: "REJECTED", message: note })}>Confirmer le refus</Button>
                    <Button size="sm" variant="ghost" onClick={() => setRefusing(null)}>Retour</Button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
