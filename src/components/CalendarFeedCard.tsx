import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarSync, Copy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { humanizeError } from "@/lib/user-messages";

/**
 * Abonnement agenda personnel : un lien secret, affiché une seule fois, que Google/Apple/Outlook relisent
 * régulièrement. Il ne contient que mes inscriptions ; régénérer ou couper l'invalide aussitôt.
 */
export function CalendarFeedCard() {
  const qc = useQueryClient();
  const [link, setLink] = useState<string | null>(null);
  const { data: active } = useQuery({
    queryKey: ["calendar-feed"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_calendar_feed");
      if (error) throw error;
      return Boolean(data);
    },
  });
  const rotate = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("rotate_calendar_feed");
      if (error) throw error;
      return `${window.location.origin}/api/public/calendar/${String(data)}.ics`;
    },
    onSuccess: (url) => { setLink(url); void qc.invalidateQueries({ queryKey: ["calendar-feed"] }); },
    onError: (e: Error) => toast.error(humanizeError(e)),
  });
  const revoke = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("revoke_calendar_feed");
      if (error) throw error;
    },
    onSuccess: () => { setLink(null); toast.success("Lien coupé : votre agenda ne se mettra plus à jour."); void qc.invalidateQueries({ queryKey: ["calendar-feed"] }); },
    onError: (e: Error) => toast.error(humanizeError(e)),
  });

  return (
    <section className="panel mt-8 space-y-3 p-5" aria-labelledby="feed-title">
      <h2 id="feed-title" className="flex items-center gap-2 text-lg"><CalendarSync className="size-4 text-primary" aria-hidden />Mes inscriptions dans mon agenda</h2>
      <p className="text-sm text-muted-foreground">
        Un lien personnel à ajouter dans Google Agenda (« À partir de l'URL »), Apple ou Outlook. Vos inscriptions s'y mettent à jour toutes seules, annulations comprises. Gardez ce lien pour vous.
      </p>
      {link ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input readOnly value={link} aria-label="Lien d'abonnement" onFocus={(e) => e.currentTarget.select()} />
          <Button variant="outline" className="shrink-0 gap-1" onClick={() => { void navigator.clipboard.writeText(link); toast.success("Lien copié."); }}>
            <Copy className="size-4" aria-hidden />Copier
          </Button>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => rotate.mutate()} disabled={rotate.isPending}>
          {active ? "Générer un nouveau lien" : "Créer mon lien"}
        </Button>
        {active ? <Button size="sm" variant="ghost" onClick={() => revoke.mutate()} disabled={revoke.isPending}>Couper le lien</Button> : null}
      </div>
      {active && !link ? <p className="text-xs text-muted-foreground">Un lien est actif. Pour le revoir, générez-en un nouveau : l'ancien cessera de fonctionner.</p> : null}
    </section>
  );
}
