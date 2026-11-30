import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CANCEL_REASON_MAX, cancelReasonProblem } from "@/lib/registrations";
import { humanizeError } from "@/lib/user-messages";

/** Responsable ou Bureau : peut-il valider les inscriptions et annuler ce rendez-vous ? (vérifié en base) */
export function useCanManageRegistrations(target: { activityId?: string; eventId?: string }) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["can-validate-registration", user?.id, target.activityId ?? target.eventId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("can_validate_registration", {
        _user_id: user!.id, _activity_id: target.activityId ?? null, _event_id: target.eventId ?? null,
      } as never);
      if (error) return false;
      return Boolean(data);
    },
  }).data ?? false;
}

/** Annulation d'une activité ou d'un événement, motif obligatoire ; la base prévient les inscrits et libère le matériel. */
export function CancelTargetDialog({ activityId, eventId, title }: { activityId?: string; eventId?: string; title: string }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const problem = cancelReasonProblem(reason);
  const cancel = useMutation({
    mutationFn: async () => {
      if (problem) throw new Error(problem);
      const { data, error } = await supabase.rpc("cancel_activity_or_event", {
        _activity_id: activityId ?? null, _event_id: eventId ?? null, _reason: reason.trim(),
      } as never);
      if (error) throw error;
      return data as unknown as { notified: number; material_released: number; terrain_released: number };
    },
    onSuccess: (r) => {
      const freed = r.material_released + r.terrain_released;
      toast.success(`Rendez-vous annulé. ${r.notified} personne(s) prévenue(s)${freed ? `, ${freed} réservation(s) libérée(s)` : ""}.`);
      setOpen(false); setReason("");
      for (const k of ["activity", "event", "activities", "events", "participations", "event-participations", "spots", "registrations-to-validate", "inventory-reservations"])
        void qc.invalidateQueries({ queryKey: [k] });
    },
    onError: (e: Error) => toast.error(humanizeError(e)),
  });
  return (
    <>
      <Button variant="outline" size="sm" className="w-full gap-2" onClick={() => setOpen(true)}>
        <Ban className="size-4" aria-hidden />Annuler ce rendez-vous
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Annuler « {title} »</DialogTitle>
            <DialogDescription>Chaque inscrit reçoit une alerte avec votre motif. Le matériel réservé est libéré.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="cancel-reason">Motif (obligatoire)</Label>
            <Textarea id="cancel-reason" rows={3} maxLength={CANCEL_REASON_MAX} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. : alerte orage, le terrain n'est pas praticable." />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Garder le rendez-vous</Button>
            <Button variant="destructive" disabled={Boolean(problem) || cancel.isPending} onClick={() => cancel.mutate()}>Confirmer l'annulation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Bandeau visible par tous quand le rendez-vous est annulé. */
export function CancelledNotice({ reason }: { reason: string | null }) {
  return (
    <div role="status" className="mb-4 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
      <p className="font-medium">Ce rendez-vous est annulé.</p>
      {reason ? <p className="mt-1 text-muted-foreground">Motif : {reason}</p> : null}
    </div>
  );
}
