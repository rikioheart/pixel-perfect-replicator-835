import { GuidePicker } from "@/components/project/GuidePicker";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { SidePanel } from "@/components/SidePanel";
import { MemberPicker } from "@/components/MemberPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PRIORITIES, PRIORITY_LABEL, TASK_STATUSES, TASK_STATUS_LABEL } from "@/lib/domain";
import { editableStatuses, emptyToNull, explainDbError, NO_ROW_UPDATED } from "@/lib/task-lifecycle";
import { humanizeError, couldNot } from "@/lib/user-messages";
import { splitTaskTeam } from "@/lib/task-team";
import { saveTaskTeam } from "@/lib/task-team-save";

export type TaskPanelValue = {
  id?: string;
  title?: string;
  description?: string | null;
  status?: string;
  priority?: string;
  deadline?: string | null;
  project_id?: string | null;
  assigned_user_id?: string | null;
  guide_id?: string | null;
};

export function TaskPanel({
  open,
  onOpenChange,
  task,
  defaultProjectId,
  canValidate,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: TaskPanelValue | null;
  defaultProjectId?: string | null;
  /** Coordinateur du projet ou Bureau : peut poser « Terminée » ou « Archivée ». */
  canValidate?: boolean;
  onSaved?: () => void;
}) {
  const { user, isBureau } = useAuth();
  const queryClient = useQueryClient();
  const editing = Boolean(task?.id);
  const [saving, setSaving] = useState(false);
  const [guideTouched, setGuideTouched] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    status: "TODO",
    priority: "NORMAL",
    deadline: "",
    project_id: "",
    guide_id: "",
  });
  // Responsable principal (un seul) et, en plus, les autres personnes affectées.
  const [assignees, setAssignees] = useState<string[]>([]);
  const [others, setOthers] = useState<string[]>([]);
  const [othersTouched, setOthersTouched] = useState(false);
  const { data: currentOthers } = useQuery({
    queryKey: ["task-team", task?.id],
    enabled: open && Boolean(task?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from("task_assignees").select("user_id").eq("task_id", task!.id!);
      if (error) throw error;
      return data.map((row) => row.user_id);
    },
  });
  useEffect(() => {
    if (!open || othersTouched) return;
    setOthers(task?.id ? splitTaskTeam(task.assigned_user_id, currentOthers ?? []).others : []);
  }, [open, task, currentOthers, othersTouched]);
  // Liens vers une activité, un événement ou une formation : envoyés seulement s'ils ont été modifiés.
  const [links, setLinks] = useState({ activity_id: "", event_id: "", formation_id: "" });
  const [linksTouched, setLinksTouched] = useState(false);
  const { data: linkOptions } = useQuery({
    queryKey: ["task-link-options"],
    enabled: open,
    queryFn: async () => {
      const [activities, events, formations] = await Promise.all([
        supabase.from("activities").select("id,title").order("date", { ascending: false }).limit(200),
        supabase.from("events").select("id,title").order("start_date", { ascending: false }).limit(200),
        supabase.from("formations").select("id,title").order("date", { ascending: false }).limit(200),
      ]);
      return { activities: activities.data ?? [], events: events.data ?? [], formations: formations.data ?? [] };
    },
  });
  const { data: currentLinks } = useQuery({
    queryKey: ["task-links", task?.id],
    enabled: open && Boolean(task?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from("tasks").select("activity_id,event_id,formation_id").eq("id", task!.id!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  useEffect(() => {
    if (!open || linksTouched) return;
    setLinks({ activity_id: currentLinks?.activity_id ?? "", event_id: currentLinks?.event_id ?? "", formation_id: currentLinks?.formation_id ?? "" });
  }, [open, currentLinks, linksTouched]);

  const { data: projects = [] } = useQuery({
    queryKey: ["projects-lite"],
    queryFn: async () =>
      (await supabase.from("projects").select("id,title").order("title")).data ?? [],
  });

  useEffect(() => {
    if (!open) return;
    setGuideTouched(false);
    setLinksTouched(false);
    setOthersTouched(false);
    if (!task?.id) setLinks({ activity_id: "", event_id: "", formation_id: "" });
    setForm({
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "TODO",
      priority: task?.priority ?? "NORMAL",
      deadline: task?.deadline ?? "",
      project_id: task?.project_id ?? defaultProjectId ?? "",
      guide_id: task?.guide_id ?? "",
    });
    setAssignees(task?.assigned_user_id ? [task.assigned_user_id] : []);
  }, [open, task, defaultProjectId]);

  const save = async () => {
    if (form.title.trim().length < 3) {
      toast.error("Le titre doit faire au moins 3 caractères.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: emptyToNull(form.description),
        status: form.status,
        priority: form.priority,
        deadline: emptyToNull(form.deadline),
        project_id: emptyToNull(form.project_id),
        ...(!editing || guideTouched ? { guide_id: emptyToNull(form.guide_id) } : {}),
        assigned_user_id: assignees[0] ?? null,
        ...(linksTouched ? { activity_id: emptyToNull(links.activity_id), event_id: emptyToNull(links.event_id), formation_id: emptyToNull(links.formation_id) } : {}),
      };

      let savedId = task?.id ?? null;
      if (editing && task?.id) {
        const { data, error } = await supabase.from("tasks").update(payload).eq("id", task.id).select("id");
        if (error) throw new Error(explainDbError(error));
        if (!data || data.length === 0) throw new Error(NO_ROW_UPDATED);
      } else {
        const { data, error } = await supabase
          .from("tasks")
          .insert({ ...payload, created_by: user?.id ?? null })
          .select("id")
          .single();
        if (error) throw new Error(explainDbError(error));
        savedId = data.id;
      }
      // Les autres personnes ne sont réécrites que si la liste a été touchée (ou à la création).
      if (savedId && (othersTouched || !editing)) {
        const teamError = await saveTaskTeam(savedId, editing ? (currentOthers ?? []) : [], assignees[0] ?? null, others);
        if (teamError) throw new Error(`La tâche est enregistrée, mais pas les autres personnes affectées : ${teamError}`);
      }

      toast.success(editing ? "Tâche mise à jour." : "Tâche créée.");
      for (const key of ["tasks", "project-tasks", "project", "projects-lite", "mindmap", "project-plan", "task-context", "task-links", "entity-tasks", "task-team"]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      onSaved?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(humanizeError(error, couldNot("enregistrer vos changements")));
    } finally {
      setSaving(false);
    }
  };

  const statusOptions = editableStatuses(TASK_STATUSES, canValidate ?? isBureau);
  if (!statusOptions.includes(form.status as (typeof TASK_STATUSES)[number])) {
    statusOptions.push(form.status as (typeof TASK_STATUSES)[number]);
  }

  return (
    <SidePanel
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Modifier la tâche" : "Nouvelle tâche"}
      description="Le responsable principal et les autres personnes affectées sont prévenus."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Enregistrement…" : editing ? "Enregistrer" : "Créer la tâche"}
          </Button>
        </>
      }
    >
      <div className="space-y-2">
        <Label htmlFor="tk-title">Titre</Label>
        <Input
          id="tk-title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tk-desc">Description</Label>
        <Textarea
          id="tk-desc"
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label>Projet</Label>
        <Select
          value={form.project_id || "NONE"}
          onValueChange={(value) => setForm({ ...form, project_id: value === "NONE" ? "" : value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NONE">Sans projet</SelectItem>
            {projects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Statut</Label>
          <Select value={form.status} onValueChange={(value) => setForm({ ...form, status: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((status) => (
                <SelectItem key={status} value={status}>
                  {TASK_STATUS_LABEL[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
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
      </div>
      <div className="space-y-2">
        <Label htmlFor="tk-deadline">Échéance</Label>
        <Input
          id="tk-deadline"
          type="date"
          value={form.deadline ?? ""}
          onChange={(e) => setForm({ ...form, deadline: e.target.value })}
        />
      </div>
      <fieldset className="space-y-2 rounded-md border border-border p-3">
        <legend className="px-1 text-sm font-medium">Relier à</legend>
        {([
          ["activity_id", "Activité", "Aucune activité", linkOptions?.activities ?? []],
          ["event_id", "Événement", "Aucun événement", linkOptions?.events ?? []],
          ["formation_id", "Formation", "Aucune formation", linkOptions?.formations ?? []],
        ] as const).map(([field, label, none, options]) => (
          <div key={field} className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-center">
            <Label htmlFor={`tk-${field}`}>{label}</Label>
            <select
              id={`tk-${field}`}
              className="min-h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm"
              value={links[field]}
              onChange={(e) => { setLinksTouched(true); setLinks({ ...links, [field]: e.target.value }); }}
            >
              <option value="">{none}</option>
              {options.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
            </select>
          </div>
        ))}
      </fieldset>
      <GuidePicker value={form.guide_id} onChange={guide_id => { setGuideTouched(true); setForm({ ...form, guide_id }); }} />
      <MemberPicker
        label="Responsable principal"
        selected={assignees}
        onChange={(ids) => { setAssignees(ids); if (ids[0] && others.includes(ids[0])) { setOthersTouched(true); setOthers(others.filter((id) => id !== ids[0])); } }}
        single
      />
      <p className="text-xs text-muted-foreground">Le responsable principal porte la tâche et la soumet pour validation.</p>
      <MemberPicker
        label="Autres personnes affectées"
        selected={others}
        onChange={(ids) => { setOthersTouched(true); setOthers(ids.filter((id) => id !== assignees[0])); }}
      />
    </SidePanel>
  );
}
