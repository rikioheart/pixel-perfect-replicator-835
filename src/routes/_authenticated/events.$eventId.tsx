import { DetailHeader } from "@/components/DetailHeader";
import { ENTITY_ICON } from "@/lib/entity-icons";
import { EmptyState } from "@/components/EmptyState";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLinks } from "@/components/ExternalLinks";
import { PlaceInfo, WeatherHint } from "@/components/PlaceInfo";
import { LinkedMairies } from "@/components/LinkedMairies";
import { EntityLinks } from "@/components/EntityLinks";
import { ScheduleEditor } from "@/components/ScheduleEditor";
import { AddToAgenda } from "@/components/AddToAgenda";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CalendarRange, MapPin, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Comments } from "@/components/Comments";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { LoadingState } from "@/components/LoadingState";
import { useState } from "react";
import { RegistrationWizard } from "@/components/RegistrationWizard";
import { ExperienceSections, SpotsBadge, useSpots } from "@/components/ExperienceBits";
import { humanizeError } from "@/lib/user-messages";
import { REGISTRATION_STATUS_LABEL, isActiveRegistration } from "@/lib/registrations";
import { RegistrationsQueue } from "@/components/RegistrationsQueue";
import { CancelTargetDialog, CancelledNotice, useCanManageRegistrations } from "@/components/CancelTargetDialog";
import { ProjectEquipment } from "@/components/ProjectEquipment";
import { refreshRegistrations } from "@/lib/registration-cache";

