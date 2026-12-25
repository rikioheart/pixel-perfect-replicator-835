import { DetailHeader } from "@/components/DetailHeader";
import { PROJECT_COLUMNS } from "@/lib/project-columns";
import { ProjectBudget } from "@/components/project/ProjectBudget";
import { useSensitiveRights } from "@/lib/permissions";
import { ENTITY_ICON } from "@/lib/entity-icons";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Network, Pencil } from "lucide-react";
import { ProjectPanel } from "@/components/panels/ProjectPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExternalLinks } from "@/components/ExternalLinks";
import { PlaceInfo } from "@/components/PlaceInfo";
import { LinkedMairies } from "@/components/LinkedMairies";
import { ProjectContacts } from "@/components/ProjectContacts";
import { AiAssist } from "@/components/AiAssist";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { AppShell } from "@/components/AppShell";
import { type TaskRow } from "@/components/TaskCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  PRIORITIES,
  PRIORITY_LABEL,
  PROJECT_ROLE_LABEL,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABEL,
  TASK_STATUS_LABEL,
  formatDate,
} from "@/lib/domain";
import { Comments } from "@/components/Comments";
import { ProjectContribute, ProjectStorySections } from "@/components/ProjectContribute";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { EntityPeek } from "@/components/EntityPeek";
import { isPast, operationalProgress } from "@/lib/archives";
import { explainDbError, openTasksBeforeClosure } from "@/lib/task-lifecycle";
import { useCoordinatedProjects } from "@/hooks/useCoordinatedProjects";
import { ProjectEquipment } from "@/components/ProjectEquipment";
import { ProjectCommunications } from "@/components/ProjectCommunications";
import { ProjectFollowUp } from "@/components/ProjectFollowUp";
import { humanizeError } from "@/lib/user-messages";
import { ProjectPlan } from "@/components/project/ProjectPlan";
import { TaskSidePanel } from "@/components/project/TaskSidePanel";
import { DuplicateProjectButton, SaveTemplateButton } from "@/components/project/ProjectCopy";

