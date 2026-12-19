import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { ledgerLinkFor, ledgerTaskChoices } from "@/lib/finance-status";
import { humanizeError } from "@/lib/user-messages";

type Entry = { id: string; project_id: string | null; task_id: string | null; label: string };
const FIELD = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

/** Rattachement facultatif d'une écriture réglée à un projet ou une tâche (Bureau avec le droit finances ; la base vérifie). */
export function LedgerEntryLink({ entry, onSaved }: { entry: Entry; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState(entry.project_id ?? "");
  const [taskId, setTaskId] = useState(entry.task_id ?? "");
  const linked = Boolean(entry.project_id || entry.task_id);

  const choices = useQuery({
    queryKey: ["ledger-link-choices"],
    enabled: open,
    queryFn: async () => {
      const [projects, tasks] = await Promise.all([
        supabase.from("projects").select("id, title").order("title"),
        supabase.from("tasks").select("id, title, project_id").order("title").limit(500),
      ]);
      if (projects.error) throw projects.error;
      if (tasks.error) throw tasks.error;
      return { projects: projects.data, tasks: tasks.data };
    },
  });
  const tasks = choices.data?.tasks ?? [];

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("finance_entries").update(ledgerLinkFor(taskId, projectId, tasks)).eq("id", entry.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success(taskId || projectId ? "Écriture rattachée." : "Rattachement retiré."); setOpen(false); onSaved(); },
    onError: (e: Error) => toast.error(humanizeError(e)),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) { setProjectId(entry.project_id ?? ""); setTaskId(entry.task_id ?? ""); } }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="mt-1 flex">
          <Link2 className="mr-1 size-3.5" />{linked ? "Modifier le rattachement" : "Rattacher à un projet ou une tâche"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rattacher l'écriture</DialogTitle>
          <DialogDescription>{entry.label} — ce lien est facultatif. Une écriture rattachée à un projet compte dans le budget de ce projet.</DialogDescription>
        </DialogHeader>
        {choices.isError ? <p className="text-sm text-destructive">Les projets et les tâches n'ont pas pu être chargés. Fermez puis rouvrez cette fenêtre.</p> : (
          <div className="grid gap-3">
            <div>
              <Label htmlFor={`ll-p-${entry.id}`}>Projet (facultatif)</Label>
              <select id={`ll-p-${entry.id}`} className={FIELD} value={projectId} disabled={choices.isLoading}
                onChange={(e) => { setProjectId(e.target.value); setTaskId(""); }}>
                <option value="">Aucun</option>
                {(choices.data?.projects ?? []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor={`ll-t-${entry.id}`}>Tâche (facultatif)</Label>
              <select id={`ll-t-${entry.id}`} className={FIELD} value={taskId} disabled={choices.isLoading}
                onChange={(e) => { setTaskId(e.target.value); const t = tasks.find((x) => x.id === e.target.value); if (t?.project_id) setProjectId(t.project_id); }}>
                <option value="">Aucune</option>
                {ledgerTaskChoices(tasks, projectId).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">Une tâche qui appartient à un projet rattache aussi l'écriture à ce projet.</p>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending || choices.isLoading || choices.isError}>Enregistrer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
