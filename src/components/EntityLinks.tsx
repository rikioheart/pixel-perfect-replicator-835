import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { MemberPicker, useMemberOptions } from "@/components/MemberPicker";
import { ENTITY_ICON } from "@/lib/entity-icons";
import { linkCapabilities, sharesSchedule, taskLinkColumn, type LinkKind } from "@/lib/entity-links";
import { humanizeError, couldNot } from "@/lib/user-messages";

type Row = { referent_id: string | null; project_id: string | null; event_id: string | null; author_id: string | null };

async function loadRow(kind: LinkKind, id: string): Promise<Row | null> {
  if (kind === "activity") {
    const { data, error } = await supabase.from("activities").select("referent_id,project_id,event_id,created_by").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? { referent_id: data.referent_id, project_id: data.project_id, event_id: data.event_id, author_id: data.created_by } : null;
  }
  if (kind === "event") {
    const { data, error } = await supabase.from("events").select("referent_id,project_id,created_by").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? { referent_id: data.referent_id, project_id: data.project_id, event_id: null, author_id: data.created_by } : null;
  }
  if (kind === "formation") {
    const { data, error } = await supabase.from("formations").select("referent_id,project_id,created_by").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? { referent_id: data.referent_id, project_id: data.project_id, event_id: null, author_id: data.created_by } : null;
  }
  const { data, error } = await supabase.from("professional_proposals").select("referent_id,submitted_by").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? { referent_id: data.referent_id, project_id: null, event_id: null, author_id: data.submitted_by } : null;
}

async function saveRow(kind: LinkKind, id: string, patch: { referent_id?: string | null; project_id?: string | null; event_id?: string | null }) {
  const run = async () => {
    if (kind === "activity") return supabase.from("activities").update(patch).eq("id", id).select("id");
    const { event_id: _unused, ...rest } = patch;
    if (kind === "event") return supabase.from("events").update(rest).eq("id", id).select("id");
    if (kind === "formation") return supabase.from("formations").update(rest).eq("id", id).select("id");
    return supabase.from("professional_proposals").update({ referent_id: patch.referent_id ?? null }).eq("id", id).select("id");
  };
  const { data, error } = await run();
  if (error) throw error;
  if (!data?.length) throw new Error("Ce changement n'a pas pu être enregistré.");
}

/**
 * Liens d'une fiche : référent, projet, événement et tâches reliées.
 * Lecture avec les droits de la personne ; seul le Bureau modifie (règle de la base).
 */
