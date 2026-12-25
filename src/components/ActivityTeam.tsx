import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMemberOptions } from "@/components/MemberPicker";
import {
  ACTIVITY_TEAM_ROLES,
  ACTIVITY_TEAM_ROLE_LABEL,
  activityTeamCandidates,
  activityTeamRoleLabel,
  sortActivityTeam,
  type ActivityTeamRole,
} from "@/lib/activity-team";
import { humanizeError, couldNot } from "@/lib/user-messages";

const selectClass = "min-h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs sm:w-auto sm:max-w-xs";

/**
 * Équipe d'une activité : chaque personne avec son rôle.
 * Visible par qui peut voir l'activité ; seul le Bureau compose l'équipe (règle de la base).
 */
export function ActivityTeam({ activityId }: { activityId: string }) {
  const { isBureau } = useAuth();
  const qc = useQueryClient();
  const key = ["activity-team", activityId];
  const [pick, setPick] = useState("");
  const [role, setRole] = useState<ActivityTeamRole>("ENCADREMENT");
  const [note, setNote] = useState("");

  const { data: team = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("activity_team").select("id,user_id,role,note").eq("activity_id", activityId);
      if (error) throw error;
      const rows = data ?? [];
      if (!rows.length) return [];
      const { data: profiles, error: pErr } = await supabase
        .from("profiles")
        .select("id, display_name, first_name, last_name")
        .in("id", rows.map((r) => r.user_id));
      if (pErr) throw pErr;
      const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name || [p.first_name, p.last_name].filter(Boolean).join(" ") || "Membre"]));
      return rows.map((r) => ({ ...r, name: names.get(r.user_id) ?? "Membre" }));
    },
  });
  const { data: members = [] } = useMemberOptions();
  const sorted = useMemo(() => {
    const nameOf = (id: string) => team.find((t) => t.user_id === id)?.name ?? "";
    return sortActivityTeam(team, nameOf);
  }, [team]);
  const free = useMemo(() => activityTeamCandidates(members, team.map((t) => t.user_id)), [members, team]);
  const refresh = () => qc.invalidateQueries({ queryKey: key });

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("activity_team").insert({ activity_id: activityId, user_id: pick, role, note: note.trim() || null });
      if (error) throw error;
    },
    onSuccess: () => { setPick(""); setNote(""); void refresh(); toast.success("Personne ajoutée à l'équipe."); },
    onError: (e) => toast.error(humanizeError(e, couldNot("ajouter cette personne à l'équipe"))),
  });
  const changeRole = useMutation({
    mutationFn: async ({ id, next }: { id: string; next: string }) => {
      const { data, error } = await supabase.from("activity_team").update({ role: next }).eq("id", id).select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Ce changement n'a pas pu être enregistré.");
    },
    onSuccess: () => { void refresh(); toast.success("Rôle mis à jour."); },
    onError: (e) => toast.error(humanizeError(e, couldNot("changer ce rôle"))),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("activity_team").delete().eq("id", id).select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Ce retrait n'a pas pu être enregistré.");
    },
    onSuccess: () => { void refresh(); toast.success("Personne retirée de l'équipe."); },
    onError: (e) => toast.error(humanizeError(e, couldNot("retirer cette personne"))),
  });

  if (!sorted.length && !isBureau) return null;
  return (
    <section aria-labelledby="activity-team-title" className="panel mt-4 space-y-3 p-5 text-sm">
      <h2 id="activity-team-title" className="flex items-center gap-2 text-base font-medium">
        <UsersRound className="size-4 text-muted-foreground" aria-hidden /> Équipe de l'activité
      </h2>
      {sorted.length ? (
        <ul className="divide-y divide-border rounded-md border border-border">
          {sorted.map((m) => (
            <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 p-3">
              <div className="min-w-0">
                <p className="break-words font-medium">{m.name}</p>
                {m.note ? <p className="break-words text-xs text-muted-foreground">{m.note}</p> : null}
              </div>
              {isBureau ? (
                <div className="flex shrink-0 items-center gap-1">
                  <select
                    aria-label={`Rôle de ${m.name}`}
                    value={m.role}
                    disabled={changeRole.isPending}
                    onChange={(e) => changeRole.mutate({ id: m.id, next: e.target.value })}
                    className="min-h-9 max-w-[9.5rem] rounded-md border border-input bg-background px-2 text-xs"
                  >
                    {ACTIVITY_TEAM_ROLES.map((r) => <option key={r} value={r}>{ACTIVITY_TEAM_ROLE_LABEL[r]}</option>)}
                  </select>
                  <Button type="button" variant="ghost" size="icon" className="min-h-9 min-w-9" aria-label={`Retirer ${m.name} de l'équipe`} disabled={remove.isPending} onClick={() => remove.mutate(m.id)}>
                    <X className="size-4" aria-hidden />
                  </Button>
                </div>
              ) : (
                <span className="shrink-0 rounded-full border border-border px-3 py-1 text-xs">{activityTeamRoleLabel(m.role)}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">Personne n'a encore de rôle dans cette activité.</p>
      )}
      {isBureau ? (
        free.length ? (
          <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-center">
            <select aria-label="Choisir une personne" value={pick} onChange={(e) => setPick(e.target.value)} className={selectClass}>
              <option value="">Choisir une personne…</option>
              {free.map((p) => <option key={p.id} value={p.id}>{p.name}{p.company ? ` · ${p.company}` : ""}</option>)}
            </select>
            <select aria-label="Rôle dans l'activité" value={role} onChange={(e) => setRole(e.target.value as ActivityTeamRole)} className={selectClass}>
              {ACTIVITY_TEAM_ROLES.map((r) => <option key={r} value={r}>{ACTIVITY_TEAM_ROLE_LABEL[r]}</option>)}
            </select>
            <Input aria-label="Précision (facultatif)" placeholder="Précision (facultatif)" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="h-9 text-xs sm:w-56" />
            <Button size="sm" variant="outline" disabled={!pick || add.isPending} onClick={() => add.mutate()}>Ajouter à l'équipe</Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Toutes les personnes disponibles font déjà partie de l'équipe.</p>
        )
      ) : null}
      {isBureau ? <p className="text-xs text-muted-foreground">La personne ajoutée est prévenue et peut ouvrir la fiche de l'activité. Seul le Bureau compose l'équipe.</p> : null}
    </section>
  );
}
