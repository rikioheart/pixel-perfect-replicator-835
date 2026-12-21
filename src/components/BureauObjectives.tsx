import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Eye, Pencil, Target, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { SidePanel } from "@/components/SidePanel";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/domain";
import { explainDbError } from "@/lib/task-lifecycle";
import {
  OBJECTIVE_FUNCTIONS,
  OBJECTIVE_FUNCTION_LABEL,
  OBJECTIVE_LINK_LABEL,
  OBJECTIVE_LINK_TYPES,
  OBJECTIVE_STATUSES,
  OBJECTIVE_STATUS_LABEL,
  SMART_CRITERIA,
  canConfirmObjective,
  canManageObjective,
  diffObjectiveLinks,
  isObjectiveLate,
  objectiveFunctionFor,
  objectiveProgress,
  selectableObjectiveStatuses,
  smartMissing,
  type ObjectiveLink,
  type ObjectiveLinkType,
} from "@/lib/bureau-objectives";

type Objective = {
  id: string;
  bureau_function: string;
  title: string;
  specific: string;
  measurable: string;
  achievable: string;
  relevant: string;
  due_date: string | null;
  status: string;
  progress_percent: number;
  owner_id: string | null;
  declared_by: string | null;
  declared_at: string | null;
  validated_by: string | null;
  validated_at: string | null;
};

/** Refus de la base, dits simplement : droit de la fonction, ou règle de validation à deux (message déjà rédigé). */
function explainObjectiveError(error: { message?: string; code?: string } | null | undefined): string {
  if (error?.code === "P0001" && error.message) return error.message;
  if (!error || error.code === "42501" || /row-level security/i.test(error.message ?? "")) {
    return "Cet objectif relève d'une autre fonction du Bureau : seule cette fonction, la présidence ou un membre fondateur peut le modifier.";
  }
  return explainDbError(error);
}
type SavedLink = ObjectiveLink & { id: string; objective_id: string };
type Option = { id: string; title: string };
type Person = { id: string; name: string };

const selectCls = "h-10 w-full rounded-md border border-input bg-background px-2 text-sm";
const COLUMNS = "id,bureau_function,title,specific,measurable,achievable,relevant,due_date,status,progress_percent,owner_id,declared_by,declared_at,validated_by,validated_at";

