import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { EyeOff, Flag, MessageSquare, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { canEditComment } from "@/lib/content-lifecycle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { humanizeError } from "@/lib/user-messages";
import { InlineLoading } from "@/components/LoadingState";

export type CommentEntity = "project" | "task" | "event" | "document" | "activity";

type CommentRow = {
  id: string;
  body: string;
  author_id: string;
  created_at: string;
  edited_at: string | null;
  moderation_status: "VISIBLE" | "REPORTED" | "HIDDEN";
  moderation_note: string | null;
  report_reason: string | null;
  profiles: { display_name: string | null; first_name: string | null; last_name: string | null } | null;
};

const ENTITY_LABEL: Record<CommentEntity, string> = {
  project: "le projet",
  task: "la tâche",
  event: "l'événement",
  document: "le document",
  activity: "l'activité",
};

/**
 * Fil de discussion partagé par les personnes concernées (projet, tâche,
 * événement, document). Les personnes concernées sont notifiées par la base (droits de lecture vérifiés).
 */
export function Comments({
  entityType,
  entityId,
  entityTitle,
  participants = [],
  linkUrl,
}: {
  entityType: CommentEntity;
  entityId: string;
  entityTitle?: string | null;
  participants?: (string | null | undefined)[];
  linkUrl?: string;
}) {
  const { user, isBureau } = useAuth();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const queryKey = ["comments", entityType, entityId];

  const { data: comments = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("id, body, author_id, created_at, edited_at, moderation_status, moderation_note, report_reason, profiles(display_name, first_name, last_name)")
        .eq("entity_type", entityType)
        .eq("entity_id", entityId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as CommentRow[];
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const text = body.trim();
      if (text.length < 2) throw new Error("Écrivez votre message avant d'envoyer.");
      if (!user?.id) throw new Error("Session expirée, reconnectez-vous.");
      const { error } = await supabase.from("comments").insert({
        entity_type: entityType,
        entity_id: entityId,
        author_id: user.id,
        body: text,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey }),
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const edit = useMutation({
    mutationFn: async (id: string) => {
      const text = draft.trim();
      if (text.length < 2) throw new Error("Le message est trop court.");
      const { data, error } = await supabase.from("comments").update({ body: text }).eq("id", id).select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Ce message ne peut plus être modifié.");
    },
    onSuccess: () => {
      setEditing(null);
      toast.success("Message corrigé.");
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  const [reporting, setReporting] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const report = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("report_comment", { _comment_id: id, _reason: reason.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      setReporting(null);
      setReason("");
      toast.success("Merci, le Bureau va regarder ce message.");
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  const moderate = useMutation({
    mutationFn: async ({ id, action, note }: { id: string; action: "HIDE" | "RESTORE"; note?: string }) => {
      const { error } = await supabase.rpc("moderate_comment", { _comment_id: id, _action: action, ...(note ? { _note: note } : {}) });
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: ["comments-moderation"] });
    },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  const nameOf = (row: CommentRow) =>
    row.profiles?.display_name ||
    `${row.profiles?.first_name ?? ""} ${row.profiles?.last_name ?? ""}`.trim() ||
    "Membre";

  return (
    <section className="panel space-y-4 p-4">
      <h2 className="flex items-center gap-2 text-base font-medium">
        <MessageSquare className="size-4 text-primary" /> Discussion
        <span className="text-xs font-normal text-muted-foreground">
          ({comments.length})
        </span>
      </h2>

      {isLoading ? (
        <InlineLoading label="Chargement des messages…" />
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Aucun message pour l'instant. Lancez la discussion avec l'équipe.
        </p>
      ) : (
        <ul className="space-y-3">
          {comments.map((comment) => (
            <li key={comment.id} className="rounded-md border border-border p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium">{nameOf(comment)}</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {new Date(comment.created_at).toLocaleString("fr-FR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                  {comment.author_id !== user?.id && comment.moderation_status === "VISIBLE" ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Signaler le message"
                      className="size-7"
                      onClick={() => { setReporting(comment.id); setReason(""); }}
                    >
                      <Flag className="size-3.5" />
                    </Button>
                  ) : null}
                  {isBureau && comment.moderation_status !== "HIDDEN" ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Masquer le message"
                      className="size-7"
                      onClick={() => {
                        const note = window.prompt("Pourquoi masquer ce message ? (l'auteur sera prévenu)");
                        if (note && note.trim().length >= 3) moderate.mutate({ id: comment.id, action: "HIDE", note: note.trim() });
                      }}
                    >
                      <EyeOff className="size-3.5" />
                    </Button>
                  ) : null}
                  {isBureau && comment.moderation_status !== "VISIBLE" ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Rétablir le message"
                      className="size-7"
                      onClick={() => moderate.mutate({ id: comment.id, action: "RESTORE" })}
                    >
                      <RotateCcw className="size-3.5" />
                    </Button>
                  ) : null}
                  {canEditComment(user?.id, comment) && editing !== comment.id ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Modifier le message"
                      className="size-7"
                      onClick={() => { setEditing(comment.id); setDraft(comment.body); }}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                  ) : null}
                  {comment.author_id === user?.id || isBureau ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Supprimer le message"
                      className="size-7"
                      onClick={() => remove.mutate(comment.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>
              {editing === comment.id ? (
                <div className="mt-2 space-y-2">
                  <Textarea
                    rows={3}
                    aria-label="Corriger le message"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Annuler</Button>
                    <Button size="sm" disabled={draft.trim().length < 2 || edit.isPending} onClick={() => edit.mutate(comment.id)}>
                      Enregistrer
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                  {comment.body}
                  {comment.edited_at ? <span className="ml-1 text-xs italic">(modifié)</span> : null}
                </p>
              )}
              {comment.moderation_status === "HIDDEN" ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Masqué par le Bureau, visible seulement par l'auteur et le Bureau
                  {comment.moderation_note ? ` — ${comment.moderation_note}` : ""}.
                </p>
              ) : comment.moderation_status === "REPORTED" && isBureau ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Signalé{comment.report_reason ? ` : ${comment.report_reason}` : ""}
                </p>
              ) : null}
              {reporting === comment.id ? (
                <div className="mt-2 space-y-2">
                  <Textarea
                    rows={2}
                    aria-label="Motif du signalement"
                    placeholder="Qu'est-ce qui vous gêne dans ce message ?"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setReporting(null)}>Annuler</Button>
                    <Button size="sm" disabled={reason.trim().length < 3 || report.isPending} onClick={() => report.mutate(comment.id)}>
                      Signaler au Bureau
                    </Button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2">
        <Textarea
          rows={3}
          aria-label="Votre message"
          placeholder="Partagez une information, posez une question…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="flex justify-end">
          <Button size="sm" onClick={() => add.mutate()} disabled={add.isPending}>
            Envoyer
          </Button>
        </div>
      </div>
    </section>
  );
}
