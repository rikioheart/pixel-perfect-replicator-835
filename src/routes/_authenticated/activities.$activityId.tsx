import { DetailHeader } from "@/components/DetailHeader";
import { ENTITY_ICON } from "@/lib/entity-icons";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useState } from "react";
import { ExternalLinks } from "@/components/ExternalLinks";
import { PlaceInfo, WeatherHint } from "@/components/PlaceInfo";
import { LinkedMairies } from "@/components/LinkedMairies";
import { EntityLinks } from "@/components/EntityLinks";
import { ActivityTeam } from "@/components/ActivityTeam";
import { ScheduleEditor } from "@/components/ScheduleEditor";
import { AddToAgenda } from "@/components/AddToAgenda";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, Dog, MapPin, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/LoadingState";
import { RegistrationWizard } from "@/components/RegistrationWizard";
import { SpotsBadge, useSpots, ExperienceSections } from "@/components/ExperienceBits";
import { DOG_POLICY_LABEL } from "@/lib/pro-card";
import { useConfigOptions } from "@/lib/config-options";
import { humanizeError } from "@/lib/user-messages";
import { REGISTRATION_STATUS_LABEL, isActiveRegistration } from "@/lib/registrations";
import { RegistrationsQueue } from "@/components/RegistrationsQueue";
import { CancelTargetDialog, CancelledNotice, useCanManageRegistrations } from "@/components/CancelTargetDialog";
import { ProjectEquipment } from "@/components/ProjectEquipment";
import { refreshRegistrations } from "@/lib/registration-cache";

