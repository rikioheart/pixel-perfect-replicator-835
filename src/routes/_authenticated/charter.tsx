import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { HeartHandshake, Pencil } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { CHARTER_LIMIT, DEFAULT_CHARTER, saveCharterText, useCharterText, type CharterText } from "@/lib/charter-text";
import { humanizeError, couldNot } from "@/lib/user-messages";

export const Route = createFileRoute("/_authenticated/charter")({
  head: () => ({
    meta: [
      { title: "Notre manière de travailler — La Voix du Chien" },
      {
        name: "description",
        content:
          "Les principes de coopération de La Voix du Chien et la façon dont la plateforme les traduit concrètement.",
      },
      { property: "og:title", content: "Notre manière de travailler — La Voix du Chien" },
      {
        property: "og:description",
        content: "Ensemble, progressivement, chacun à son niveau — et rien ne se perd.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CharterPage,
});

function CharterPage() {
  const { isBureau } = useAuth();
  const qc = useQueryClient();
  const { data: charter = DEFAULT_CHARTER } = useCharterText();
  const [draft, setDraft] = useState<CharterText | null>(null);
  const save = useMutation({
    mutationFn: (value: CharterText) => saveCharterText(value),
    onSuccess: () => {
      setDraft(null);
      toast.success("Textes enregistrés.");
      void qc.invalidateQueries({ queryKey: ["charter-text"] });
    },
    onError: (e) => toast.error(humanizeError(e, couldNot("enregistrer ces textes"))),
  });

  if (draft) {
    const field = (id: string, label: string, value: string, onChange: (v: string) => void, rows = 3) => (
      <div className="min-w-0 space-y-1">
        <Label htmlFor={id}>{label}</Label>
        {rows === 1
          ? <Input id={id} value={value} maxLength={CHARTER_LIMIT} onChange={(e) => onChange(e.target.value)} />
          : <Textarea id={id} rows={rows} value={value} maxLength={CHARTER_LIMIT} onChange={(e) => onChange(e.target.value)} />}
      </div>
    );
    const setPrinciple = (index: number, patch: Partial<CharterText["principles"][number]>) =>
      setDraft({ ...draft, principles: draft.principles.map((p, i) => (i === index ? { ...p, ...patch } : p)) });
    return (
      <AppShell title="Notre manière de travailler" subtitle="Modification des textes par le Bureau">
        <form className="space-y-4" aria-label="Modifier les textes" onSubmit={(e) => { e.preventDefault(); save.mutate(draft); }}>
          <p className="text-sm text-muted-foreground">Un champ laissé vide reprend le texte d'origine. Les textes sont visibles par tous les membres dès l'enregistrement.</p>
          <section className="panel space-y-3 p-4">
            {field("ch-tagline", "Phrase d'en-tête", draft.tagline, (v) => setDraft({ ...draft, tagline: v }), 1)}
            {field("ch-intro", "Introduction", draft.intro, (v) => setDraft({ ...draft, intro: v }), 4)}
            {field("ch-a2", "Statuts — texte de l'article 2", draft.article2, (v) => setDraft({ ...draft, article2: v }))}
            {field("ch-a9", "Statuts — texte de l'article 9", draft.article9, (v) => setDraft({ ...draft, article9: v }))}
            {field("ch-commit", "Engagement des membres", draft.commitment, (v) => setDraft({ ...draft, commitment: v }), 2)}
          </section>
          <div className="grid gap-4 md:grid-cols-2">
            {draft.principles.map((p, i) => (
              <fieldset key={i} className="panel min-w-0 space-y-3 p-4">
                <legend className="px-1 text-sm font-medium">Principe {i + 1}</legend>
                {field(`ch-p${i}-t`, "Titre", p.title, (v) => setPrinciple(i, { title: v }), 1)}
                {field(`ch-p${i}-b`, "Texte", p.body, (v) => setPrinciple(i, { body: v }), 2)}
                {field(`ch-p${i}-c`, "Dans la plateforme", p.concrete, (v) => setPrinciple(i, { concrete: v }), 2)}
              </fieldset>
            ))}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDraft(null)}>Annuler</Button>
            <Button type="submit" disabled={save.isPending}>Enregistrer les textes</Button>
          </div>
        </form>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Notre manière de travailler"
      subtitle={charter.tagline}
      actions={isBureau ? <Button variant="outline" className="gap-2" onClick={() => setDraft(charter)}><Pencil className="size-4" aria-hidden /> Modifier les textes</Button> : undefined}
    >
      <div className="mb-4 flex items-start gap-3 rounded-lg border border-border bg-muted p-4">
        <HeartHandshake className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <p className="text-sm text-muted-foreground">{charter.intro}</p>
      </div>

      <section className="mb-4 space-y-2 rounded-lg border border-border bg-card p-4 text-sm" aria-labelledby="statuts-title">
        <h2 id="statuts-title" className="font-display text-base">Ce que disent nos statuts</h2>
        <p><strong>Article 2 :</strong> {charter.article2}</p>
        <p><strong>Article 9 :</strong> {charter.article9}</p>
        <p className="text-xs text-muted-foreground">{charter.commitment}</p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {charter.principles.map((principle, index) => (
          <Card key={index}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-baseline gap-2 text-base">
                <span className="font-display text-primary">{index + 1}.</span>
                {principle.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>{principle.body}</p>
              <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                Dans la plateforme : {principle.concrete}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
