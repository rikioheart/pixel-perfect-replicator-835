import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { AppShell } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { memberFullName } from "@/lib/members";
import {
  AUDIT_CATEGORIES,
  SOURCE_LABEL,
  auditCategory,
  auditLabel,
  type UnifiedSource,
} from "@/lib/audit-categories";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  head: () => ({
    meta: [
      { title: "Historique unifié — La Voix du Chien" },
      {
        name: "description",
        content:
          "Traçabilité complète des actions du cockpit : créations, modifications, suppressions, rattachements et habilitations.",
      },
      { property: "og:title", content: "Historique unifié — La Voix du Chien" },
      {
        property: "og:description",
        content: "Historique horodaté, filtrable et paginé des actions réalisées dans le cockpit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuditPage,
});

// Catégories et libellés partagés (src/lib/audit-categories.ts), fondés sur les actions réellement journalisées.
const CATEGORY_OF_ACTION = (action: string) => auditCategory(action);
const CATEGORY_LABEL: Record<string, string> = AUDIT_CATEGORIES;

const PAGE_SIZE = 20;

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type LogRow = {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  old_values: unknown;
  new_values: unknown;
  metadata: unknown;
  created_at: string;
  source: UnifiedSource;
};

function AuditPage() {
  const { isBureau } = useAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [source, setSource] = useState("ALL");
  const [action, setAction] = useState("ALL");
  const [actor, setActor] = useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("ALL");
  const [chronological, setChronological] = useState(false);

  const { data: auditRows } = useQuery({
    queryKey: ["audit-logs"],
    enabled: isBureau,
    queryFn: async () =>
      (
        (
          await supabase
            .from("audit_logs")
            .select(
              "id, actor_id, action, entity_type, entity_id, old_values, new_values, metadata, created_at",
            )
            .order("created_at", { ascending: false })
            .limit(1000)
        ).data ?? []
      ).map((row) => ({ ...row, source: "AUDIT" as const })) as LogRow[],
  });

  // Imports HelloAsso : mêmes droits que leur écran (RLS ie_select) ; jamais de payload, candidats,
  // message ni identifiant externe — seulement le résultat, la date et l'auteur.
  const { data: importRows } = useQuery({
    queryKey: ["audit-integration-events"],
    enabled: isBureau,
    queryFn: async () =>
      (
        (
          await supabase
            .from("integration_events")
            .select("id, outcome, entity_type, created_by, created_at")
            .ilike("source", "helloasso%")
            .order("created_at", { ascending: false })
            .limit(500)
        ).data ?? []
      ).map(
        (e): LogRow => ({
          id: `ie-${e.id}`,
          actor_id: e.created_by,
          action: `integration.${e.outcome}`,
          entity_type: e.entity_type,
          entity_id: null,
          old_values: null,
          new_values: null,
          metadata: null,
          created_at: e.created_at,
          source: "HELLOASSO",
        }),
      ),
  });

  const logs = useMemo(() => [...(auditRows ?? []), ...(importRows ?? [])], [auditRows, importRows]);

  const { data: actors } = useQuery({
    queryKey: ["audit-actors"],
    enabled: isBureau,
    queryFn: async () =>
      (await supabase.from("profiles").select("id, display_name, first_name, last_name"))
        .data ?? [],
  });

  const { data: projects } = useQuery({
    queryKey: ["audit-projects"],
    enabled: isBureau,
    queryFn: async () => (await supabase.from("projects").select("id, title")).data ?? [],
  });

  const { data: tasks } = useQuery({
    queryKey: ["audit-tasks"],
    enabled: isBureau,
    queryFn: async () =>
      (await supabase.from("tasks").select("id, title, project_id")).data ?? [],
  });

  const actorName = (id: string | null) => {
    if (!id) return "Système";
    const found = (actors ?? []).find((a) => a.id === id);
    return found ? memberFullName(found) : "Utilisateur";
  };

  const projectTitle = (id: string | null) =>
    id ? ((projects ?? []).find((p) => p.id === id)?.title ?? null) : null;

  const taskOf = (id: string | null) =>
    id ? ((tasks ?? []).find((t) => t.id === id) ?? null) : null;

  const actionTypes = useMemo(
    () => Array.from(new Set((logs ?? []).map((l) => l.action))).sort(),
    [logs],
  );

  /** Tous les identifiants d'entités (projet ou tâche) référencés par une entrée. */
  const relatedIds = (log: LogRow): string[] => {
    const bags = [log.metadata, log.new_values, log.old_values] as Array<
      Record<string, unknown> | null
    >;
    const ids = new Set<string>();
    if (log.entity_id) ids.add(log.entity_id);
    for (const bag of bags) {
      if (!bag || typeof bag !== "object") continue;
      for (const key of ["project_id", "parent_project_id", "task_id", "target_id", "source_id"]) {
        const value = (bag as Record<string, unknown>)[key];
        if (typeof value === "string") ids.add(value);
      }
    }
    return Array.from(ids);
  };

  /** Entité principale de l'entrée, pour la navigation directe. */
  const entityRefOf = (log: LogRow) => {
    for (const id of relatedIds(log)) {
      const task = taskOf(id);
      if (task) return { value: `T:${id}`, label: task.title, kind: "task" as const, id };
      const title = projectTitle(id);
      if (title) return { value: `P:${id}`, label: title, kind: "project" as const, id };
    }
    return null;
  };

  const contextOf = (log: LogRow) => {
    const meta = (log.metadata ?? {}) as Record<string, unknown>;
    const next = (log.new_values ?? {}) as Record<string, unknown>;
    const prev = (log.old_values ?? {}) as Record<string, unknown>;
    const summary =
      (typeof meta["summary"] === "string" && meta["summary"]) ||
      (typeof meta["title"] === "string" && meta["title"]) ||
      (typeof next["title"] === "string" && (next["title"] as string)) ||
      (typeof prev["title"] === "string" && (prev["title"] as string)) ||
      null;
    const parts: string[] = [];
    const linkedProject = projectTitle(log.entity_id);
    if (linkedProject) parts.push(`Projet : ${linkedProject}`);
    const linkedTask = taskOf(log.entity_id);
    if (linkedTask) parts.push(`Tâche : ${linkedTask.title}`);
    if (typeof next["status"] === "string")
      parts.push(
        `Statut : ${typeof prev["status"] === "string" ? `${prev["status"]} → ` : ""}${next["status"]}`,
      );
    if (typeof next["parent_project_id"] === "string")
      parts.push(`Lien vers : ${projectTitle(next["parent_project_id"] as string) ?? "projet"}`);
    if (typeof next["task_id"] === "string") parts.push("Lien de tâche");
    return { summary: summary as string | null, context: parts };
  };

  /** Identifiants acceptés pour le filtre entité sélectionné. */
  const entityScope = useMemo(() => {
    if (entity === "ALL") return null;
    const [kind, id] = [entity.slice(0, 1), entity.slice(2)];
    if (kind === "T") return new Set([id]);
    const childTaskIds = (tasks ?? []).filter((t) => t.project_id === id).map((t) => t.id);
    return new Set([id, ...childTaskIds]);
  }, [entity, tasks]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const fromTime = from ? new Date(`${from}T00:00:00`).getTime() : null;
    const toTime = to ? new Date(`${to}T23:59:59`).getTime() : null;
    const rows = (logs ?? []).filter((log) => {
      if (source !== "ALL" && log.source !== source) return false;
      if (category !== "ALL" && CATEGORY_OF_ACTION(log.action) !== category) return false;
      if (action !== "ALL" && log.action !== action) return false;
      if (actor !== "ALL" && (log.actor_id ?? "SYSTEM") !== actor) return false;
      if (entityScope && !relatedIds(log).some((id) => entityScope.has(id))) return false;
      const time = new Date(log.created_at).getTime();
      if (fromTime && time < fromTime) return false;
      if (toTime && time > toTime) return false;
      if (!term) return true;
      const { summary, context } = contextOf(log);
      return `${auditLabel(log.action)} ${log.action} ${SOURCE_LABEL[log.source]} ${actorName(
        log.actor_id,
      )} ${summary ?? ""} ${context.join(" ")}`
        .toLowerCase()
        .includes(term);
    });
    return rows.sort((a, b) => {
      const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return chronological ? diff : -diff;
    });
  }, [
    logs,
    search,
    source,
    category,
    action,
    actor,
    from,
    to,
    actors,
    projects,
    tasks,
    entityScope,
    chronological,
  ]);

  useEffect(() => {
    setPage(1);
  }, [search, source, category, action, actor, from, to, entity, chronological]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetFilters = () => {
    setSearch("");
    setSource("ALL");
    setCategory("ALL");
    setAction("ALL");
    setActor("ALL");
    setFrom("");
    setTo("");
    setEntity("ALL");
  };

  const entityLabel =
    entity === "ALL"
      ? null
      : entity.startsWith("T:")
        ? (taskOf(entity.slice(2))?.title ?? "Tâche")
        : (projectTitle(entity.slice(2)) ?? "Projet");

  if (!isBureau) {
    return (
      <AppShell title="Historique" subtitle="Accès réservé au Bureau">
        <p className="text-sm text-muted-foreground">
          Cette page est réservée aux membres du Bureau.
        </p>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Historique unifié"
      subtitle="Journal de la plateforme et imports HelloAsso, réunis selon vos droits"
    >
      <div className="mb-4 grid gap-2 rounded-lg border border-border bg-card p-4 md:grid-cols-3 lg:grid-cols-6">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher (projet, tâche, auteur…)"
          className="lg:col-span-2"
          aria-label="Rechercher dans l'historique"
        />
        <Select value={source} onValueChange={setSource}>
          <SelectTrigger aria-label="Source">
            <SelectValue placeholder="Source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Toutes les sources</SelectItem>
            {Object.entries(SOURCE_LABEL).map(([code, label]) => (
              <SelectItem key={code} value={code}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger aria-label="Catégorie">
            <SelectValue placeholder="Catégorie" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Toutes catégories</SelectItem>
            {Object.entries(CATEGORY_LABEL).map(([code, label]) => (
              <SelectItem key={code} value={code}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger aria-label="Type d'action">
            <SelectValue placeholder="Type d'action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tous les types</SelectItem>
            {actionTypes.map((code) => (
              <SelectItem key={code} value={code}>
                {auditLabel(code)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={actor} onValueChange={setActor}>
          <SelectTrigger aria-label="Utilisateur">
            <SelectValue placeholder="Utilisateur" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tous les utilisateurs</SelectItem>
            <SelectItem value="SYSTEM">Système</SelectItem>
            {(actors ?? []).map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {memberFullName(a)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={entity} onValueChange={setEntity}>
          <SelectTrigger aria-label="Projet ou tâche">
            <SelectValue placeholder="Projet ou tâche" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value="ALL">Tous les projets et tâches</SelectItem>
            {(projects ?? []).map((p) => (
              <SelectItem key={p.id} value={`P:${p.id}`}>
                Projet · {p.title}
              </SelectItem>
            ))}
            {(tasks ?? []).map((t) => (
              <SelectItem key={t.id} value={`T:${t.id}`}>
                Tâche · {t.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-2">
          <Input type="date" aria-label="À partir du" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input type="date" aria-label="Jusqu'au" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="flex flex-wrap items-center gap-2">
          <span>
            {filtered.length} action{filtered.length > 1 ? "s" : ""} trouvée
            {filtered.length > 1 ? "s" : ""}
          </span>
          {entityLabel ? (
            <Badge variant="secondary">Chronologie : {entityLabel}</Badge>
          ) : null}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant={chronological ? "default" : "outline"}
            size="sm"
            onClick={() => setChronological((v) => !v)}
          >
            {chronological ? "Du plus ancien au plus récent" : "Du plus récent au plus ancien"}
          </Button>
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Réinitialiser les filtres
          </Button>
        </div>
      </div>

      <div className="divide-y divide-border rounded-lg border border-border bg-card">
        {pageRows.map((log) => {
          const { summary, context } = contextOf(log);
          const ref = entityRefOf(log);
          return (
            <div key={log.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {auditLabel(log.action)}
                  {summary ? <span className="text-muted-foreground"> — {summary}</span> : null}
                </p>
                {context.length > 0 ? (
                  <p className="text-xs text-muted-foreground">{context.join(" · ")}</p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  {actorName(log.actor_id)} · {formatDateTime(log.created_at)}
                </p>
                {ref ? (
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto px-0 text-xs"
                    onClick={() => {
                      setEntity(ref.value);
                      setChronological(true);
                    }}
                  >
                    Voir la chronologie {ref.kind === "task" ? "de la tâche" : "du projet"} «{" "}
                    {ref.label} »
                  </Button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1">
                <Badge variant={log.source === "HELLOASSO" ? "secondary" : "outline"}>
                  {SOURCE_LABEL[log.source]}
                </Badge>
                <Badge variant="outline">
                  {CATEGORY_LABEL[CATEGORY_OF_ACTION(log.action)] ?? log.entity_type}
                </Badge>
              </div>
            </div>
          );
        })}
        {pageRows.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Aucune action ne correspond.</p>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          disabled={safePage <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Précédent
        </Button>
        <span className="text-sm text-muted-foreground">
          Page {safePage} / {pageCount}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={safePage >= pageCount}
          onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
        >
          Suivant
        </Button>
      </div>
    </AppShell>
  );
}

export default AuditPage;