/** Objectifs SMART du Bureau : tout le Bureau les voit, chaque fonction tient les siens, un autre membre confirme (règles de la base). */
export function BureauObjectives() {
  const { user, isBureau } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<string>("ALL");
  const [view, setView] = useState("LIST");
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<Objective | null>(null);
  const enabled = Boolean(user) && isBureau;

  const { data, isPending } = useQuery({
    queryKey: ["bureau-objectives"],
    enabled,
    queryFn: async () => {
      const [objectives, links, bureau] = await Promise.all([
        supabase.from("bureau_objectives").select(COLUMNS).order("due_date", { ascending: true, nullsFirst: false }).order("id"),
        supabase.from("bureau_objective_links").select("id,objective_id,entity_type,entity_id"),
        supabase.rpc("list_bureau_members"),
      ]);
      if (objectives.error) throw objectives.error;
      return {
        objectives: (objectives.data ?? []) as Objective[],
        links: (links.data ?? []) as SavedLink[],
        people: ((bureau.data ?? []) as unknown as Person[]),
      };
    },
  });
  const { data: options } = useQuery({
    queryKey: ["bureau-objective-link-options"],
    enabled,
    queryFn: async (): Promise<Record<ObjectiveLinkType, Option[]>> => {
      const [projects, tasks, activities, events, formations] = await Promise.all([
        supabase.from("projects").select("id,title").order("title").limit(300),
        supabase.from("tasks").select("id,title").order("title").limit(500),
        supabase.from("activities").select("id,title").order("date", { ascending: false }).limit(300),
        supabase.from("events").select("id,title").order("start_date", { ascending: false }).limit(300),
        supabase.from("formations").select("id,title").order("date", { ascending: false }).limit(300),
      ]);
      return {
        project: projects.data ?? [],
        task: tasks.data ?? [],
        activity: activities.data ?? [],
        event: events.data ?? [],
        formation: formations.data ?? [],
      };
    },
  });
  const { data: manageable = [] } = useQuery({
    queryKey: ["bureau-objective-functions", user?.id],
    enabled,
    queryFn: async () => ((await supabase.rpc("my_bureau_objective_functions")).data ?? []) as string[],
  });
  const { data: myFunctions = [] } = useQuery({
    queryKey: ["my-association-functions", user?.id],
    enabled,
    queryFn: async () =>
      ((await supabase.from("member_functions").select("function_type").eq("user_id", user!.id).eq("active", true).eq("scope_type", "ASSOCIATION")).data ?? [])
        .map((f) => f.function_type),
  });

  if (!enabled) return null;

  const objectives = data?.objectives ?? [];
  const shown = objectives.filter((o) => filter === "ALL" || o.bureau_function === filter);
  const linksOf = (id: string) => (data?.links ?? []).filter((l) => l.objective_id === id);
  const ownerName = (id: string | null) => (id ? (data?.people ?? []).find((p) => p.id === id)?.name ?? null : null);
  const titleOf = (l: ObjectiveLink) => (options?.[l.entity_type as ObjectiveLinkType] ?? []).find((o) => o.id === l.entity_id)?.title ?? null;
  const openNew = () => { setEditing(null); setPanelOpen(true); };
  const openEdit = (o: Objective) => { setEditing(o); setPanelOpen(true); };
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["bureau-objectives"] });
  const confirm = async (o: Objective) => {
    const { error } = await supabase.rpc("confirm_bureau_objective", { _id: o.id });
    if (error) { toast.error(explainObjectiveError(error)); return; }
    toast.success("Objectif confirmé : il est maintenant atteint.");
    void refresh();
  };
  const suggested = objectiveFunctionFor(myFunctions);
  const defaultFunction =
    filter !== "ALL" && canManageObjective(manageable, filter) ? filter
    : canManageObjective(manageable, suggested) ? suggested
    : manageable[0] ?? suggested;
  const canCreate = manageable.length > 0;
  const card = (o: Objective, compact = false) => (
    <ObjectiveCard
      key={o.id} objective={o} links={linksOf(o.id)} titleOf={titleOf} owner={ownerName(o.owner_id)} compact={compact}
      canManage={canManageObjective(manageable, o.bureau_function)}
      canConfirm={canConfirmObjective(o, user?.id)}
      declaredBy={ownerName(o.declared_by)} validatedBy={ownerName(o.validated_by)}
      onEdit={() => openEdit(o)} onConfirm={() => confirm(o)}
    />
  );

  return (
    <section className="panel p-5" aria-labelledby="bureau-objectives-title">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 id="bureau-objectives-title" className="flex items-center gap-2 text-lg">
            <Target className="size-4 shrink-0 text-primary" aria-hidden />Objectifs du Bureau
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Tout le Bureau voit les objectifs ; chaque fonction tient les siens, la présidence et les membres fondateurs peuvent agir sur tous.
            Un objectif devient « atteint » quand un autre membre du Bureau le confirme.
          </p>
        </div>
        {canCreate ? <Button size="sm" onClick={openNew}>Nouvel objectif</Button> : null}
      </div>

      <div className="mt-4 max-w-xs">
        <Label htmlFor="bo-filter" className="sr-only">Fonction</Label>
        <select id="bo-filter" className={selectCls} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="ALL">Toutes les fonctions</option>
          {OBJECTIVE_FUNCTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>

      {isPending ? (
        <p className="mt-4 text-sm text-muted-foreground">Chargement des objectifs…</p>
      ) : objectives.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            art="none"
            title="Aucun objectif pour le moment"
            message={canCreate
              ? "Posez un premier cap pour votre fonction : quelques lignes suffisent, vous pourrez le préciser ensuite."
              : "Les objectifs sont posés par chaque fonction du Bureau. Vous les verrez ici et pourrez confirmer ceux qui sont réalisés."}
            {...(canCreate ? { action: <Button size="sm" variant="outline" onClick={openNew}>Formuler un objectif</Button> } : {})}
          />
        </div>
      ) : (
        <Tabs value={view} onValueChange={setView} className="mt-4">
          <TabsList className="mb-3">
            <TabsTrigger value="LIST">Liste</TabsTrigger>
            <TabsTrigger value="KANBAN">Kanban</TabsTrigger>
          </TabsList>

          <TabsContent value="LIST" className="space-y-5">
            {shown.length === 0 ? <p className="text-sm text-muted-foreground">Aucun objectif pour cette fonction.</p> : null}
            {OBJECTIVE_FUNCTIONS.map(([code, label]) => {
              const rows = shown.filter((o) => o.bureau_function === code);
              if (rows.length === 0) return null;
              return (
                <div key={code}>
                  <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</h3>
                  <ul className="space-y-3">{rows.map((o) => <li key={o.id}>{card(o)}</li>)}</ul>
                </div>
              );
            })}
          </TabsContent>

          <TabsContent value="KANBAN">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              {OBJECTIVE_STATUSES.map(([status, label]) => {
                const rows = shown.filter((o) => o.status === status);
                return (
                  <div key={status} className="min-w-0 rounded-lg border border-border bg-muted/40 p-3">
                    <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label} · {rows.length}</h3>
                    {rows.length === 0 ? <p className="text-xs text-muted-foreground">Rien ici.</p> : <ul className="space-y-3">{rows.map((o) => <li key={o.id}>{card(o, true)}</li>)}</ul>}
                  </div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      )}

      <ObjectivePanel
        open={panelOpen}
        onOpenChange={setPanelOpen}
        objective={editing}
        savedLinks={editing ? linksOf(editing.id) : []}
        defaultFunction={defaultFunction}
        manageable={manageable}
        options={options}
        people={data?.people ?? []}
        onSaved={refresh}
      />
    </section>
  );
}

function ObjectiveCard({
  objective: o, links, titleOf, owner, compact, canManage, canConfirm, declaredBy, validatedBy, onEdit, onConfirm,
}: {
  canManage: boolean;
  canConfirm: boolean;
  declaredBy: string | null;
  validatedBy: string | null;
  onConfirm: () => Promise<void>;
  objective: Objective;
  links: SavedLink[];
  titleOf: (l: ObjectiveLink) => string | null;
  owner: string | null;
  compact: boolean;
  onEdit: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const missing = smartMissing(o);
  const late = isObjectiveLate(o, new Date().toISOString().slice(0, 10));
  const progress = objectiveProgress(o.status, o.progress_percent);
  const named = links.flatMap((l) => { const t = titleOf(l); return t ? [{ ...l, title: t }] : []; });
  return (
    <article className="rounded-lg border border-border bg-card p-3 text-sm">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <p className="font-medium break-words">{o.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {compact ? `${OBJECTIVE_FUNCTION_LABEL[o.bureau_function] ?? o.bureau_function} · ` : ""}
            {owner ? `${owner} · ` : ""}
            <CalendarClock className="mr-1 inline size-3" aria-hidden />
            {o.due_date ? formatDate(o.due_date) : "Sans échéance"}
          </p>
        </div>
        <Button size="icon" variant="ghost" className="size-9 shrink-0" onClick={onEdit}
          aria-label={`${canManage ? "Modifier" : "Consulter"} l'objectif ${o.title}`}>
          {canManage ? <Pencil className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {compact ? null : <Badge variant="secondary">{OBJECTIVE_STATUS_LABEL[o.status] ?? o.status}</Badge>}
        {late ? <Badge variant="outline">Échéance dépassée</Badge> : null}
        {missing.length === 0
          ? <Badge variant="outline">SMART complet</Badge>
          : <span className="text-xs text-muted-foreground">À préciser : {missing.join(", ")}</span>}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Progress value={progress} className="h-2" aria-label={`Avancement de ${o.title}`} />
        <span className="shrink-0 text-xs text-muted-foreground">{progress} %</span>
      </div>
      {o.status === "TO_CONFIRM" ? (
        <div className="mt-2 rounded-md border border-border bg-muted/40 p-2 text-xs">
          <p>
            Déclaré réalisé{declaredBy ? ` par ${declaredBy}` : ""}{o.declared_at ? ` le ${formatDate(o.declared_at)}` : ""}.{" "}
            {canConfirm ? "Votre confirmation le rendra atteint." : "Un autre membre du Bureau doit le confirmer."}
          </p>
          {canConfirm ? (
            <Button size="sm" className="mt-2" disabled={confirming}
              onClick={async () => { setConfirming(true); await onConfirm(); setConfirming(false); }}>
              Confirmer que l'objectif est atteint
            </Button>
          ) : null}
        </div>
      ) : null}
      {o.status === "DONE" && o.validated_at ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Confirmé{validatedBy ? ` par ${validatedBy}` : ""} le {formatDate(o.validated_at)}.
        </p>
      ) : null}
      {!compact && o.measurable.trim() ? <p className="mt-2 text-xs text-muted-foreground"><span className="font-medium text-foreground">Mesure : </span>{o.measurable}</p> : null}
      {named.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {named.map((l) => (
            <li key={l.id} className="min-w-0">
              <span className="text-muted-foreground">{OBJECTIVE_LINK_LABEL[l.entity_type]} : </span>
              <LinkedTitle link={l} title={l.title} />
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

function LinkedTitle({ link, title }: { link: ObjectiveLink; title: string }) {
  const cls = "underline underline-offset-2";
  switch (link.entity_type) {
    case "project": return <Link to="/projects/$projectId" params={{ projectId: link.entity_id }} className={cls}>{title}</Link>;
    case "task": return <Link to="/tasks" search={{ tache: link.entity_id }} className={cls}>{title}</Link>;
    case "activity": return <Link to="/activities/$activityId" params={{ activityId: link.entity_id }} className={cls}>{title}</Link>;
    case "event": return <Link to="/events/$eventId" params={{ eventId: link.entity_id }} className={cls}>{title}</Link>;
    default: return <Link to="/formations" className={cls}>{title}</Link>;
  }
}

const emptyForm = (fn: string) => ({
  bureau_function: fn, title: "", specific: "", measurable: "", achievable: "", relevant: "",
  due_date: "", status: "TODO", progress_percent: "0", owner_id: "",
});

function ObjectivePanel({
  open, onOpenChange, objective, savedLinks, defaultFunction, manageable, options, people, onSaved,
}: {
  manageable: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  objective: Objective | null;
  savedLinks: SavedLink[];
  defaultFunction: string;
  options: Record<ObjectiveLinkType, Option[]> | undefined;
  people: Person[];
  onSaved: () => void;
}) {
  const [form, setForm] = useState(emptyForm(defaultFunction));
  const [links, setLinks] = useState<ObjectiveLink[]>([]);
  const [linkType, setLinkType] = useState<ObjectiveLinkType>("project");
  const [linkId, setLinkId] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    setLinkId("");
    if (objective) {
      setForm({
        bureau_function: objective.bureau_function, title: objective.title, specific: objective.specific,
        measurable: objective.measurable, achievable: objective.achievable, relevant: objective.relevant,
        due_date: objective.due_date ?? "", status: objective.status,
        progress_percent: String(objective.progress_percent), owner_id: objective.owner_id ?? "",
      });
      setLinks(savedLinks.map((l) => ({ entity_type: l.entity_type, entity_id: l.entity_id })));
    } else {
      setForm(emptyForm(defaultFunction));
      setLinks([]);
    }
    // Le formulaire est rechargé à chaque ouverture, pas à chaque rafraîchissement de la liste.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, objective?.id]);

  const titleOf = (l: ObjectiveLink) => (options?.[l.entity_type as ObjectiveLinkType] ?? []).find((o) => o.id === l.entity_id)?.title ?? "Fiche reliée";
  const addLink = () => {
    if (!linkId || links.some((l) => l.entity_type === linkType && l.entity_id === linkId)) return;
    setLinks([...links, { entity_type: linkType, entity_id: linkId }]);
    setLinkId("");
  };

  const save = async () => {
    const title = form.title.trim();
    if (title.length < 3) { toast.error("Donnez un titre d'au moins 3 caractères à l'objectif."); return; }
    setSaving(true);
    const row = {
      bureau_function: form.bureau_function, title,
      specific: form.specific.trim(), measurable: form.measurable.trim(),
      achievable: form.achievable.trim(), relevant: form.relevant.trim(),
      due_date: form.due_date || null, status: form.status,
      progress_percent: objectiveProgress(form.status, Number(form.progress_percent)),
      owner_id: form.owner_id || null,
    };
    let id = objective?.id ?? null;
    if (id) {
      const { data, error } = await supabase.from("bureau_objectives").update(row).eq("id", id).select("id");
      if (error || !data?.length) { setSaving(false); toast.error(explainObjectiveError(error)); return; }
    } else {
      const { data, error } = await supabase.from("bureau_objectives").insert(row).select("id").single();
      if (error || !data) { setSaving(false); toast.error(explainObjectiveError(error)); return; }
      id = data.id;
    }
    const { toAdd, toRemove } = diffObjectiveLinks(savedLinks, links);
    let linkError = false;
    if (toRemove.length) {
      const res = await supabase.from("bureau_objective_links").delete().in("id", toRemove.map((l) => l.id));
      if (res.error) linkError = true;
    }
    if (toAdd.length) {
      const objectiveId = id;
      const res = await supabase.from("bureau_objective_links").insert(toAdd.map((l) => ({ ...l, objective_id: objectiveId })));
      if (res.error) linkError = true;
    }
    setSaving(false);
    onSaved();
    if (linkError) { toast.error("L'objectif est enregistré, mais ses liens n'ont pas tous pu l'être. Réessayez dans un instant."); return; }
    toast.success(form.status === "TO_CONFIRM" && objective?.status !== "TO_CONFIRM"
      ? "Objectif déclaré réalisé : les autres membres du Bureau sont prévenus pour le confirmer."
      : "Objectif enregistré.");
    onOpenChange(false);
  };

  const remove = async () => {
    if (!objective) return;
    setSaving(true);
    const { data, error } = await supabase.from("bureau_objectives").delete().eq("id", objective.id).select("id");
    setSaving(false);
    if (error || !data?.length) { toast.error(explainObjectiveError(error)); return; }
    onSaved();
    toast.success("Objectif supprimé.");
    onOpenChange(false);
  };

  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
  const readOnly = objective ? !canManageObjective(manageable, objective.bureau_function) : false;
  const functionChoices = OBJECTIVE_FUNCTIONS.filter(([k]) => canManageObjective(manageable, k) || k === form.bureau_function);

  return (
    <SidePanel
      open={open}
      onOpenChange={onOpenChange}
      title={readOnly ? "Objectif" : objective ? "Modifier l'objectif" : "Nouvel objectif"}
      description={readOnly
        ? `Cet objectif est tenu par la fonction « ${OBJECTIVE_FUNCTION_LABEL[form.bureau_function] ?? form.bureau_function} » : vous pouvez le consulter.`
        : "Un objectif SMART se précise pas à pas : seul le titre est obligatoire."}
    >
      <fieldset disabled={readOnly} className="min-w-0 space-y-4">
        <div>
          <Label htmlFor="bo-fn">Fonction</Label>
          <select id="bo-fn" className={selectCls} value={form.bureau_function} onChange={(e) => set({ bureau_function: e.target.value })}>
            {functionChoices.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="bo-title">Titre de l'objectif</Label>
          <Input id="bo-title" maxLength={160} value={form.title} onChange={(e) => set({ title: e.target.value })} />
        </div>

        {SMART_CRITERIA.map((c) => (
          <div key={c.key}>
            <Label htmlFor={`bo-${c.key}`}>
              <span className="mr-2 inline-flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground" aria-hidden>{c.letter}</span>
              {c.label}
            </Label>
            <p id={`bo-${c.key}-hint`} className="mb-1 text-xs text-muted-foreground">{c.question}</p>
            {c.key === "due_date" ? (
              <Input id="bo-due_date" type="date" aria-describedby="bo-due_date-hint" value={form.due_date} onChange={(e) => set({ due_date: e.target.value })} />
            ) : (
              <Textarea id={`bo-${c.key}`} rows={2} maxLength={1000} aria-describedby={`bo-${c.key}-hint`} value={form[c.key]} onChange={(e) => set({ [c.key]: e.target.value })} />
            )}
          </div>
        ))}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <Label htmlFor="bo-status">État</Label>
            <select id="bo-status" className={selectCls} aria-describedby="bo-status-hint" value={form.status} onChange={(e) => set({ status: e.target.value })}>
              {selectableObjectiveStatuses(objective?.status ?? "TODO").map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <div className="min-w-0">
            <Label htmlFor="bo-progress">Avancement (%)</Label>
            <Input id="bo-progress" type="number" min={0} max={100} step={5} value={form.progress_percent} onChange={(e) => set({ progress_percent: e.target.value })} />
          </div>
        </div>
        <p id="bo-status-hint" className="text-xs text-muted-foreground">
          Quand l'objectif est réalisé, choisissez « Réalisé — à faire confirmer » : il devient « atteint » dès qu'un autre membre du Bureau le confirme.
        </p>
        <div>
          <Label htmlFor="bo-owner">Responsable (facultatif)</Label>
          <select id="bo-owner" className={selectCls} value={form.owner_id} onChange={(e) => set({ owner_id: e.target.value })}>
            <option value="">Aucun responsable désigné</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

        <fieldset className="rounded-md border border-border p-3">
          <legend className="px-1 text-sm font-medium">Relier à (facultatif)</legend>
          {links.length > 0 ? (
            <ul className="mb-3 space-y-1 text-sm">
              {links.map((l) => (
                <li key={`${l.entity_type}:${l.entity_id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <span className="min-w-0 truncate"><span className="text-muted-foreground">{OBJECTIVE_LINK_LABEL[l.entity_type]} : </span>{titleOf(l)}</span>
                  <Button type="button" size="icon" variant="ghost" className="size-9" aria-label={`Retirer le lien ${titleOf(l)}`}
                    onClick={() => setLinks(links.filter((x) => x !== l))}>
                    <X className="size-4" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="grid gap-2 sm:grid-cols-[9rem_minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <Label htmlFor="bo-link-type" className="sr-only">Type de fiche</Label>
              <select id="bo-link-type" className={selectCls} value={linkType} onChange={(e) => { setLinkType(e.target.value as ObjectiveLinkType); setLinkId(""); }}>
                {OBJECTIVE_LINK_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            <div className="min-w-0">
              <Label htmlFor="bo-link-id" className="sr-only">Fiche à relier</Label>
              <select id="bo-link-id" className={selectCls} value={linkId} onChange={(e) => setLinkId(e.target.value)}>
                <option value="">Choisir…</option>
                {(options?.[linkType] ?? []).map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
              </select>
            </div>
            <Button type="button" variant="outline" onClick={addLink} disabled={!linkId}>Relier</Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Les fiches reliées gardent leurs propres droits d'accès.</p>
        </fieldset>

        {readOnly ? null : <Button className="w-full" onClick={save} disabled={saving}>Enregistrer</Button>}
        {objective && !readOnly ? (
          confirmDelete ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
              <span>Supprimer cet objectif ? Les fiches reliées ne sont pas touchées.</span>
              <span className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>Annuler</Button>
                <Button size="sm" variant="destructive" onClick={remove} disabled={saving}>Supprimer</Button>
              </span>
            </div>
          ) : (
            <Button className="w-full" variant="ghost" onClick={() => setConfirmDelete(true)}>Supprimer l'objectif</Button>
          )
        ) : null}
      </fieldset>
    </SidePanel>
  );
}