export const Route = createFileRoute("/_authenticated/events/$eventId")({
  head: () => ({
    meta: [
      { title: "Fiche événement — La Voix du Chien" },
      {
        name: "description",
        content: "Détail d'un événement de l'association : dates, lieu, participants et inscription.",
      },
      { property: "og:title", content: "Fiche événement — La Voix du Chien" },
      {
        property: "og:description",
        content: "Dates, lieu et inscriptions pour cet événement de l'association.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EventDetailPage,
  errorComponent: ({ error }) => (
    <AppShell title="Événement">
      <p role="alert" className="text-sm text-destructive">
        {humanizeError(error, "Cette page n'a pas pu s'afficher. Réessayez dans un instant.")}
      </p>
    </AppShell>
  ),
  notFoundComponent: () => (
    <AppShell title="Événement">
      <p className="text-sm text-muted-foreground">Cet événement est introuvable : il a peut-être été retiré, ou il ne vous est pas accessible.</p>
    </AppShell>
  ),
});

function formatDate(value: string | null) {
  if (!value) return "à définir";
  return new Date(value).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
}

function EventDetailPage() {
  const { eventId } = Route.useParams();
  const { user, isBureau } = useAuth();
  const queryClient = useQueryClient();

  const { data: event, isLoading } = useQuery({
    queryKey: ["event", eventId],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").eq("id", eventId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: participations = [] } = useQuery({
    queryKey: ["event-participations", eventId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("participations")
        .select("id,user_id,role,registration_status")
        .eq("event_id", eventId);
      if (error) throw error;
      return data;
    },
  });

  const mine = participations.find((p) => p.user_id === user?.id && isActiveRegistration(p.registration_status));
  const shownParticipants = participations.filter((p) => p.registration_status !== "CANCELLED" && p.registration_status !== "REJECTED");
  const canManage = useCanManageRegistrations({ eventId });
  const [wizard, setWizard] = useState(false);
  const { data: spots } = useSpots({ eventId });

  const toggle = useMutation({
    mutationFn: async () => {
      if (mine) {
        const { error } = await supabase.from("participations").update({ registration_status: "CANCELLED" }).eq("id", mine.id)
          .in("registration_status", ["PENDING", "CONFIRMED", "WAITLIST"]).select("id").single();
        if (error) throw error;
        return;
      }
      setWizard(true);
    },
    onSuccess: () => {
      if (mine) toast.success("Votre inscription est annulée.");
      void refreshRegistrations(queryClient);
    },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  if (isLoading) {
    return (
      <AppShell title="Événement">
        <LoadingState rows={4} />
      </AppShell>
    );
  }

  if (!event) {
    return (
      <AppShell title="Événement">
        <p className="text-sm text-muted-foreground">Cet événement est introuvable : il a peut-être été retiré, ou il ne vous est pas accessible.</p>
      </AppShell>
    );
  }

  const summary = (event.financial_summary ?? {}) as Record<string, unknown>;

  return (
    <AppShell
      title={event.title}
      subtitle={event.event_type.replace("_", " ")}
      actions={
        <>
          <ShareLinkButton entityType="event" entityId={eventId} defaultLabel={event.title} />
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/events">
              <ArrowLeft className="size-4" /> Retour
            </Link>
          </Button>
        </>
      }
    >
      {event.status === "CANCELLED" ? <CancelledNotice reason={event.cancellation_reason} /> : null}
      <DetailHeader kind="event" label="Événement" badges={<><Badge variant="outline">{event.status === "CANCELLED" ? "Annulé" : "Événement"}</Badge>{mine ? <Badge>{REGISTRATION_STATUS_LABEL[mine.registration_status] ?? mine.registration_status}</Badge> : null}</>} meta={`${formatDate(event.start_date)} · ${event.location || "Lieu à définir"}`} />
      <RegistrationWizard open={wizard} onOpenChange={setWizard} target={{ eventId, title: event.title, dogPolicy: event.dog_policy, maxDogs: event.max_dogs, full: Boolean(spots?.full), waitlist: Boolean(spots?.waitlist) }} />
      <Tabs defaultValue="actions" className="mt-6">
        <TabsList className="mb-4 flex h-auto flex-wrap justify-start">
          <TabsTrigger value="actions"><ENTITY_ICON.task className="mr-2 size-4" aria-hidden />Participation & organisation</TabsTrigger>
          <TabsTrigger value="programme"><ENTITY_ICON.guide className="mr-2 size-4" aria-hidden />Programme & ressources</TabsTrigger>
          <TabsTrigger value="echanges"><ENTITY_ICON.discussion className="mr-2 size-4" aria-hidden />Échanges</TabsTrigger>
        </TabsList>
        <TabsContent value="actions" className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Informations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {event.description ? <p className="text-muted-foreground">{event.description}</p> : null}
            <p className="flex items-center gap-2">
              <CalendarRange className="size-4 text-muted-foreground" /> Du {formatDate(event.start_date)} au{" "}
              {formatDate(event.end_date)}
            </p>
            <PlaceInfo location={event.location} address={event.address} />
            <WeatherHint place={event.address || event.location} date={event.start_date} />
            {event.start_date && event.status !== "CANCELLED" ? <AddToAgenda item={{ uid: `event-${event.id}`, title: event.title, start: event.start_date, end: event.end_date, location: [event.location, event.address].filter(Boolean).join(", ") || null, description: event.description, url: `${window.location.origin}/events/${event.id}` }} /> : null}
            {mine ? <Badge>{REGISTRATION_STATUS_LABEL[mine.registration_status] ?? mine.registration_status}</Badge> : null}
            <SpotsBadge spots={spots} />
            {event.status !== "CANCELLED" ? (
              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant={mine ? "outline" : "default"} onClick={() => toggle.mutate()} disabled={toggle.isPending || (!mine && spots?.full && !spots.waitlist)}>
                  {mine ? "Annuler ma participation" : spots?.full ? (spots.waitlist ? "Rejoindre la liste d'attente" : "Complet") : "Je participe"}
                </Button>
                {canManage ? <div className="w-auto"><CancelTargetDialog eventId={eventId} title={event.title} /></div> : null}
              </div>
            ) : null}
            {event.requires_validation && event.status !== "CANCELLED" ? <p className="text-xs text-muted-foreground">Chaque inscription est validée par l'organisateur ou le Bureau.</p> : null}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="size-4" /> Participants ({shownParticipants.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              {shownParticipants.length === 0 ? (
                <EmptyState art="none" title="Pas encore de participation" message="Vous pouvez rejoindre l’événement avec « Je participe »." />
              ) : (
                shownParticipants.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{p.user_id === user?.id ? "Moi" : "Participant·e"}</span>
                    <Badge variant="outline">{REGISTRATION_STATUS_LABEL[p.registration_status] ?? p.registration_status}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {isBureau ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Synthèse financière</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                {Object.keys(summary).length === 0 ? (
                  <p className="text-muted-foreground">
                    Aucune donnée financière saisie pour cet événement.
                  </p>
                ) : (
                  Object.entries(summary).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-2">
                      <span className="text-muted-foreground">{key}</span>
                      <span>{String(value)}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      {event.status !== "CANCELLED" ? <div className="mt-4"><ScheduleEditor kind="event" id={eventId} start={event.start_date} end={event.end_date} location={event.location} address={event.address} /></div> : null}
      <EntityLinks kind="event" id={eventId} />
      {canManage ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <RegistrationsQueue eventId={eventId} hideWhenEmpty />
          <ProjectEquipment eventId={eventId} title="Matériel de l'événement" />
        </div>
      ) : null}
        </TabsContent>
        <TabsContent value="programme" className="space-y-4">
      {event.image_url ? (
        <img
          src={event.image_url}
          alt={`Illustration de l'événement ${event.title}`}
          className="mb-4 h-48 w-full rounded-lg object-cover sm:h-64"
        />
      ) : null}


          <ExperienceSections item={event} />
          <div className="panel p-4"><LinkedMairies type="event" id={eventId} /></div>
          <ExternalLinks contextType="EVENT" contextId={eventId} />
        </TabsContent>
        <TabsContent value="echanges">
          <Comments
            entityType="event"
            entityId={eventId}
            entityTitle={event.title}
            participants={shownParticipants.map((p) => p.user_id)}
            linkUrl={`/events/${eventId}`}
          />
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
