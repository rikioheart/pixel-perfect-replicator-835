import { CalendarFeedCard } from "@/components/CalendarFeedCard";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  CalendarRange, Sparkle, PartyPopper, GraduationCap, ListChecks, FolderKanban,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { EntityPeek, type PeekType } from "@/components/EntityPeek";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { InlineLoading } from "@/components/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { calendarDay, isCalendarTaskActive, moveCalendarMonth } from "@/lib/calendar-dates";
import { humanizeError } from "@/lib/user-messages";
import { duplicateEventIds } from "@/lib/entity-links";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({
    meta: [
      { title: "Calendrier associatif — La Voix du Chien" },
      { name: "description", content: "Activités, événements, formations, projets et échéances dans un seul calendrier." },
      { property: "og:title", content: "Calendrier associatif — La Voix du Chien" },
      { property: "og:description", content: "Toute la vie de l'association, jour après jour, au même endroit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CalendarPage,
});

// Réservations du terrain retirées de la plateforme (page conservée hors navigation).
type Kind = "ACTIVITY" | "EVENT" | "FORMATION" | "TASK" | "PROJECT";
type View = "list" | "week" | "month";

const KINDS: Record<Kind, { label: string; icon: typeof CalendarRange; peek?: PeekType }> = {
  ACTIVITY: { label: "Activités", icon: Sparkle, peek: "activity" },
  EVENT: { label: "Événements", icon: PartyPopper, peek: "event" },
  FORMATION: { label: "Formations", icon: GraduationCap },
  TASK: { label: "Échéances", icon: ListChecks, peek: "task" },
  PROJECT: { label: "Projets", icon: FolderKanban, peek: "project" },
};

type Item = { id: string; rawId: string; kind: Kind; title: string; date: string; detail: string; cancelled?: boolean };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Les éléments viennent de leurs tables métier (RLS appliquée) : aucune copie « calendrier ». */
function CalendarPage() {
  const { user } = useAuth();
  const [active, setActive] = useState<Record<Kind, boolean>>({
    ACTIVITY: true, EVENT: true, FORMATION: true, TASK: true, PROJECT: true,
  });
  const [view, setView] = useState<View>("list");
  const [cursor, setCursor] = useState(() => new Date());

  const { data: items = [], isLoading, error, refetch } = useQuery({
    queryKey: ["shared-calendar", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async (): Promise<Item[]> => {
      const [a, e, f, t, p] = await Promise.all([
        supabase.from("activities").select("id, title, date, location, category, status, event_id").order("date").limit(1000),
        supabase.from("events").select("id, title, start_date, location, status").order("start_date").limit(1000),
        supabase.from("formations").select("id, title, date, start_time, location").order("date").limit(1000),
        supabase.from("tasks").select("id, title, deadline, status").not("deadline", "is", null).order("deadline").limit(1000),
        supabase.from("projects").select("id, title, deadline").not("deadline", "is", null).is("archived_at", null).order("deadline").limit(1000),
      ]);
      for (const result of [a, e, f, t, p]) {
        if (result.error) throw result.error;
        if (result.data?.length === 1000) throw new Error("Le calendrier contient trop d’éléments pour être affiché intégralement.");
      }
      const out: Item[] = [];
      const add = (id: string, kind: Kind, title: string, value: string | null, detail: string, cancelled = false) => {
        const date = calendarDay(value);
        if (date) out.push({ id: `${kind}-${id}`, rawId: id, kind, title, date, detail, cancelled });
      };
      for (const x of a.data ?? []) add(x.id, "ACTIVITY", x.title, x.date, [x.category, x.location].filter(Boolean).join(" · "), x.status === "CANCELLED");
      // Une sortie reliée à son entrée d'agenda n'apparaît qu'une fois : l'événement doublon est masqué.
      const twice = duplicateEventIds(
        (a.data ?? []).map((x) => ({ event_id: x.event_id, day: calendarDay(x.date) })),
        (e.data ?? []).map((x) => ({ id: x.id, day: calendarDay(x.start_date) })),
      );
      for (const x of e.data ?? []) if (!twice.has(x.id)) add(x.id, "EVENT", x.title, x.start_date, x.location ?? "", x.status === "CANCELLED");
      for (const x of f.data ?? []) add(x.id, "FORMATION", x.title, x.date, [x.start_time, x.location].filter(Boolean).join(" · "));
      for (const x of t.data ?? []) if (isCalendarTaskActive(x.status)) add(x.id, "TASK", x.title, x.deadline, "échéance de tâche");
      for (const x of p.data ?? []) add(x.id, "PROJECT", x.title, x.deadline, "échéance de projet");
      return out.sort((x, y) => x.date.localeCompare(y.date));
    },
  });

  const visible = useMemo(() => items.filter((i) => active[i.kind]), [items, active]);
  const byDay = useMemo(() => {
    const m = new Map<string, Item[]>();
    visible.forEach((i) => m.set(i.date, [...(m.get(i.date) ?? []), i]));
    return m;
  }, [visible]);

  const days = useMemo(() => {
    if (view === "week") {
      const s = new Date(cursor); s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
      return Array.from({ length: 7 }, (_, i) => { const d = new Date(s); d.setDate(s.getDate() + i); return d; });
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const s = new Date(first); s.setDate(1 - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(s); d.setDate(s.getDate() + i); return d; });
  }, [view, cursor]);

  const move = (dir: number) => {
    const d = new Date(cursor);
    if (view === "week") { d.setDate(d.getDate() + 7 * dir); setCursor(d); }
    else setCursor(moveCalendarMonth(cursor, dir));
  };
  const today = calendarDay(new Date().toISOString()) ?? iso(new Date());
  const upcoming = [...byDay.entries()].filter(([d]) => d >= today);

  const Chip = ({ item, compact }: { item: Item; compact?: boolean }) => {
    const K = KINDS[item.kind];
    const Icon = K.icon;
    // Inside EntityPeek the trigger is already a button: render a span to avoid nested buttons.
    const Tag = "span";
    const body = (
      <Tag className={`flex w-full min-w-0 items-center gap-2 rounded-lg border bg-card text-left ${compact ? "px-1.5 py-1" : "px-4 py-3"} border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring`}>
        <Icon className="size-3.5 shrink-0 text-primary" aria-hidden />
        <span className="min-w-0">
          <span title={item.title} className={`block truncate font-semibold ${compact ? "text-xs" : "text-sm"}`}>{item.cancelled ? "Annulé — " : ""}{item.title}</span>
          {!compact && <span className="block truncate text-xs text-muted-foreground">{K.label}{item.detail ? ` · ${item.detail}` : ""}</span>}
        </span>
      </Tag>
    );
    return K.peek ? <EntityPeek type={K.peek} id={item.rawId} block>{body}</EntityPeek> : body;
  };

  return (
    <AppShell title="Calendrier associatif">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Vue" className="flex gap-1">
          {(["list", "week", "month"] as View[]).map((v) => (
            <Button key={v} size="sm" variant={view === v ? "default" : "outline"} onClick={() => setView(v)} aria-pressed={view === v}>
              {v === "list" ? "Agenda" : v === "week" ? "Semaine" : "Mois"}
            </Button>
          ))}
        </div>
        {view !== "list" && (
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" onClick={() => move(-1)} aria-label="Période précédente"><ChevronLeft className="size-4" /></Button>
            <span className="min-w-36 text-center text-sm font-semibold capitalize">
              {view === "month" ? cursor.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })
                : `Semaine du ${days[0]?.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}`}
            </span>
            <Button size="icon" variant="ghost" onClick={() => move(1)} aria-label="Période suivante"><ChevronRight className="size-4" /></Button>
          </div>
        )}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtres">
          {(Object.keys(KINDS) as Kind[]).map((k) => {
            const Icon = KINDS[k].icon;
            return (
              <Button key={k} size="sm" variant={active[k] ? "secondary" : "outline"} aria-pressed={active[k]}
                onClick={() => setActive((p) => ({ ...p, [k]: !p[k] }))}>
                <Icon className="mr-1 size-3.5" />{KINDS[k].label}
              </Button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <InlineLoading label="Chargement du calendrier…" />
      ) : error ? (
        <div className="space-y-2 py-4">
          <p role="alert" className="text-sm text-destructive">{humanizeError(error, "Le calendrier n’a pas pu être chargé.")}</p>
          <Button variant="outline" onClick={() => void refetch()}>Réessayer</Button>
        </div>
      ) : view === "list" ? (
        upcoming.length === 0 ? (
          <EmptyState art="resting" title="Rien de prévu pour l'instant" message="Dès qu'une activité, une réservation ou une échéance est planifiée, elle apparaît ici." />
        ) : (
          <div className="space-y-6">
            {upcoming.map(([date, list]) => (
              <section key={date}>
                <h2 className="font-display text-sm font-bold uppercase tracking-wide text-muted-foreground">
                  {new Date(date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </h2>
                <div className="mt-3 space-y-2">{list.map((i) => <Chip key={i.id} item={i} />)}</div>
              </section>
            ))}
          </div>
        )
      ) : (
        <div className={`grid gap-1 ${view === "month" ? "grid-cols-7" : "grid-cols-1 sm:grid-cols-7"}`}>
          {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => (
            <div key={d} className={`text-center text-xs font-semibold text-muted-foreground ${view === "week" ? "hidden sm:block" : ""}`}>{d}</div>
          ))}
          {days.map((d) => {
            const k = iso(d);
            const list = byDay.get(k) ?? [];
            const out = view === "month" && d.getMonth() !== cursor.getMonth();
            return (
              <div key={k} className={`min-h-20 min-w-0 overflow-hidden rounded-lg border border-border p-1 ${out ? "bg-muted/40" : ""} ${k === today ? "ring-2 ring-primary" : ""}`}>
                <p className={`mb-1 text-xs font-semibold ${out ? "text-muted-foreground" : ""}`} aria-current={k === today ? "date" : undefined}>{view === "week" ? d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }) : d.getDate()}</p>
                <div className="space-y-1">
                  {list.slice(0, view === "month" ? 3 : 20).map((i) => <Chip key={i.id} item={i} compact />)}
                  {view === "month" && list.length > 3 && <p className="text-xs text-muted-foreground">+{list.length - 3}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    <CalendarFeedCard />
    </AppShell>
  );
}