export const Route = createFileRoute("/_authenticated/projects/$projectId")({
  head: () => ({
    meta: [
      { title: "Détail du projet — La Voix du Chien" },
      {
        name: "description",
        content:
          "Fiche projet : objectif, équipe, avancement et tâches à réaliser pour l'association.",
      },
      { property: "og:title", content: "Détail du projet — La Voix du Chien" },
      {
        property: "og:description",
        content: "Pilotez un projet associatif : équipe, tâches, preuves et avancement.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { tache?: string; etape?: string; onglet?: string } => ({
    ...(typeof search["tache"] === "string" ? { tache: search["tache"] } : {}),
    ...(typeof search["etape"] === "string" ? { etape: search["etape"] } : {}),
    ...(typeof search["onglet"] === "string" ? { onglet: search["onglet"] } : {}),
  }),
  component: ProjectDetail,
});

function ProjectDetail() {
  const { projectId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user, isBureau, profile } = useAuth();
  const queryClient = useQueryClient();
  const financialRights = useSensitiveRights();
  const coordinated = useCoordinatedProjects(user?.id);
  const [closing, setClosing] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () =>
      (
        await supabase
          .from("projects")
          .select(`${PROJECT_COLUMNS},project_categories(name)`)
          .eq("id", projectId)
          .maybeSingle()
      ).data,
  });

  const { data: members } = useQuery({
    queryKey: ["project-members", projectId],
    queryFn: async (): Promise<MemberRow[]> => {
      const rows =
        (
          await supabase
            .from("project_members")
            .select("id, project_role, user_id")
            .eq("project_id", projectId)
        ).data ?? [];
      if (rows.length === 0) return [];
      const profiles =
        (
          await supabase
            .from("profiles")
            .select("id, display_name, first_name, last_name")
            .in(
              "id",
              rows.map((row) => row.user_id),
            )
        ).data ?? [];
      return rows.map((row) => ({
        ...row,
        profiles: profiles.find((profile) => profile.id === row.user_id) ?? null,
      }));
    },
  });

  const { data: tasks } = useQuery({
    queryKey: ["project-tasks", projectId],
    queryFn: async () =>
      ((
        await supabase
          .from("tasks")
          .select(
            "id, title, description, status, priority, deadline, assigned_user_id, created_by, project_id, rejection_reason",
          )
          .eq("project_id", projectId)
          .order("created_at", { ascending: false })
      ).data ?? []) as TaskRow[],
  });

  const { data: related } = useQuery({
    queryKey: ["project-related", projectId, project?.parent_project_id ?? null],
    enabled: !!project,
    queryFn: async () => {
      const [acts, evts, forms, children, siblings] = await Promise.all([
        supabase.from("activities").select("id, title, date, status").eq("project_id", projectId).order("date", { ascending: false }),
        supabase.from("events").select("id, title, start_date, end_date, status").eq("project_id", projectId).order("start_date", { ascending: false }),
        supabase.from("formations").select("id, title, date").eq("project_id", projectId).order("date", { ascending: false }),
        supabase.from("projects").select("id, title, status, start_date").eq("parent_project_id", projectId).order("start_date", { ascending: false }),
        project?.parent_project_id
          ? supabase.from("projects").select("id, title, status, start_date").eq("parent_project_id", project.parent_project_id).neq("id", projectId).order("start_date", { ascending: false })
          : Promise.resolve({ data: [] as { id: string; title: string; status: string; start_date: string | null }[] }),
      ]);
      return {
        activities: acts.data ?? [],
        events: evts.data ?? [],
        formations: forms.data ?? [],
        editions: [...(children.data ?? []), ...(siblings.data ?? [])],
      };
    },
  });

  if (!project) {
    return (
      <AppShell title="Projet" subtitle="Un instant, nous ouvrons le projet…">
        <p className="text-sm text-muted-foreground">Projet introuvable ou accès restreint.</p>
      </AppShell>
    );
  }

  const isCoordinator =
    coordinated.has(projectId) ||
    (members ?? []).some(
      (m) => m.user_id === user?.id && ["OWNER", "COORDINATOR"].includes((m.project_role ?? "").toUpperCase()),
    );
  const canValidate = isBureau || isCoordinator;
  // Statut et estimation : mêmes droits que la base (Bureau ou responsable du projet).
  const canManage = isBureau || (Boolean(user?.id) && project.owner_id === user?.id);
  const progress = operationalProgress(tasks ?? []);
  const eligibleCount = (tasks ?? []).filter((t) => !["CANCELLED", "REJECTED", "ARCHIVED"].includes(t.status)).length;
  const doneCount = (tasks ?? []).filter((t) => t.status === "COMPLETED" || t.status === "VALIDATED").length;
  const openTasks = openTasksBeforeClosure(tasks ?? []);

  const updateProject = async (patch: Record<string, string | number | null>) => {
    const { data, error } = await supabase.from("projects").update(patch as never).eq("id", projectId).select("id");
    if (error) {
      toast.error(explainDbError(error));
      return;
    }
    if (!data || data.length === 0) {
      toast.error("Cette modification est réservée au responsable du projet et au Bureau.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    void queryClient.invalidateQueries({ queryKey: ["projects"] });
  };

  const changeStatus = (status: string) => {
    if ((status === "COMPLETED" || status === "ARCHIVED") && openTasks.length > 0) {
      setClosing(status);
      return;
    }
    void updateProject({ status });
  };

  return (
    <AppShell
      title={project.title}
      subtitle={project.project_categories?.name ?? "Projet associatif"}
      actions={
        <>
          <AiAssist type="project" id={projectId} actions={["SUMMARY", "INCONSISTENCIES", "MINUTES"]} />
          <ShareLinkButton entityType="project" entityId={projectId} defaultLabel={project.title} />
          <Button asChild size="icon" variant="outline" title="Carte mentale du projet">
            <Link to="/mindmap" search={{ projectId }} aria-label="Carte mentale du projet"><Network className="size-4" aria-hidden="true" /></Link>
          </Button>
          {canManage ? (
            <>
              <Button variant="outline" className="gap-2" onClick={() => setEditOpen(true)}>
                <Pencil className="size-4" aria-hidden="true" /> Modifier
              </Button>
              <ProjectPanel
                open={editOpen}
                onOpenChange={setEditOpen}
                project={project}
                onSaved={() => {
                  void queryClient.invalidateQueries({ queryKey: ["project", projectId] });
                  void queryClient.invalidateQueries({ queryKey: ["project-members", projectId] });
                  void queryClient.invalidateQueries({ queryKey: ["projects"] });
                }}
              />
            </>
          ) : null}
          {isBureau ? (
            <>
              <DuplicateProjectButton projectId={projectId} title={project.title} />
              <SaveTemplateButton projectId={projectId} title={project.title} />
            </>
          ) : null}
          {isBureau || profile?.membership_status === "ACTIVE" ? (
            <NewTaskDialog
              projectId={projectId}
              members={members ?? []}
              userId={user?.id ?? ""}
              onCreated={() => {
                void queryClient.invalidateQueries({ queryKey: ["project-tasks", projectId] });
                void queryClient.invalidateQueries({ queryKey: ["project-plan", projectId] });
              }}
            />
          ) : null}
        </>
      }
    >
      <DetailHeader kind="project" label="Projet" badges={<><Badge variant="outline">{PROJECT_STATUS_LABEL[project.status] ?? project.status}</Badge><Badge variant="secondary">{PRIORITY_LABEL[project.priority] ?? project.priority}</Badge></>} meta={`Échéance ${formatDate(project.deadline)}`}>
          <p className="text-sm text-muted-foreground">
            {project.description || "Aucun objectif renseigné."}
          </p>
          <div>
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>Avancement du projet</span>
              <span>{progress === null ? "—" : `${progress}%`}</span>
            </div>
            {progress === null ? null : (
              <Progress tone="collective" value={progress} aria-label={`Tâches validées ensemble : ${doneCount} sur ${eligibleCount}`} />
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {progress === null
                ? "Calculé automatiquement dès qu'une tâche existe."
                : `Calculé automatiquement à partir des tâches terminées (${doneCount} sur ${eligibleCount}, annulées exclues).`}
            </p>
          </div>
      </DetailHeader>

      <Tabs value={search.onglet ?? "actions"} onValueChange={onglet => void navigate({ search: { ...search, onglet } })} className="mt-4">
        <TabsList className="mb-4 flex h-auto flex-wrap justify-start">
          <TabsTrigger value="actions"><ENTITY_ICON.task className="mr-2 size-4" aria-hidden />Actions & organisation</TabsTrigger>
          <TabsTrigger value="presentation"><ENTITY_ICON.project className="mr-2 size-4" aria-hidden />Présentation & équipe</TabsTrigger>
          <TabsTrigger value="suivi"><ENTITY_ICON.milestone className="mr-2 size-4" aria-hidden />Suivi & journal</TabsTrigger>
          <TabsTrigger value="echanges"><ENTITY_ICON.material className="mr-2 size-4" aria-hidden />Matériel & échanges</TabsTrigger>
          {financialRights.viewGlobal ? <TabsTrigger value="budget"><ENTITY_ICON.budget className="mr-2 size-4" aria-hidden />Budget</TabsTrigger> : null}
        </TabsList>

        <TabsContent value="actions">
          <div className="mb-3 flex justify-end">
            <Link to="/tasks" search={{ projectId }} className="text-sm text-primary hover:underline">Voir dans la liste des tâches</Link>
          </div>
          <ProjectPlan projectId={projectId} canManage={canValidate} userId={user?.id ?? ""} focusMilestone={search.etape} onOpenTask={(id) => void navigate({ search: { ...search, tache: id } })} />
        </TabsContent>

        <TabsContent value="presentation" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="panel space-y-4 p-5 lg:col-span-2">
              <ProjectStorySections project={project} />
          {related && (related.activities.length > 0 || related.events.length > 0 || related.formations.length > 0 || related.editions.length > 0) ? (
            <div className="space-y-3 border-t border-border pt-4 text-sm">
              {related.activities.length + related.events.length + related.formations.length > 0 ? (
                <div>
                  <h3 className="mb-1 font-medium">Activités, événements et formations rattachés</h3>
                  <ul className="space-y-1">
                    {related.activities.map((a) => (
                      <li key={a.id}>
                        <Link to="/activities/$activityId" params={{ activityId: a.id }} className="hover:underline">{a.title}</Link>
                        <span className="text-muted-foreground"> · activité · {formatDate(a.date)}{isPast(a) ? " · terminée" : ""}</span>
                      </li>
                    ))}
                    {related.events.map((e) => (
                      <li key={e.id}>
                        <Link to="/events/$eventId" params={{ eventId: e.id }} className="hover:underline">{e.title}</Link>
                        <span className="text-muted-foreground"> · événement · {formatDate(e.start_date)}{isPast(e) ? " · passé" : ""}</span>
                      </li>
                    ))}
                    {related.formations.map((f) => (
                      <li key={f.id}>
                        <Link to="/formations" className="hover:underline">{f.title}</Link>
                        <span className="text-muted-foreground"> · formation · {formatDate(f.date)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {related.editions.length > 0 ? (
                <details>
                  <summary className="cursor-pointer font-medium">Éditions précédentes et associées ({related.editions.length})</summary>
                  <ul className="mt-2 space-y-1">
                    {related.editions.map((ed) => (
                      <li key={ed.id}>
                        <Link to="/projects/$projectId" params={{ projectId: ed.id }} className="hover:underline">{ed.title}</Link>
                        <span className="text-muted-foreground"> · {PROJECT_STATUS_LABEL[ed.status] ?? ed.status}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </div>
          ) : null}

          {canManage ? (
            <div className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
              <div className="space-y-1">
                <Label className="text-xs">Statut</Label>
                <Select value={project.status} onValueChange={changeStatus}>
                  <SelectTrigger className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROJECT_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {PROJECT_STATUS_LABEL[status]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}
          <AlertDialog open={closing !== null} onOpenChange={(o) => !o && setClosing(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Des tâches ne sont pas terminées</AlertDialogTitle>
                <AlertDialogDescription>
                  {openTasks.length === 1
                    ? "Une tâche est encore ouverte."
                    : `${openTasks.length} tâches sont encore ouvertes.`}{" "}
                  Vous pouvez quand même changer le statut du projet : elles resteront visibles et modifiables.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
                {openTasks.map((t) => (
                  <li key={t.id} className="flex justify-between gap-2">
                    <span className="truncate">{t.title}</span>
                    <span className="shrink-0 text-muted-foreground">{TASK_STATUS_LABEL[t.status] ?? t.status}</span>
                  </li>
                ))}
              </ul>
              <AlertDialogFooter>
                <AlertDialogCancel>Revenir au projet</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    if (closing) void updateProject({ status: closing });
                    setClosing(null);
                  }}
                >
                  Confirmer quand même
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {isBureau ? (
            <details className="border-t border-border pt-4">
              <summary className="cursor-pointer text-sm font-medium">Modifier la présentation du projet</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {([
                  ["why", "Pourquoi ce projet existe"],
                  ["for_whom", "Pour qui"],
                  ["objective", "Objectif"],
                  ["done_steps", "Étapes réalisées"],
                  ["next_steps", "Prochaines étapes"],
                  ["current_needs", "Besoins actuels"],
                  ["how_to_contribute", "Comment contribuer"],
                ] as const).map(([k, l]) => (
                  <div key={k}>
                    <Label htmlFor={`pj-${k}`} className="text-xs">{l}</Label>
                    <Textarea id={`pj-${k}`} rows={2} defaultValue={project[k] ?? ""} onBlur={(e) => { if (e.target.value !== (project[k] ?? "")) updateProject({ [k]: e.target.value.trim() || null }); }} />
                  </div>
                ))}
                <div>
                  <Label htmlFor="pj-address" className="text-xs">Lieu ou adresse (facultatif)</Label>
                  <Input id="pj-address" defaultValue={project.address ?? ""} onBlur={(e) => { if (e.target.value !== (project.address ?? "")) updateProject({ address: e.target.value.trim() || null }); }} />
                </div>
                <div>
                  <Label htmlFor="pj-email" className="text-xs">E-mail de contact (facultatif)</Label>
                  <Input id="pj-email" type="email" placeholder="ex. référent ou association" defaultValue={project.contact_email ?? ""} onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { toast.error("Cette adresse e-mail ne semble pas complète. Pouvez-vous la vérifier ?"); return; }
                    if (v !== (project.contact_email ?? "")) updateProject({ contact_email: v || null });
                  }} />
                </div>
              </div>
            </details>
          ) : null}
            </div>
        <div className="panel p-5">
          <h2 className="mb-4 text-lg">Équipe</h2>
          {(members ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun membre affecté.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {members?.map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-2">
                  <EntityPeek type="person" id={member.user_id}>
                    <span className="truncate">
                      {member.profiles?.display_name ||
                        `${member.profiles?.first_name ?? ""} ${member.profiles?.last_name ?? ""}`.trim() ||
                        "Membre"}
                    </span>
                  </EntityPeek>
                  <Badge variant="secondary">
                    {PROJECT_ROLE_LABEL[member.project_role] ?? member.project_role}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
          </div>
      {project.address || project.contact_email ? (
        <div className="panel space-y-3 p-4 text-sm">
          <PlaceInfo address={project.address} />
          {project.contact_email ? <p>Contact : <a className="underline" href={`mailto:${project.contact_email}`}>{project.contact_email}</a></p> : null}
        </div>
      ) : null}
      <div className="panel p-4"><ProjectContacts projectId={projectId} /></div>
      <div className="panel p-4"><LinkedMairies type="project" id={projectId} /></div>
      <div><ExternalLinks contextType="PROJECT" contextId={projectId} /></div>
        </TabsContent>

        <TabsContent value="suivi" className="space-y-4">
          <ProjectFollowUp project={project} canManage={canValidate} onProjectPatch={updateProject} />
          <ProjectContribute projectId={projectId} canModerate={canValidate} />
        </TabsContent>

        <TabsContent value="echanges" className="space-y-4">
          {canValidate ? <ProjectEquipment projectId={projectId} /> : null}
          {isBureau || isCoordinator || (members ?? []).some((m) => m.user_id === user?.id) ? <ProjectCommunications projectId={projectId} /> : null}
      <div className="mt-6">
        <Comments
          entityType="project"
          entityId={projectId}
          entityTitle={project.title}
          participants={(members ?? []).map((member) => member.user_id)}
          linkUrl={`/projects/${projectId}`}
        />
      </div>

        </TabsContent>
        {financialRights.viewGlobal ? <TabsContent value="budget"><ProjectBudget projectId={projectId} /></TabsContent> : null}
      </Tabs>
      <TaskSidePanel
        projectId={projectId}
        taskId={search.tache}
        onClose={() => void navigate({ search: { ...(search.onglet ? {onglet:search.onglet} : {}), ...(search.etape ? {etape:search.etape} : {}) } })}
        userId={user?.id ?? ""}
        isBureau={isBureau}
        canManage={canValidate}
      />

    </AppShell>
  );
}

type MemberRow = {
  id: string;
  project_role: string;
  user_id: string;
  profiles: { display_name: string | null; first_name: string | null; last_name: string | null } | null;
};

function NewTaskDialog({
  projectId,
  members,
  userId,
  onCreated,
}: {
  projectId: string;
  members: MemberRow[];
  userId: string;
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "NORMAL",
    deadline: "",
    assigned_user_id: "",
  });

  const submit = async () => {
    if (!form.title.trim()) {
      toast.error("Le titre est obligatoire.");
      return;
    }
    const { error } = await supabase.from("tasks").insert({
      project_id: projectId,
      title: form.title,
      description: form.description || null,
      priority: form.priority,
      deadline: form.deadline || null,
      assigned_user_id: form.assigned_user_id || null,
      created_by: userId,
    });
    if (error) {
      toast.error(humanizeError(error));
      return;
    }
    toast.success("Tâche créée.");
    setOpen(false);
    setForm({ title: "", description: "", priority: "NORMAL", deadline: "", assigned_user_id: "" });
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><ENTITY_ICON.task className="size-4" aria-hidden />Nouvelle tâche</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouvelle tâche</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="task-title">Titre</Label>
            <Input
              id="task-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-desc">Description</Label>
            <Textarea
              id="task-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Priorité</Label>
              <Select
                value={form.priority}
                onValueChange={(value) => setForm({ ...form, priority: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {PRIORITY_LABEL[priority]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-deadline">Échéance</Label>
              <Input
                id="task-deadline"
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </div>
          </div>
          {members.length > 0 ? (
            <div className="space-y-2">
              <Label>Responsable principal</Label>
              <Select
                value={form.assigned_user_id}
                onValueChange={(value) => setForm({ ...form, assigned_user_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un membre" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((member) => (
                    <SelectItem key={member.user_id} value={member.user_id}>
                      {member.profiles?.display_name ||
                        `${member.profiles?.first_name ?? ""} ${member.profiles?.last_name ?? ""}`.trim() ||
                        "Membre"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button onClick={submit}>Créer la tâche</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
