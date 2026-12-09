import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Plus, Trash2, Pencil, Archive, ArchiveRestore } from "lucide-react";
import { Comments } from "@/components/Comments";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useConfigOptions } from "@/lib/config-options";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { humanizeError } from "@/lib/user-messages";
import { LibraryAttachment } from "@/components/LibraryAttachment";
import { createLibraryDocument, deleteLibraryDocument, LIBRARY_ACCEPT } from "@/lib/library-files";
import { safeEditorialUrl } from "@/lib/editorial";
import { EmptyState } from "@/components/EmptyState";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { InlineLoading } from "@/components/LoadingState";

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => ({
    meta: [
      { title: "Documents — La Voix du Chien" },
      {
        name: "description",
        content:
          "Bibliothèque documentaire de l'association : statuts, comptes rendus, chartes et supports partagés aux membres.",
      },
      { property: "og:title", content: "Documents — La Voix du Chien" },
      {
        property: "og:description",
        content: "Statuts, comptes rendus et supports partagés aux membres.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DocumentsPage,
});

const EMPTY_DOC = { title: "", category: "", proof_type: "", url: "", visibility: "ASSOCIATION", sensitivity: "INTERNE", context: "" };

function DocumentsPage() {
  const { user, isBureau } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_DOC);
  const [file, setFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [showArchives, setShowArchives] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const categories = useConfigOptions("DOCUMENT_CATEGORY");
  const proofTypes = useConfigOptions("PROOF_TYPE");
  const { data: contexts = [] } = useQuery({
    queryKey: ["doc-contexts", user?.id],
    enabled: open,
    queryFn: async () => {
      const [a, e, p] = await Promise.all([
        supabase.from("activities").select("id, title").limit(100),
        supabase.from("events").select("id, title").limit(100),
        supabase.from("projects").select("id, title").limit(100),
      ]);
      return [
        ...(a.data ?? []).map((x) => ({ v: `ACTIVITY:${x.id}`, l: `Activité · ${x.title}` })),
        ...(e.data ?? []).map((x) => ({ v: `EVENT:${x.id}`, l: `Événement · ${x.title}` })),
        ...(p.data ?? []).map((x) => ({ v: `PROJECT:${x.id}`, l: `Projet · ${x.title}` })),
      ];
    },
  });

  const { data: documents = [], isLoading, error, refetch } = useQuery({
    queryKey: ["documents", user?.id, showArchives],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data.filter((doc) => showArchives ? Boolean(doc.archived_at) : !doc.archived_at);
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      if (form.title.trim().length < 2) throw new Error("Le titre est obligatoire.");
      if (!user) throw new Error("Reconnectez-vous pour enregistrer un document.");
      if (!file && !editing && !safeEditorialUrl(form.url)) throw new Error("Ajoutez un fichier ou un lien valide.");
      if (form.url && !/^https?:\/\//.test(form.url)) throw new Error("Le lien doit commencer par http(s)://");
      const [ct, cid] = form.context ? form.context.split(":") : [null, null];
      const payload = {
        title: form.title.trim(),
        category: form.category || null,
        proof_type: form.proof_type || null,
        url: form.url,
        visibility: form.visibility,
        sensitivity: form.sensitivity,
        context_type: ct,
        context_id: cid,
        ...(!editing ? { uploaded_by: user.id } : {}),
      };
      if (editing) {
        const { error } = await supabase.from("documents").update(payload).eq("id", editing).select("id").single();
        if (error) throw error;
      } else { await createLibraryDocument(payload, file); }
    },
    onSuccess: () => {
      toast.success(editing ? "Document mis à jour." : "Document ajouté.");
      setOpen(false);
      setForm(EMPTY_DOC); setFile(null); setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await deleteLibraryDocument(id);
    },
    onSuccess: () => {
      setToDelete(null);
      toast.success("Document supprimé.");
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
      void queryClient.invalidateQueries({ queryKey: ["external-links"] });
    },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  const archive = useMutation({
    mutationFn: async ({ id, archived }: { id: string; archived: boolean }) => {
      const { error } = await supabase.from("documents").update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", id).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["documents"] }); void queryClient.invalidateQueries({ queryKey: ["external-links"] }); },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  return (
    <AppShell
      title="Documents"
      subtitle="Bibliothèque partagée de l'association"
      actions={
        isBureau ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2" onClick={() => { setEditing(null); setForm(EMPTY_DOC); setFile(null); }}>
                <Plus className="size-4" /> Ajouter un document
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editing ? "Modifier le document" : "Nouveau document"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                {!editing ? <div><Label htmlFor="doc-file">Fichier PDF ou image (15 Mo maximum)</Label><Input id="doc-file" type="file" accept={LIBRARY_ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div> : null}
                <div>
                  <Label htmlFor="doc-title">Titre</Label>
                  <Input
                    id="doc-title"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="doc-url">Lien</Label>
                  <Input
                    id="doc-url"
                    placeholder="https://…"
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="doc-cat">Catégorie</Label>
                    <select
                      id="doc-cat"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      <option value="">Non classé</option>
                      {categories.options.map((option) => (
                        <option key={option.code} value={option.code}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="doc-proof">Type de preuve</Label>
                    <select
                      id="doc-proof"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={form.proof_type}
                      onChange={(e) => setForm({ ...form, proof_type: e.target.value })}
                    >
                      <option value="">Aucun (document simple)</option>
                      {proofTypes.options.map((option) => (
                        <option key={option.code} value={option.code}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <Label htmlFor="doc-vis">Visibilité</Label>
                    <select
                      id="doc-vis"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={form.visibility}
                      onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                    >
                      <option value="ASSOCIATION">Tous les membres</option>
                      <option value="BUREAU">Bureau uniquement</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="doc-sens">Sensibilité</Label>
                    <select id="doc-sens" className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={form.sensitivity} onChange={(e) => setForm({ ...form, sensitivity: e.target.value })}>
                      <option value="PUBLIC">Public</option>
                      <option value="INTERNE">Interne</option>
                      <option value="SENSIBLE">Sensible</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="doc-ctx">Rattaché à</Label>
                    <select id="doc-ctx" className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={form.context} onChange={(e) => setForm({ ...form, context: e.target.value })}>
                      <option value="">L'association</option>
                      {contexts.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
                    </select>
                  </div>
                </div>

              </div>
              <DialogFooter>
                <Button onClick={() => create.mutate()} disabled={create.isPending}>
                  {editing ? "Enregistrer" : "Ajouter"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null
      }
    >
      <Button variant="ghost" className="mb-4" onClick={() => setShowArchives(!showArchives)}><Archive className="mr-2 size-4" />{showArchives ? "Retour aux documents actifs" : "Voir les archives"}</Button>
      {error ? <div><p role="alert">{humanizeError(error)}</p><Button variant="outline" onClick={() => void refetch()}>Réessayer</Button></div> : isLoading ? (
        <InlineLoading label="Chargement des documents…" />
      ) : documents.length === 0 ? (
        <EmptyState title={showArchives ? "Aucun document archivé" : "Aucun document partagé"} message={isBureau ? "Ajoutez un fichier ou un lien à la bibliothèque." : "Les documents partagés avec vous apparaîtront ici."} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {documents.map((doc) => (
            <Card key={doc.id}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="size-4 text-primary" /> {doc.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex flex-wrap gap-2">
                  {doc.category ? (
                    <Badge variant="secondary">{categories.labelOf(doc.category)}</Badge>
                  ) : null}
                  {doc.proof_type ? (
                    <Badge>Preuve · {proofTypes.labelOf(doc.proof_type)}</Badge>
                  ) : null}
                  <Badge variant="outline">
                    {doc.visibility === "BUREAU" ? "Bureau" : "Membres"}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {doc.storage_path ? <LibraryAttachment path={doc.storage_path} name={doc.file_name ?? doc.title} mimeType={doc.mime_type} /> : null}
                  {!doc.storage_path && safeEditorialUrl(doc.url) ? (
                  <Button asChild variant="outline" size="sm" className="flex-1">
                    <a href={safeEditorialUrl(doc.url)} target="_blank" rel="noreferrer">
                      Ouvrir
                    </a>
                  </Button>
                  ) : null}
                  {!doc.storage_path && doc.context_type !== "HELP_GUIDE" && doc.context_type !== "JOB_SHEET" && doc.visibility !== "BUREAU" && doc.sensitivity !== "SENSIBLE" ? <ShareLinkButton
                    entityType="document"
                    entityId={doc.id}
                    defaultLabel={doc.title}
                  /> : null}
                  {isBureau ? <>
                    <Button variant="ghost" size="icon" aria-label={`Modifier ${doc.title}`} onClick={() => { setEditing(doc.id); setFile(null); setForm({ title: doc.title, category: doc.category ?? "", proof_type: doc.proof_type ?? "", url: doc.url, visibility: doc.visibility, sensitivity: doc.sensitivity, context: doc.context_type && doc.context_id ? `${doc.context_type}:${doc.context_id}` : "" }); setOpen(true); }}><Pencil className="size-4" /></Button>
                    <Button variant="ghost" size="icon" aria-label={`${doc.archived_at ? "Restaurer" : "Archiver"} ${doc.title}`} onClick={() => archive.mutate({ id: doc.id, archived: !doc.archived_at })}>{doc.archived_at ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}</Button>
                  </> : null}
                  {isBureau ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Supprimer le document"
                      className="size-8"
                      onClick={() => setToDelete(doc.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
                <details>
                  <summary className="cursor-pointer text-xs text-muted-foreground">
                    Discussion
                  </summary>
                  <div className="pt-2">
                    <Comments
                      entityType="document"
                      entityId={doc.id}
                      entityTitle={doc.title}
                      linkUrl="/documents"
                    />
                  </div>
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <AlertDialog open={toDelete !== null} onOpenChange={(value) => { if (!value) setToDelete(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Supprimer ce document ?</AlertDialogTitle><AlertDialogDescription>Il ne sera plus accessible depuis la bibliothèque. Préférez l’archivage pour pouvoir le retrouver.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel><AlertDialogAction disabled={remove.isPending} onClick={() => { if (toDelete) remove.mutate(toDelete); }}>Supprimer</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </AppShell>
  );
}
