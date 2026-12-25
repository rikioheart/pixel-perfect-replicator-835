import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookmarkPlus, Copy, LayoutTemplate, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  PROJECT_TITLE_MAX,
  TEMPLATE_DESCRIPTION_MAX,
  TEMPLATE_NAME_MAX,
  copyTitle,
  projectTitleError,
  templateNameError,
  templateSummary,
} from "@/lib/project-copy";
import { humanizeError, couldNot } from "@/lib/user-messages";

const WHAT_IS_COPIED =
  "Sont repris : la présentation, les étapes, les catégories et les tâches (remises « à faire »). Ne sont pas repris : les personnes, le budget, les échanges et les justificatifs.";

function StartDateField({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>Date de début (facultatif)</Label>
      <Input id={id} type="date" value={value} onChange={(e) => onChange(e.target.value)} />
      <p className="text-xs text-muted-foreground">Avec une date, les échéances sont recalculées en gardant les mêmes écarts. Sans date, elles restent vides.</p>
    </div>
  );
}

/** Copie d'un projet : nouveau projet indépendant, ouvert dès sa création. */
export function DuplicateProjectButton({ projectId, title }: { projectId: string; title: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const error = projectTitleError(name);
  const run = useMutation({
    mutationFn: async () => {
      const { data, error: e } = await supabase.rpc("duplicate_project", { _project_id: projectId, _title: name.trim(), ...(start ? { _start_date: start } : {}) });
      if (e) throw e;
      return data;
    },
    onSuccess: (newId) => {
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Projet dupliqué : vous êtes sur la copie.");
      void navigate({ to: "/projects/$projectId", params: { projectId: newId } });
    },
    onError: (e) => toast.error(humanizeError(e, couldNot("dupliquer ce projet"))),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) { setName(copyTitle(title)); setStart(""); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2"><Copy className="size-4" aria-hidden /> Dupliquer</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dupliquer ce projet</DialogTitle>
          <DialogDescription>{WHAT_IS_COPIED}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!error) run.mutate(); }}>
          <div className="space-y-1">
            <Label htmlFor="dup-title">Titre du nouveau projet</Label>
            <Input id="dup-title" value={name} maxLength={PROJECT_TITLE_MAX} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? "dup-title-error" : undefined} />
            {error ? <p id="dup-title-error" className="text-xs text-destructive">{error}</p> : null}
          </div>
          <StartDateField id="dup-start" value={start} onChange={setStart} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button type="submit" disabled={Boolean(error) || run.isPending}>Créer la copie</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Enregistre la structure du projet comme modèle réutilisable (Bureau). */