export const Route = createFileRoute("/_authenticated/activities/$activityId")({
  head: () => ({
    meta: [
      { title: "Fiche activité — La Voix du Chien" },
      { name: "description", content: "Détails de l'activité, places restantes et inscription du foyer et des chiens." },
      { property: "og:title", content: "Fiche activité — La Voix du Chien" },
      { property: "og:description", content: "Tout savoir avant de venir, et s'inscrire en quelques étapes." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ActivityDetail,
});

function ActivityDetail() {
  const { activityId } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const activityTypes = useConfigOptions("ACTIVITY_TYPE");
  const { data: a, isLoading } = useQuery({
    queryKey: ["activity", activityId],
    queryFn: async () => {
      const { data, error } = await supabase.from("activities").select("*").eq("id", activityId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const { data: spots } = useSpots({ activityId });
  const { data: people } = useQuery({
    queryKey: ["activity-people", a?.professional_id, a?.referent_id],
    enabled: Boolean(a),
    queryFn: async () => {
      if (!a) return { pro: null, ref: null };
      const [pro, ref] = await Promise.all([
        a.professional_id ? supabase.from("professional_public_profile").select("display_name,slug,status").eq("profile_id", a.professional_id).maybeSingle() : Promise.resolve({ data: null }),
        a.referent_id ? supabase.from("profiles").select("display_name,first_name").eq("id", a.referent_id).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      return { pro: pro.data, ref: ref.data };
    },
  });
  const { data: mine } = useQuery({
    queryKey: ["participations", user?.id, activityId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await supabase.from("participations").select("id,registration_status").eq("user_id", user.id).eq("activity_id", activityId)
        .in("registration_status", ["PENDING", "CONFIRMED", "WAITLIST", "ATTENDED", "VALIDATED"]).order("registered_at", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const cancel = useMutation({
    mutationFn: async () => {
      if (!mine || !isActiveRegistration(mine.registration_status)) throw new Error("Cette inscription n’est plus annulable.");
      const { error } = await supabase.from("participations").update({ registration_status: "CANCELLED" }).eq("id", mine.id)
        .in("registration_status", ["PENDING", "CONFIRMED", "WAITLIST"]).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Votre inscription est annulée."); void refreshRegistrations(qc); },
    onError: (e: Error) => toast.error(humanizeError(e)),
  });

  const canManage = useCanManageRegistrations({ activityId });
  if (isLoading) return <AppShell title="Activité"><LoadingState rows={4} /></AppShell>;
  if (!a) return <AppShell title="Activité"><p className="text-sm text-muted-foreground">Activité introuvable.</p></AppShell>;

  const date = a.date ? new Date(a.date) : null;
  return (
    <AppShell
      title={a.title}
      subtitle={activityTypes.labelOf(a.type)}
      actions={<Button asChild variant="outline" size="sm" className="gap-2"><Link to="/activities"><ArrowLeft className="size-4" aria-hidden /> Retour</Link></Button>}
    >
      {a.status === "CANCELLED" ? <CancelledNotice reason={a.cancellation_reason} /> : null}
      <RegistrationWizard open={open} onOpenChange={setOpen} target={{ activityId, title: a.title, dogPolicy: a.dog_policy, maxDogs: a.max_dogs, full: Boolean(spots?.full), waitlist: Boolean(spots?.waitlist) }} />
      <DetailHeader kind="activity" label="Activité" badges={<Badge variant="outline">{mine ? REGISTRATION_STATUS_LABEL[mine.registration_status] ?? mine.registration_status : a.status === "CANCELLED" ? "Annulée" : activityTypes.labelOf(a.type)}</Badge>} meta={date ? date.toLocaleDateString("fr-FR", {dateStyle:"long"}) : "Date à définir"} />
      <Tabs defaultValue="actions"><TabsList className="mb-4 flex h-auto flex-wrap justify-start">
        <TabsTrigger value="actions"><ENTITY_ICON.task className="mr-2 size-4" aria-hidden />Participation & organisation</TabsTrigger>
        <TabsTrigger value="programme"><ENTITY_ICON.guide className="mr-2 size-4" aria-hidden />Programme & ressources</TabsTrigger>
      </TabsList><TabsContent value="actions" className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="panel space-y-3 p-5 text-sm">
            <p className="flex items-center gap-2"><CalendarDays className="size-4 text-muted-foreground" aria-hidden />
              {date ? `${date.toLocaleDateString("fr-FR", { dateStyle: "full" })} à ${date.toLocaleTimeString("fr-FR", { timeStyle: "short" })}` : "Date à définir"}
            </p>
            <PlaceInfo location={a.location} address={a.address} />
            <WeatherHint place={a.address || a.location} date={a.date} />
            {a.date && a.status !== "CANCELLED" ? <AddToAgenda item={{ uid: `activity-${a.id}`, title: a.title, start: a.date, location: [a.location, a.address].filter(Boolean).join(", ") || null, description: a.description, url: `${window.location.origin}/activities/${a.id}` }} /> : null}
            <p className="flex items-center gap-2"><Dog className="size-4 text-muted-foreground" aria-hidden /> {DOG_POLICY_LABEL[a.dog_policy]}{a.max_dogs ? ` (${a.max_dogs} max.)` : ""}</p>
            <p><span className="font-medium">{Number(a.price_member).toFixed(2)} €</span> adhérent · {Number(a.price_public).toFixed(2)} € public</p>
            {people?.pro ? (
              <p>Professionnel : {people.pro.status === "ACTIVE"
                ? <Link to="/professionnels/$slug" params={{ slug: people.pro.slug }} className="underline">{people.pro.display_name}</Link>
                : people.pro.display_name}</p>
            ) : null}
          </div>
        </div>
        <aside className="panel h-fit space-y-3 p-5">
          <p className="flex items-center gap-2 text-sm"><Users className="size-4" aria-hidden /> Places</p>
          <SpotsBadge spots={spots} />
          {mine ? (
            <>
              <Badge>{REGISTRATION_STATUS_LABEL[mine.registration_status] ?? mine.registration_status}</Badge>
              {isActiveRegistration(mine.registration_status) && a.status !== "CANCELLED" ? (
                <Button variant="outline" className="w-full" onClick={() => cancel.mutate()} disabled={cancel.isPending}>Annuler mon inscription</Button>
              ) : null}
            </>
          ) : (
            a.status === "CANCELLED" ? null : <Button className="w-full" onClick={() => setOpen(true)} disabled={spots?.full && !spots.waitlist}>
              {spots?.full ? (spots.waitlist ? "Rejoindre la liste d'attente" : "Complet") : "Je participe"}
            </Button>
          )}
          {a.requires_validation && a.status !== "CANCELLED" ? <p className="text-xs text-muted-foreground">Chaque inscription est validée par le référent ou le Bureau.</p> : null}
          {canManage && a.status !== "CANCELLED" ? <CancelTargetDialog activityId={activityId} title={a.title} /> : null}
        </aside>
      </div>
      {a.status !== "CANCELLED" ? <div className="mt-4"><ScheduleEditor kind="activity" id={activityId} start={a.date} location={a.location} address={a.address} /></div> : null}
      <EntityLinks kind="activity" id={activityId} />
      <ActivityTeam activityId={activityId} />
      {canManage ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <RegistrationsQueue activityId={activityId} hideWhenEmpty />
          <ProjectEquipment activityId={activityId} title="Matériel de l'activité" />
        </div>
      ) : null}
      </TabsContent><TabsContent value="programme" className="space-y-4">
      {a.image_url ? <img src={a.image_url} alt={`Illustration de ${a.title}`} className="mb-4 h-48 w-full rounded-lg object-cover sm:h-64" /> : null}
        {a.description ? <p className="text-sm">{a.description}</p> : null}
        <ExperienceSections item={a} />
      <div className="panel mt-6 p-4"><LinkedMairies type="activity" id={activityId} /></div>
      <div className="mt-6"><ExternalLinks contextType="ACTIVITY" contextId={activityId} /></div>
      </TabsContent></Tabs>
    </AppShell>
  );
}
