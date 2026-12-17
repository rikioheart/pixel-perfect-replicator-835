import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SidePanel } from "@/components/SidePanel";
import { HEADING_SUBTITLE_LIMIT, HEADING_TITLE_LIMIT, savePageHeading, type PageHeading } from "@/lib/page-headings";
import { humanizeError, couldNot } from "@/lib/user-messages";

/** Bouton du Bureau pour réécrire le titre et le sous-titre d'une page de Ressources. */
export function PageHeadingEditor({ path, current }: { path: string; current: PageHeading }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PageHeading>(current);
  const save = useMutation({
    mutationFn: () => savePageHeading(path, form),
    onSuccess: () => {
      setOpen(false);
      toast.success("Titre enregistré.");
      void qc.invalidateQueries({ queryKey: ["page-headings"] });
    },
    onError: (e) => toast.error(humanizeError(e, couldNot("enregistrer ce titre"))),
  });
  return (
    <>
      <Button type="button" variant="ghost" size="icon" className="min-h-9 min-w-9 shrink-0" aria-label="Modifier le titre de la page" onClick={() => { setForm(current); setOpen(true); }}>
        <Pencil className="size-4" aria-hidden />
      </Button>
      <SidePanel open={open} onOpenChange={setOpen} title="Modifier le titre de la page">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <div className="space-y-1"><Label htmlFor="ph-title">Titre</Label><Input id="ph-title" required maxLength={HEADING_TITLE_LIMIT} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="ph-sub">Sous-titre (facultatif)</Label><Input id="ph-sub" maxLength={HEADING_SUBTITLE_LIMIT} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></div>
          <p className="text-xs text-muted-foreground">Visible par tous les membres dès l'enregistrement. Le nom de la page dans le menu ne change pas.</p>
          <Button type="submit" className="w-full" disabled={save.isPending}>Enregistrer le titre</Button>
        </form>
      </SidePanel>
    </>
  );
}