export function SaveTemplateButton({ projectId, title }: { projectId: string; title: string }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const error = templateNameError(name);
  const run = useMutation({
    mutationFn: async () => {
      const { error: e } = await supabase.rpc("save_project_template", { _project_id: projectId, _name: name.trim(), ...(description.trim() ? { _description: description.trim() } : {}) });
      if (e) throw e;
    },
    onSuccess: () => {
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ["project-templates"] });
      toast.success("Modèle enregistré. Retrouvez-le dans Projets → « À partir d'un modèle ».");
    },
    onError: (e) => toast.error(humanizeError(e, couldNot("enregistrer ce modèle"))),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) { setName(title.trim().slice(0, TEMPLATE_NAME_MAX)); setDescription(""); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2"><BookmarkPlus className="size-4" aria-hidden /> Enregistrer comme modèle</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enregistrer comme modèle</DialogTitle>
          <DialogDescription>{WHAT_IS_COPIED} Le modèle garde l'état du projet d'aujourd'hui : les changements suivants n'y seront pas reportés.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!error) run.mutate(); }}>
          <div className="space-y-1">
            <Label htmlFor="tpl-name">Nom du modèle</Label>
            <Input id="tpl-name" value={name} maxLength={TEMPLATE_NAME_MAX} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? "tpl-name-error" : undefined} />
            {error ? <p id="tpl-name-error" className="text-xs text-destructive">{error}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="tpl-desc">À quoi sert ce modèle ? (facultatif)</Label>
            <Textarea id="tpl-desc" rows={3} maxLength={TEMPLATE_DESCRIPTION_MAX} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button type="submit" disabled={Boolean(error) || run.isPending}>Enregistrer le modèle</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Nouveau projet à partir d'un modèle enregistré ; le Bureau peut aussi retirer un modèle devenu inutile. */
export function FromTemplateButton({ canDelete }: { canDelete: boolean }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [templateId, setTemplateId] = useState("");
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { data: templates = [], isPending } = useQuery({
    queryKey: ["project-templates"],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase.from("project_templates").select("id,name,description,payload,created_at").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
  const chosen = templates.find((t) => t.id === templateId);
  const error = projectTitleError(name);
  const create = useMutation({
    mutationFn: async () => {
      const { data, error: e } = await supabase.rpc("create_project_from_template", { _template_id: templateId, _title: name.trim(), ...(start ? { _start_date: start } : {}) });
      if (e) throw e;
      return data;
    },
    onSuccess: (newId) => {
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Projet créé à partir du modèle.");
      void navigate({ to: "/projects/$projectId", params: { projectId: newId } });
    },
    onError: (e) => toast.error(humanizeError(e, couldNot("créer ce projet"))),
  });
  const remove = useMutation({
    mutationFn: async () => {
      const { data, error: e } = await supabase.from("project_templates").delete().eq("id", templateId).select("id");
      if (e) throw e;
      if (!data?.length) throw new Error("Ce modèle n'a pas pu être supprimé.");
    },
    onSuccess: () => {
      setTemplateId(""); setConfirmDelete(false);
      void qc.invalidateQueries({ queryKey: ["project-templates"] });
      toast.success("Modèle supprimé. Les projets déjà créés avec lui sont conservés.");
    },
    onError: (e) => toast.error(humanizeError(e, couldNot("supprimer ce modèle"))),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) { setTemplateId(""); setName(""); setStart(""); setConfirmDelete(false); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2"><LayoutTemplate className="size-4" aria-hidden /> À partir d'un modèle</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouveau projet à partir d'un modèle</DialogTitle>
          <DialogDescription>Le projet est créé avec les étapes, les catégories et les tâches du modèle, sans personnes ni budget. Vous en devenez responsable.</DialogDescription>
        </DialogHeader>
        {isPending ? (
          <p className="text-sm text-muted-foreground">Un instant, nous cherchons les modèles…</p>
        ) : templates.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun modèle pour le moment. Ouvrez un projet puis choisissez « Enregistrer comme modèle ».</p>
        ) : (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (templateId && !error) create.mutate(); }}>
            <div className="space-y-1">
              <Label htmlFor="tpl-pick">Modèle</Label>
              <select id="tpl-pick" value={templateId} onChange={(e) => { setTemplateId(e.target.value); setConfirmDelete(false); }}
                className="min-h-10 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm">
                <option value="">Choisir un modèle…</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              {chosen ? (
                <div className="rounded-md border border-border p-3 text-xs text-muted-foreground">
                  <p>{templateSummary(chosen.payload)}</p>
                  {chosen.description ? <p className="mt-1 break-words">{chosen.description}</p> : null}
                  {canDelete ? (
                    confirmDelete ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span>Supprimer ce modèle ? Les projets déjà créés sont conservés.</span>
                        <Button type="button" size="sm" variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>Oui, supprimer</Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setConfirmDelete(false)}>Non</Button>
                      </div>
                    ) : (
                      <Button type="button" size="sm" variant="ghost" className="mt-2 gap-2 px-2" onClick={() => setConfirmDelete(true)}>
                        <Trash2 className="size-4" aria-hidden /> Supprimer ce modèle
                      </Button>
                    )
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="space-y-1">
              <Label htmlFor="tpl-title">Titre du nouveau projet</Label>
              <Input id="tpl-title" value={name} maxLength={PROJECT_TITLE_MAX} onChange={(e) => setName(e.target.value)} />
              {name && error ? <p className="text-xs text-destructive">{error}</p> : null}
            </div>
            <StartDateField id="tpl-start" value={start} onChange={setStart} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={!templateId || Boolean(error) || create.isPending}>Créer le projet</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
