import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PROFILE_COLUMNS, withContacts } from "@/lib/profile-columns";
import { useAuth } from "@/hooks/useAuth";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, PROJECT_ROLE_LABEL, TASK_STATUS_LABEL } from "@/lib/domain";
import {
  MEMBERSHIP_STATUS_LABEL,
  MEMBERSHIP_TYPE_LABEL,
  MEMBER_FUNCTION_LABEL,
  memberFullName,
} from "@/lib/members";
import { MemberForm } from "@/components/MemberForm";
import { memberFormSchema, type MemberFormValues } from "@/lib/member-schema";
import { updateMember } from "@/lib/members.functions";
import { LoadingState } from "@/components/LoadingState";
import { BureauCloseAccountCard } from "@/components/BureauCloseAccountCard";
import { useSensitiveRights } from "@/lib/permissions";
import { humanizeError, couldNot } from "@/lib/user-messages";

export const Route = createFileRoute("/_authenticated/members/$memberId")({
  head: () => ({
    meta: [
      { title: "Fiche adhérent — La Voix du Chien" },
      {
        name: "description",
        content:
          "Fiche détaillée d'un adhérent : coordonnées, statut d'adhésion, fonctions associatives, projets et tâches.",
      },
      { property: "og:title", content: "Fiche adhérent — La Voix du Chien" },
      {
        property: "og:description",
        content: "Coordonnées, engagement et historique d'un membre de La Voix du Chien.",
      },
    ],
  }),
  component: MemberDetailPage,
});

