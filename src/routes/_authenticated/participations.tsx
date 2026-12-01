import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { LoadingState } from "@/components/LoadingState";
import { EntityPeek } from "@/components/EntityPeek";
import { REGISTRATION_STATUS_LABEL } from "@/lib/registrations";
import { humanizeError } from "@/lib/user-messages";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/participations")({
  head: () => ({
    meta: [
      { title: "Mes participations — La Voix du Chien" },
      {
        name: "description",
        content: "Vos inscriptions aux activités et événements de l'association et votre présence.",
      },
      { property: "og:title", content: "Mes participations — La Voix du Chien" },
      {
        property: "og:description",
        content: "Retrouvez toutes les activités et événements auxquels vous participez.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ParticipationsPage,
});

const ROLE_LABELS: Record<string, string> = {
  PARTICIPANT: "Participant",
  VOLUNTEER: "Bénévole",
  ORGANIZER: "Organisateur",
  PROFESSIONAL: "Professionnel",
  INTERVENANT: "Intervenant",
};

function ParticipationsPage() {
  const { user } = useAuth();

  const { data: items = [], isLoading, error, refetch } = useQuery({
    queryKey: ["my-participations", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("participations")
        .select(
          "id, role, registration_status, created_at, activity_id, event_id, activities(title, date, location), events(title, start_date, location)",
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }).limit(500);
      if (error) throw error;

      return (data ?? []).map((row) => {
        const activity = row.activities as { title: string; date: string | null; location: string | null } | null;
        const event = row.events as { title: string; start_date: string | null; location: string | null } | null;
        return {
          id: row.id,
          role: row.role,
          status: row.registration_status,
          title: activity?.title ?? event?.title ?? "Inscription",
          date: activity?.date ?? event?.start_date ?? null,
          location: activity?.location ?? event?.location ?? null,
          activityId: row.activity_id,
          eventId: row.event_id,
        };
      });
    },
  });

  return (
    <AppShell
      title="Mes participations"
      subtitle="Vos inscriptions aux activités et événements, et votre présence enregistrée."
    >
      {isLoading ? (
        <LoadingState rows={4} />
      ) : error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">{humanizeError(error)}</p>
          <Button variant="outline" onClick={() => void refetch()}>Réessayer</Button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          art="resting" title="Aucune inscription pour l'instant"
          message="Inscrivez-vous à une balade, un atelier ou un événement pour les retrouver ici."
          action={
            <Link to="/activities" className="text-sm font-semibold text-primary hover:underline">
              Voir les activités
            </Link>
          }
        />
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-primary-ink"
            >
              <div>
                <EntityPeek type="participation" id={item.id}>
                  <span className="font-semibold">{item.title}</span>
                </EntityPeek>
                <p className="text-xs text-muted-foreground">
                  {ROLE_LABELS[item.role] ?? item.role}
                  {item.date ? ` · ${new Date(item.date).toLocaleDateString("fr-FR")}` : ""}
                  {item.location ? ` · ${item.location}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                  {REGISTRATION_STATUS_LABEL[item.status] ?? item.status}
                </span>
                {item.eventId ? <Link to="/events/$eventId" params={{ eventId: item.eventId }} className="text-xs font-semibold text-primary hover:underline">Ouvrir</Link>
                  : item.activityId ? <Link to="/activities/$activityId" params={{ activityId: item.activityId }} className="text-xs font-semibold text-primary hover:underline">Ouvrir</Link> : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
