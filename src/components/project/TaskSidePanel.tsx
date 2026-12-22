import { GuidePicker } from "./GuidePicker";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ENTITY_ICON } from "@/lib/entity-icons";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MemberPicker } from "@/components/MemberPicker";
import { TaskCard } from "@/components/TaskCard";
import { PRIORITIES, PRIORITY_LABEL, TASK_STATUS_LABEL } from "@/lib/domain";
import { EDITABLE_TASK_STATUSES, taskCopy } from "@/lib/project-plan";
import { explainDbError } from "@/lib/task-lifecycle";
import { planKey, useProjectPlan } from "./ProjectPlan";
import { splitTaskTeam, taskTeamLine } from "@/lib/task-team";
import { saveTaskTeam } from "@/lib/task-team-save";
import { useMemberOptions } from "@/components/MemberPicker";

const NONE = "__none";

/** Panneau latéral : modifier, affecter, dupliquer ou supprimer une tâche sans quitter le projet. */
export function TaskSidePanel({ projectId, taskId, onClose, userId, isBureau, canManage }: { projectId: string; taskId: string | undefined; onClose: () => void; userId: string; isBureau: boolean; canManage: boolean }) {
  const qc = useQueryClient();
  const { data } = useProjectPlan(projectId);
  const task = data?.tasks.find((t) => t.id === taskId);
  const [form, setForm] = useState({ title: "", description: "", priority: "NORMAL", deadline: "", status: "TODO", milestone_id: NONE, theme_id: NONE, guide_id: "" });
  const [lead, setLead] = useState<string[]>([]);
  const [others, setOthers] = useState<string[]>([]);
  const { data: memberOptions = [] } = useMemberOptions();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!task || !data) return;
    setForm({ title: task.title, description: task.description ?? "", priority: task.priority, deadline: task.deadline ?? "", status: task.status, milestone_id: task.milestone_id ?? NONE, theme_id: task.theme_id ?? NONE, guide_id: task.guide_id ?? "" });
    const team = splitTaskTeam(task.assigned_user_id, data.assignees.filter((a) => a.task_id === task.id).map((a) => a.user_id));
    setLead(team.primary ? [team.primary] : []);
    setOthers(team.others);
  }, [task?.id, data]); // eslint-disable-line react-hooks/exhaustive-deps

  const canEdit = Boolean(task) && (canManage || task?.created_by === userId || task?.assigned_user_id === userId);
  const refresh = () => { void qc.invalidateQueries({ queryKey: planKey(projectId) }); void qc.invalidateQueries({ queryKey: ["project-tasks", projectId] }); void qc.invalidateQueries({ queryKey: ["project", projectId] }); void qc.invalidateQueries({ queryKey: ["task-context"] }); };

  const save = async () => {
    if (!task || !data) return;
    if (form.title.trim().length < 2) { toast.error("Donnez un titre à la tâche."); return; }
    setBusy(true);
    const patch: Record<string, unknown> = {
      title: form.title.trim(), description: form.description.trim() || null, priority: form.priority, deadline: form.deadline || null,
      milestone_id: form.milestone_id === NONE ? null : form.milestone_id, theme_id: form.theme_id === NONE ? null : form.theme_id, guide_id: form.guide_id || null,
    };
    if (form.status !== task.status) patch["status"] = form.status;
    if (canManage) patch["assigned_user_id"] = lead[0] ?? null;
    const { data: rows, error } = await supabase.from("tasks").update(patch as never).eq("id", task.id).select("id");
    if (error || !rows?.length) { setBusy(false); toast.error(error ? explainDbError(error) : "Cette modification est réservée au responsable de la tâche ou du projet."); return; }
    if (canManage) {
      const teamError = await saveTaskTeam(task.id, data.assignees.filter((a) => a.task_id === task.id).map((a) => a.user_id), lead[0] ?? null, others);
      if (teamError) { setBusy(false); toast.error(`La tâche est enregistrée, mais pas les autres personnes affectées : ${teamError}`); refresh(); return; }
    }
    setBusy(false);
    toast.success("Tâche enregistrée.");
    refresh();
  };

  const duplicate = async () => {
    if (!task) return;
    const { data: copy, error } = await supabase.from("tasks").insert(taskCopy(task, userId) as never).select("id").single();
    if (error || !copy) { toast.error(explainDbError(error ?? { message: "" })); return; }
    toast.success("Tâche dupliquée, à affecter.");
    refresh();
  };

  const remove = async () => {
    if (!task || !confirm("Supprimer définitivement cette tâche ?")) return;
    const { data: rows, error } = await supabase.from("tasks").delete().eq("id", task.id).select("id");
    if (error || !rows?.length) { toast.error(error ? explainDbError(error) : "La suppression est réservée au Bureau et aux coordinateurs du projet."); return; }
    toast.success("Tâche supprimée.");
    refresh();
    onClose();
  };

  const statusOptions = Array.from(new Set([task?.status ?? "TODO", ...EDITABLE_TASK_STATUSES]));

  return (
    <Sheet open={Boolean(taskId)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full max-w-full overflow-y-auto overflow-x-hidden [overflow-wrap:anywhere] sm:max-w-lg">
        <SheetHeader className="min-w-0 pr-8">
          <SheetTitle>{task?.title ?? "Tâche"}</SheetTitle>
          <SheetDescription>{task ? "Modifiez la tâche sans quitter le projet." : "Cette tâche n'est pas visible ou n'existe plus."}</SheetDescription>
        </SheetHeader>
        {task && data ? (
          <div className="mt-4 space-y-4 px-4 pb-6">
            <Tabs defaultValue="actions"><TabsList className="flex h-auto flex-wrap"><TabsTrigger value="actions"><ENTITY_ICON.task className="mr-2 size-4" />À faire & ressources</TabsTrigger><TabsTrigger value="edition">Modifier</TabsTrigger></TabsList><TabsContent value="actions">{(() => { const line = taskTeamLine(task.assigned_user_id, data.assignees.filter((a) => a.task_id === task.id).map((a) => a.user_id), (id) => memberOptions.find((m) => m.id === id)?.name ?? "Membre"); return line ? <p className="mb-3 text-sm text-muted-foreground" data-testid="task-team-line">{line}</p> : null; })()}<TaskCard task={task} currentUserId={userId} isBureau={isBureau} canValidate={canManage} showProject={false} onChanged={refresh} /></TabsContent><TabsContent value="edition" className="space-y-4">
            <fieldset disabled={!canEdit || busy} className="space-y-3">
              <div className="space-y-1"><Label htmlFor="tp-title">Titre</Label><Input id="tp-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="tp-desc">Description</Label><Textarea id="tp-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label>Statut</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{statusOptions.map((s) => <SelectItem key={s} value={s} disabled={!EDITABLE_TASK_STATUSES.includes(s as never) && s !== task.status}>{TASK_STATUS_LABEL[s] ?? s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>Priorité</Label>
                  <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p} value={p}>{PRIORITY_LABEL[p]}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>Étape</Label>
                  <Select value={form.milestone_id} onValueChange={(v) => setForm({ ...form, milestone_id: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value={NONE}>Sans étape</SelectItem>{data.milestones.map((m) => <SelectItem key={m.id} value={m.id}>{m.title}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>Catégorie</Label>
                  <Select value={form.theme_id} onValueChange={(v) => setForm({ ...form, theme_id: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value={NONE}>Sans catégorie</SelectItem>{data.themes.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label htmlFor="tp-deadline">Échéance</Label><Input id="tp-deadline" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
              </div>
              <GuidePicker value={form.guide_id} onChange={guide_id => setForm({ ...form, guide_id })} />
            </fieldset>
            {canManage ? (
              <>
                <MemberPicker label="Responsable principal" selected={lead} onChange={(ids) => { setLead(ids); setOthers((o) => o.filter((id) => id !== ids[0])); }} single />
                <p className="text-xs text-muted-foreground">Le responsable principal porte la tâche et la soumet pour validation.</p>
                <MemberPicker label="Autres personnes affectées" selected={others} onChange={(ids) => setOthers(ids.filter((id) => id !== lead[0]))} />
              </>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {canEdit ? <Button onClick={() => void save()} disabled={busy}>Enregistrer</Button> : null}
              {canEdit ? <Button variant="outline" onClick={() => void duplicate()}><Copy className="mr-1 size-4" /> Dupliquer</Button> : null}
              {canManage ? <Button variant="ghost" className="text-destructive" onClick={() => void remove()}><Trash2 className="mr-1 size-4" /> Supprimer</Button> : null}
            </div>
            </TabsContent></Tabs>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