function MemberDetailPage() {
  const { memberId } = Route.useParams();
  const { isBureau, user } = useAuth();
  const rights = useSensitiveRights();
  const queryClient = useQueryClient();

  const { data: member, isLoading } = useQuery({
    queryKey: ["member", memberId],
    queryFn: async () =>
      { const r = (await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", memberId).maybeSingle()).data as unknown as { id: string } | null; return r ? ((await withContacts([r]))[0] as any) : null; },
  });

  const { data: functions } = useQuery({
    queryKey: ["member-functions", memberId],
    queryFn: async () =>
      (
        await supabase
          .from("member_functions")
          .select("*")
          .eq("user_id", memberId)
          .order("start_date", { ascending: false })
      ).data ?? [],
  });

  const { data: memberships } = useQuery({
    queryKey: ["member-projects", memberId],
    queryFn: async () =>
      (
        await supabase
          .from("project_members")
          .select("id, project_role, participation_status, projects(id, title, status)")
          .eq("user_id", memberId)
      ).data ?? [],
  });

  const { data: tasks } = useQuery({
    queryKey: ["member-tasks", memberId],
    queryFn: async () =>
      (
        await supabase
          .from("tasks")
          .select("id, title, status, deadline")
          .eq("assigned_user_id", memberId)
          .order("created_at", { ascending: false })
          .limit(20)
      ).data ?? [],
  });

  if (isLoading) {
    return (
      <AppShell title="Fiche adhérent">
        <LoadingState rows={4} />
      </AppShell>
    );
  }

  if (!member) {
    return (
      <AppShell title="Fiche adhérent">
        <p className="text-sm text-muted-foreground">Adhérent introuvable ou non visible.</p>
        <Button asChild variant="ghost" size="sm" className="mt-4 gap-2">
          <Link to="/members">
            <ArrowLeft className="size-4" /> Retour à la liste
          </Link>
        </Button>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={memberFullName(member)}
      subtitle={`${MEMBERSHIP_TYPE_LABEL[member.membership_type] ?? member.membership_type} · ${
        MEMBERSHIP_STATUS_LABEL[member.membership_status] ?? member.membership_status
      }`}
      actions={
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link to="/members">
            <ArrowLeft className="size-4" /> Adhérents
          </Link>
        </Button>
      }
    >
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="panel space-y-3 p-5 lg:col-span-1">
          <h2 className="text-lg">Coordonnées</h2>
          <InfoRow label="E-mail" value={member.email} />
          <InfoRow label="Téléphone" value={member.phone} />
          <InfoRow label="Ville" value={member.city} />
          <InfoRow label="Département" value={member.department} />
          <InfoRow label="Adhésion depuis" value={formatDate(member.membership_date ?? member.created_at)} />
          <InfoRow label="Niveau d'implication" value={member.involvement_level} />
          <InfoRow
            label="Visibilité annuaire"
            value={member.public_visibility ? "Publique" : "Privée"}
          />
          {member.bio ? (
            <div className="pt-2">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Présentation</p>
              <p className="mt-1 text-sm leading-relaxed">{member.bio}</p>
            </div>
          ) : null}
        </div>

        <div className="space-y-5 lg:col-span-2">
          {isBureau && !member.deleted_at ? (
            <BureauEditor
              member={member}
              own={member.id === user?.id}
              onSaved={() => {
                void queryClient.invalidateQueries({ queryKey: ["member", memberId] });
                void queryClient.invalidateQueries({ queryKey: ["members"] });
              }}
            />
          ) : null}
          {isBureau && rights.validateMembers && !member.deleted_at && member.id !== user?.id ? (
            <BureauCloseAccountCard memberId={member.id} memberName={memberFullName(member)} />
          ) : null}
          {member.deleted_at ? (
            <p role="status" className="rounded-md border border-border bg-muted p-3 text-sm text-muted-foreground">
              Compte clôturé le {formatDate(member.deleted_at)}. Les traces légales sont conservées sans coordonnées.
            </p>
          ) : null}

          <section className="panel p-5">
            <h2 className="mb-3 text-lg">Fonctions associatives</h2>
            {(functions ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune fonction enregistrée.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {(functions ?? []).map((fn) => (
                  <li key={fn.id} className="flex items-center justify-between gap-3">
                    <span>
                      {MEMBER_FUNCTION_LABEL[fn.function_type] ?? fn.function_type}
                      <span className="text-muted-foreground">
                        {" "}
                        — depuis {formatDate(fn.start_date)}
                      </span>
                    </span>
                    <Badge variant={fn.active ? "default" : "secondary"}>
                      {fn.active ? "Active" : "Terminée"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel p-5">
            <h2 className="mb-3 text-lg">Projets</h2>
            {(memberships ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune participation à un projet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {(memberships ?? []).map((row) => {
                  const project = row.projects as { id: string; title: string } | null;
                  return (
                    <li key={row.id} className="flex items-center justify-between gap-3">
                      {project ? (
                        <Link
                          to="/projects/$projectId"
                          params={{ projectId: project.id }}
                          className="underline-offset-2 hover:underline"
                        >
                          {project.title}
                        </Link>
                      ) : (
                        <span>Projet</span>
                      )}
                      <Badge variant="secondary">
                        {PROJECT_ROLE_LABEL[row.project_role] ?? row.project_role}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="panel p-5">
            <h2 className="mb-3 text-lg">Tâches assignées</h2>
            {(tasks ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune tâche assignée.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {(tasks ?? []).map((task) => (
                  <li key={task.id} className="flex items-center justify-between gap-3">
                    <span>{task.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {TASK_STATUS_LABEL[task.status] ?? task.status} · {formatDate(task.deadline)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="text-right">{value || "—"}</span>
    </div>
  );
}

function toFormValues(member: Record<string, unknown>): MemberFormValues {
  const parsed = memberFormSchema.safeParse({
    first_name: member['first_name'] ?? "",
    last_name: member['last_name'] ?? "",
    email: member['email'] ?? "",
    phone: member['phone'] ?? "",
    city: member['city'] ?? "",
    department: member['department'] ?? "",
    bio: member['bio'] ?? "",
    membership_type: member['membership_type'],
    membership_status: member['membership_status'],
    involvement_level: member['involvement_level'] ?? "",
    membership_date: member['membership_date'] ?? "",
    public_visibility: Boolean(member['public_visibility']),
  });
  return parsed.success
    ? parsed.data
    : {
        first_name: String(member['first_name'] ?? ""),
        last_name: String(member['last_name'] ?? ""),
        email: String(member['email'] ?? ""),
        phone: String(member['phone'] ?? ""),
        city: String(member['city'] ?? ""),
        department: String(member['department'] ?? ""),
        bio: String(member['bio'] ?? ""),
        membership_type: "PARTICULIER",
        membership_status: "PENDING",
        involvement_level: "",
        membership_date: "",
        public_visibility: Boolean(member['public_visibility']),
      };
}

function BureauEditor({
  member,
  own,
  onSaved,
}: {
  member: Record<string, unknown> & { id: string };
  own: boolean;
  onSaved: () => void;
}) {
  const save = useServerFn(updateMember);
  const [request, setRequest] = useState("");
  const [sending, setSending] = useState(false);
  const sendRequest = async () => {
    setSending(true);
    const { error } = await supabase.rpc("request_profile_change", { _profile_id: member.id, _message: request });
    setSending(false);
    if (error) { toast.error(humanizeError(error, couldNot("envoyer cette demande"))); return; }
    toast.success("Demande envoyée : la personne la reçoit dans ses alertes.");
    setRequest("");
  };

  return (
    <section className="panel space-y-4 p-5">
      <h2 className="text-lg">{own ? "Modifier ma fiche" : "Adhésion de cette personne"}</h2>
      {own ? null : (
        <div className="space-y-2 rounded-md border border-border p-3">
          <Label htmlFor="change-request">Demander une modification à la personne</Label>
          <Textarea id="change-request" rows={3} maxLength={500} value={request} onChange={(e) => setRequest(e.target.value)}
            placeholder="Exemple : pourriez-vous vérifier votre numéro de téléphone ?" />
          <Button type="button" variant="outline" size="sm" disabled={sending || request.trim().length < 5} onClick={() => void sendRequest()}>
            {sending ? "Envoi…" : "Envoyer la demande"}
          </Button>
        </div>
      )}
      <MemberForm
        key={member.id}
        lockPersonal={!own}
        initialValues={toFormValues(member)}
        submitLabel="Enregistrer"
        onSubmit={async (values) => {
          try {
            await save({ data: { ...values, id: member.id } });
            toast.success("Fiche adhérent mise à jour.");
            onSaved();
          } catch (error) {
            toast.error(humanizeError(error, couldNot("enregistrer vos changements")));
          }
        }}
      />
    </section>
  );
}
