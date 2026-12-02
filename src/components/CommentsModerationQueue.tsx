import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Flag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { humanizeError } from "@/lib/user-messages";
import { InlineLoading } from "@/components/LoadingState";

/** File Bureau des messages signalés : masquer (avec note) ou rétablir. */
export function CommentsModerationQueue() {
  const queryClient = useQueryClient();
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["comments-moderation"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("id, body, entity_type, report_reason, reported_at, comments_author:profiles(display_name)")
        .eq("moderation_status", "REPORTED")
        .order("reported_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  const moderate = useMutation({
    mutationFn: async ({ id, action, note }: { id: string; action: "HIDE" | "RESTORE"; note?: string }) => {
      const { error } = await supabase.rpc("moderate_comment", { _comment_id: id, _action: action, ...(note ? { _note: note } : {}) });
      if (error) throw error;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comments-moderation"] }),
    onError: (e: Error) => toast.error(humanizeError(e)),
  });

  return (
    <section className="panel space-y-3 p-4">
      <h2 className="flex items-center gap-2 text-base font-medium">
        <Flag className="size-4 text-primary" /> Messages signalés ({data.length})
      </h2>
      {isLoading ? (
        <InlineLoading label="Chargement…" />
      ) : error ? (
        <p className="text-sm text-destructive">Impossible de charger les signalements pour le moment.</p>
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun message signalé. Les échanges se passent bien.</p>
      ) : (
        <ul className="space-y-3">
          {data.map((c) => (
            <li key={c.id} className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">
                {(c.comments_author as { display_name: string | null } | null)?.display_name ?? "Membre"} · motif : {c.report_reason}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{c.body}</p>
              <div className="mt-2 flex flex-wrap justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => moderate.mutate({ id: c.id, action: "RESTORE" })}>
                  Laisser visible
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    const note = window.prompt("Pourquoi masquer ce message ? (l'auteur sera prévenu)");
                    if (note && note.trim().length >= 3) moderate.mutate({ id: c.id, action: "HIDE", note: note.trim() });
                  }}
                >
                  Masquer
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
