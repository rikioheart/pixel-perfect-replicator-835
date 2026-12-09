import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink, Link2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { defaultTitle, detectService, normalizeUrl, SERVICE_LABEL, type ServiceKey } from "@/lib/external-links";
import { humanizeError } from "@/lib/user-messages";
import { LibraryAttachment } from "@/components/LibraryAttachment";
import { createLibraryDocument, deleteLibraryDocument, LIBRARY_ACCEPT } from "@/lib/library-files";
import { InlineLoading } from "@/components/LoadingState";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";

export type LinkContext = "PROJECT" | "ACTIVITY" | "EVENT" | "TASK" | "RESERVATION" | "FORMATION" | "MEETING" | "HELP_GUIDE" | "JOB_SHEET";

/**
 * Ressources externes d'un contexte : coller un lien, l'ouvrir. Stockées dans `documents`
 * (url + contexte + sensibilité), aucune synchronisation, aucun appel au service externe.
 */
export function ExternalLinks({ contextType, contextId, title = "Ressources et liens", embedded = false }:
  { contextType: LinkContext; contextId: string; title?: string; embedded?: boolean }) {
  const { user, isBureau } = useAuth();
  const qc = useQueryClient();
  const key = ["external-links", contextType, contextId, user?.id];
  const [file, setFile] = useState<File | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [sensitivity, setSensitivity] = useState("INTERNE");

  const { data: links = [], isLoading, error, refetch } = useQuery({
    queryKey: key,
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("documents").select("id, title, url, service, sensitivity, uploaded_by, storage_path, file_name, mime_type")
        .is("archived_at", null).eq("context_type", contextType).eq("context_id", contextId).order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const { data: canAdd = false } = useQuery({
    queryKey: ["can-add-resource", contextType, contextId, user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase.rpc("can_add_context_resource", { _user_id: user.id, _type: contextType, _id: contextId });
      return Boolean(data);
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const clean = normalizeUrl(url);
      if (!file && !clean) throw new Error("Ajoutez un fichier ou un lien valide.");
      await createLibraryDocument({
        title: label.trim() || file?.name || defaultTitle(clean ?? ""), url: clean ?? "", service: clean ? detectService(clean) : null,
        context_type: contextType, context_id: contextId, sensitivity, visibility: "ASSOCIATION",
        category: "LIEN_EXTERNE", uploaded_by: user?.id ?? null,
      }, file);
    },
    onSuccess: () => { setFile(null); void qc.invalidateQueries({ queryKey: ["documents"] }); setUrl(""); setLabel(""); setAdding(false); toast.success("Ressource ajoutée."); void qc.invalidateQueries({ queryKey: key }); },
    onError: (e: Error) => toast.error(e.message.includes("row-level") ? "Ajouter un lien ici est réservé aux responsables de cet espace. Le Bureau peut vous aider si besoin." : humanizeError(e)),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      await deleteLibraryDocument(id);
    },
    onSuccess: () => { setToDelete(null); void qc.invalidateQueries({ queryKey: key }); void qc.invalidateQueries({ queryKey: ["documents"] }); },
    onError: (e: Error) => toast.error(humanizeError(e)),
  });

  const preview = normalizeUrl(url);

  return (
    <section className={embedded ? "border-t border-border pt-4" : "rounded-xl border border-border bg-card p-4"} aria-labelledby={`links-${contextId}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Link2 className="size-4 text-primary" aria-hidden />
        <h2 id={`links-${contextId}`} className="flex-1 font-semibold">{title}</h2>
        {canAdd && !adding && <Button size="sm" variant="outline" className="min-h-11 sm:min-h-9" onClick={() => setAdding(true)}><Plus className="mr-1 size-3.5" />Ajouter une ressource</Button>}
      </div>

      {adding && (
        <form className="mt-3 grid gap-2 sm:grid-cols-[2fr_1fr_auto_auto]" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <div><Label htmlFor={`lk-url-${contextId}`} className="sr-only">Lien</Label>
            <Input id={`lk-url-${contextId}`} autoFocus inputMode="url" placeholder="Collez un lien (Drive, Forms, Meet, Rintintin…)" value={url} onChange={(e) => setUrl(e.target.value)} />
            {preview && <p className="mt-1 text-xs text-muted-foreground">Reconnu : {SERVICE_LABEL[detectService(preview)]}</p>}</div>
          <div><Label htmlFor={`lk-t-${contextId}`} className="sr-only">Titre (facultatif)</Label>
            <Input id={`lk-t-${contextId}`} placeholder="Titre (facultatif)" value={label} onChange={(e) => setLabel(e.target.value)} /></div>
          <div><Label htmlFor={`lk-s-${contextId}`} className="sr-only">Sensibilité</Label>
            <select id={`lk-s-${contextId}`} className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm" value={sensitivity} onChange={(e) => setSensitivity(e.target.value)}>
              <option value="PUBLIC">Public</option><option value="INTERNE">Interne</option>
              {isBureau && <option value="SENSIBLE">Sensible</option>}
            </select></div>
          {isBureau ? <div className="sm:col-span-4"><Label htmlFor={`lk-file-${contextId}`}>Fichier PDF ou image (15 Mo maximum)</Label><Input id={`lk-file-${contextId}`} type="file" accept={LIBRARY_ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div> : null}
          <div className="flex gap-1">
            <Button type="submit" disabled={(!url && !file) || add.isPending}>Enregistrer</Button>
            <Button type="button" variant="ghost" onClick={() => { setAdding(false); setFile(null); }}>Annuler</Button>
          </div>
        </form>
      )}

      {error ? <div><p role="alert" className="text-sm text-destructive">{humanizeError(error)}</p><Button variant="outline" onClick={() => void refetch()}>Réessayer</Button></div> : isLoading ? <InlineLoading /> : links.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Aucune ressource pour l'instant.</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {links.map((l) => {
            const s = (l.service ?? detectService(l.url)) as ServiceKey;
            return (
              <li key={l.id} className="flex flex-wrap items-center gap-2">
                {l.storage_path ? <LibraryAttachment path={l.storage_path} name={l.file_name ?? l.title} mimeType={l.mime_type} /> : (
                <a href={l.url} target="_blank" rel="noopener noreferrer"
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate font-medium">{l.title}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">{SERVICE_LABEL[s] ?? "Lien externe"}{l.sensitivity === "SENSIBLE" ? " · sensible" : ""}</span>
                  <span className="sr-only">(s'ouvre dans un nouvel onglet)</span>
                </a>)}
                {(l.uploaded_by === user?.id || isBureau) && (
                  <Button size="icon" variant="ghost" aria-label={`Retirer ${l.title}`} onClick={() => setToDelete(l.id)}><Trash2 className="size-4" /></Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {links.some((link) => !link.storage_path) ? <p className="mt-2 text-xs text-muted-foreground">L'accès aux liens externes reste contrôlé par leur service.</p> : null}
      <AlertDialog open={toDelete !== null} onOpenChange={(value) => { if (!value) setToDelete(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Retirer cette ressource ?</AlertDialogTitle><AlertDialogDescription>Elle sera retirée de cette fiche et de la bibliothèque Documents. Vous pouvez aussi l’archiver depuis Documents.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel><AlertDialogAction disabled={remove.isPending} onClick={() => { if (toDelete) remove.mutate(toDelete); }}>Retirer</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </section>
  );
}
