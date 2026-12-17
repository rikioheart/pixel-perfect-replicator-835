import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { scheduleError, toLocalInput } from "@/lib/entity-links";
import { humanizeError, couldNot } from "@/lib/user-messages";

type Props = {
  kind: "activity" | "event";
  id: string;
  start: string | null;
  end?: string | null;
  location: string | null;
  address: string | null;
};

/**
 * Date, heure et lieu d'une activité ou d'un événement, modifiables par le Bureau (règle de la base).
 * Quand une activité est la seule reliée à un événement, la base reporte le changement sur l'autre fiche.
 */
export function ScheduleEditor({ kind, id, start, end = null, location, address }: Props) {
  const { isBureau } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ start: "", end: "", location: "", address: "" });
  const [problem, setProblem] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const startIso = new Date(form.start).toISOString();
      const place = { location: form.location.trim() || null, address: form.address.trim() || null };
      const { data, error } = kind === "activity"
        ? await supabase.from("activities").update({ date: startIso, ...place }).eq("id", id).select("id")
        : await supabase.from("events").update({ start_date: startIso, end_date: form.end ? new Date(form.end).toISOString() : null, ...place }).eq("id", id).select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Ce changement n'a pas pu être enregistré.");
    },
    onSuccess: () => {
      setOpen(false);
      toast.success("Date et lieu enregistrés.");
      for (const k of ["activity", "event", "activities", "events", "shared-calendar", "project-related"]) void qc.invalidateQueries({ queryKey: [k] });
    },
    onError: (e) => toast.error(humanizeError(e, couldNot("enregistrer la date et le lieu"))),
  });

  if (!isBureau) return null;
  if (!open) {
    return (
      <Button
        type="button" size="sm" variant="outline"
        onClick={() => { setForm({ start: toLocalInput(start), end: toLocalInput(end), location: location ?? "", address: address ?? "" }); setProblem(null); setOpen(true); }}
      >
        <CalendarClock className="size-4" aria-hidden /> Modifier la date et le lieu
      </Button>
    );
  }
  const fieldId = (name: string) => `schedule-${kind}-${id}-${name}`;
  return (
    <form
      className="panel w-full space-y-3 p-4 text-sm"
      aria-label="Modifier la date et le lieu"
      onSubmit={(e) => {
        e.preventDefault();
        const err = scheduleError(form.start, kind === "event" ? form.end : "");
        setProblem(err);
        if (!err) save.mutate();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-1">
          <Label htmlFor={fieldId("start")}>{kind === "event" ? "Début" : "Date et heure"}</Label>
          <Input id={fieldId("start")} type="datetime-local" required value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
        </div>
        {kind === "event" ? (
          <div className="min-w-0 space-y-1">
            <Label htmlFor={fieldId("end")}>Fin (facultatif)</Label>
            <Input id={fieldId("end")} type="datetime-local" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
          </div>
        ) : null}
        <div className="min-w-0 space-y-1">
          <Label htmlFor={fieldId("location")}>Lieu</Label>
          <Input id={fieldId("location")} value={form.location} maxLength={200} onChange={(e) => setForm({ ...form, location: e.target.value })} />
        </div>
        <div className="min-w-0 space-y-1">
          <Label htmlFor={fieldId("address")}>Adresse (facultatif)</Label>
          <Input id={fieldId("address")} value={form.address} maxLength={300} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
      </div>
      {problem ? <p role="alert" className="text-destructive">{problem}</p> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
        <Button type="submit" size="sm" disabled={save.isPending}>Enregistrer la date et le lieu</Button>
      </div>
    </form>
  );
}