export function EntityLinks({ kind, id, compact = false }: { kind: LinkKind; id: string; compact?: boolean }) {
  const { isBureau } = useAuth();
  const qc = useQueryClient();
  const caps = linkCapabilities(kind);
  const key = ["entity-links", kind, id];
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const { data: members = [] } = useMemberOptions();
  const nameOf = (userId: string | null) => (userId ? members.find((m) => m.id === userId)?.name ?? null : null);

  const { data: row, isError } = useQuery({ queryKey: key, queryFn: () => loadRow(kind, id) });
  const { data: projects = [] } = useQuery({
    queryKey: ["projects-lite"],
    enabled: caps.project,
    queryFn: async () => (await supabase.from("projects").select("id,title").order("title")).data ?? [],
  });
  const { data: events = [] } = useQuery({
    queryKey: ["events-lite"],
    enabled: caps.event,
    queryFn: async () => (await supabase.from("events").select("id,title").order("start_date", { ascending: false }).limit(200)).data ?? [],
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ["entity-tasks", kind, id],
    enabled: caps.tasks,
    queryFn: async () => {
      if (kind === "proposal") return [];
      const { data, error } = await supabase.from("tasks").select("id,title,status,project_id").eq(taskLinkColumn(kind), id).order("created_at").limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });

  // Activités reliées au même événement : sert à dire si la date et le lieu sont partagés, et à retrouver la sortie depuis l'événement.
  const linkedEventId = kind === "event" ? id : kind === "activity" ? row?.event_id ?? null : null;
  const { data: linkedActivities = [] } = useQuery({
    queryKey: ["entity-links", "event-activities", linkedEventId],
    enabled: Boolean(linkedEventId),
    queryFn: async () => {
      const { data, error } = await supabase.from("activities").select("id,title").eq("event_id", linkedEventId ?? "").order("date").limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: (patch: Parameters<typeof saveRow>[2]) => saveRow(kind, id, patch),
    onSuccess: () => {
      setPicking(false);
      toast.success("Lien enregistré.");
      for (const k of ["entity-links", "project-related", "activity-people", "activity", "event", "activities", "events", "shared-calendar", "formations", "professional-proposals"]) void qc.invalidateQueries({ queryKey: [k] });
    },
    onError: (e) => toast.error(humanizeError(e, couldNot("enregistrer ce lien"))),
  });

  if (isError) return <p role="alert" className="text-xs text-destructive">Les liens de cette fiche sont indisponibles.</p>;
  if (!row) return null;
  const project = projects.find((p) => p.id === row.project_id);
  const event = events.find((e) => e.id === row.event_id);
  const referent = nameOf(row.referent_id);
  const author = nameOf(row.author_id);
  const ActivityIcon = ENTITY_ICON.activity;
  const nothing = !row.referent_id && !project && !event && !tasks.length && !(kind === "event" && linkedActivities.length) && !(kind === "proposal" && author);
  if (nothing && !isBureau) return null;
  const selectClass = "min-h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm sm:w-auto sm:max-w-xs";
  const ProjectIcon = ENTITY_ICON.project, EventIcon = ENTITY_ICON.event, TaskIcon = ENTITY_ICON.task;

  return (
    <section className={compact ? "space-y-2 text-sm" : "panel space-y-3 p-4 text-sm"} aria-label="Liens et référent">
      {compact ? null : <h3 className="flex items-center gap-2 font-medium"><Link2 className="size-4 text-muted-foreground" aria-hidden /> Liens et référent</h3>}

      {kind === "proposal" && author ? <p className="flex items-center gap-2"><UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden /><span className="min-w-0">Proposée par <strong className="font-medium">{author}</strong></span></p> : null}

      <div className="space-y-2">
        <p className="flex flex-wrap items-center gap-2">
          <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0">Référent : {row.referent_id ? <strong className="font-medium">{referent ?? "Un membre de l'association"}</strong> : <span className="text-muted-foreground">personne pour l'instant</span>}</span>
          {isBureau && !picking ? <Button type="button" size="sm" variant="outline" onClick={() => { setPicked(row.referent_id ? [row.referent_id] : []); setPicking(true); }}>{row.referent_id ? "Changer" : "Désigner un référent"}</Button> : null}
        </p>
        {isBureau && picking ? (
          <div className="space-y-2 rounded-md border border-border p-3">
            <MemberPicker label="Référent" selected={picked} onChange={setPicked} single />
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setPicking(false)}>Annuler</Button>
              <Button type="button" size="sm" disabled={save.isPending} onClick={() => save.mutate({ referent_id: picked[0] ?? null })}>Enregistrer le référent</Button>
            </div>
          </div>
        ) : null}
      </div>

      {caps.project ? (
        <div className="flex flex-wrap items-center gap-2">
          <ProjectIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          {isBureau ? (
            <select aria-label="Projet relié" className={selectClass} value={row.project_id ?? ""} disabled={save.isPending} onChange={(e) => save.mutate({ project_id: e.target.value || null })}>
              <option value="">Aucun projet relié</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          ) : project ? (
            <Link to="/projects/$projectId" params={{ projectId: project.id }} className="min-w-0 underline">{project.title}</Link>
          ) : <span className="text-muted-foreground">Aucun projet relié</span>}
          {isBureau && project ? <Link to="/projects/$projectId" params={{ projectId: project.id }} className="text-xs underline">Ouvrir le projet</Link> : null}
        </div>
      ) : null}

      {caps.event ? (
        <div className="flex flex-wrap items-center gap-2">
          <EventIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          {isBureau ? (
            <select aria-label="Événement relié" className={selectClass} value={row.event_id ?? ""} disabled={save.isPending} onChange={(e) => save.mutate({ event_id: e.target.value || null })}>
              <option value="">Aucun événement relié</option>
              {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
          ) : event ? (
            <Link to="/events/$eventId" params={{ eventId: event.id }} className="min-w-0 underline">{event.title}</Link>
          ) : <span className="text-muted-foreground">Aucun événement relié</span>}
          {isBureau && event ? <Link to="/events/$eventId" params={{ eventId: event.id }} className="text-xs underline">Ouvrir l'événement</Link> : null}
          {row.event_id && linkedActivities.length ? (
            <p className="basis-full text-xs text-muted-foreground">
              {sharesSchedule(linkedActivities.length)
                ? "Date, heure et lieu partagés avec cet événement : un changement d'un côté met l'autre à jour."
                : "Cet événement regroupe plusieurs activités : chacune garde sa date et son lieu."}
            </p>
          ) : isBureau && !row.event_id ? (
            <p className="basis-full text-xs text-muted-foreground">En reliant cette activité à un événement de l'agenda, elle prend sa date, son heure et son lieu ; ensuite ils restent identiques des deux côtés.</p>
          ) : null}
        </div>
      ) : null}

      {kind === "event" && linkedActivities.length ? (
        <div className="flex items-start gap-2">
          <ActivityIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0 space-y-1">
            <ul className="space-y-1" aria-label="Activités reliées">
              {linkedActivities.map((a) => (
                <li key={a.id} className="min-w-0"><Link to="/activities/$activityId" params={{ activityId: a.id }} className="underline">{a.title}</Link></li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              {sharesSchedule(linkedActivities.length)
                ? "Date, heure et lieu partagés avec cette activité : un changement d'un côté met l'autre à jour."
                : "Plusieurs activités sont reliées : chacune garde sa date et son lieu."}
            </p>
          </div>
        </div>
      ) : null}

      {caps.tasks ? (
        <div className="flex items-start gap-2">
          <TaskIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          {tasks.length ? (
            <ul className="min-w-0 space-y-1">
              {tasks.map((t) => (
                <li key={t.id} className="min-w-0">
                  {t.project_id
                    ? <Link to="/projects/$projectId" params={{ projectId: t.project_id }} search={{ tache: t.id }} className="underline">{t.title}</Link>
                    : <Link to="/tasks" search={{ tache: t.id }} className="underline">{t.title}</Link>}
                </li>
              ))}
            </ul>
          ) : <span className="text-muted-foreground">Aucune tâche reliée{isBureau ? " — le lien se choisit dans la tâche, rubrique « Relier à »." : ""}</span>}
        </div>
      ) : null}
    </section>
  );
}
