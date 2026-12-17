import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Archive, ArchiveRestore, Newspaper, Plus, Pencil } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SidePanel } from "@/components/SidePanel";
import { MarkdownEditor } from "@/components/MarkdownEditor";
import { MarkdownContent } from "@/components/MarkdownContent";
import { canChangeArticleStatus, canEditArticle } from "@/lib/editorial";
import { Textarea } from "@/components/ui/textarea";
import { humanizeError } from "@/lib/user-messages";
import { LibraryAttachment } from "@/components/LibraryAttachment";
import { safeEditorialUrl } from "@/lib/editorial";
import { validateLibraryFile } from "@/lib/library-files";
import { InlineLoading } from "@/components/LoadingState";

export const Route = createFileRoute("/_authenticated/blog")({
  head: () => ({
    meta: [
      { title: "Journal de l'association — La Voix du Chien" },
      {
        name: "description",
        content:
          "Articles et actualités de l'association : comptes rendus d'actions, conseils et petits progrès du terrain.",
      },
      { property: "og:title", content: "Journal de l'association — La Voix du Chien" },
      {
        property: "og:description",
        content: "Actualités, comptes rendus et conseils publiés par l'association.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BlogPage,
});

type Post = Database["public"]["Tables"]["blog_posts"]["Row"];
const empty = { title: "", excerpt: "", content: "" };

function BlogPage() {
  const { user, isBureau } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState("published");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Post | null>(null);
  const [reading, setReading] = useState<Post | null>(null);
  const [form, setForm] = useState(empty);
  const [cover, setCover] = useState<File | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const { data: posts = [], isLoading, error, refetch } = useQuery({
    queryKey: ["blog-posts", user?.id, tab],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from("blog_posts").select("*")
        .eq("status", tab === "published" ? "PUBLISHED" : tab === "archived" ? "ARCHIVED" : tab === "review" ? "IN_REVIEW" : "DRAFT")
        .order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["blog-posts"] });
    void qc.invalidateQueries({ queryKey: ["public-platform-articles"] });
  };
  const start = (post: Post | null) => {
    setEditing(post);
    setForm(post ? { title: post.title, excerpt: post.excerpt ?? "", content: post.content ?? "" } : empty);
    setCover(null); setPdf(null); setOpen(true);
  };
  const upload = async (file: File, kind: string) => {
    const ext = await validateLibraryFile(file);
    const path = `${kind}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("blog-media").upload(path, file, { contentType: file.type, cacheControl: "0" });
    if (error) throw error;
    return path;
  };
  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Reconnectez-vous pour enregistrer votre article.");
      if (editing && !canEditArticle(editing, user.id, isBureau)) throw new Error("Cet article n’est pas modifiable.");
      if (form.title.trim().length < 3) throw new Error("Le titre doit faire au moins 3 caractères.");
      if (cover && !cover.type.startsWith("image/")) throw new Error("La couverture doit être une image.");
      if (pdf && pdf.type !== "application/pdf") throw new Error("Le document joint doit être un PDF.");
      const payload = {
        title: form.title.trim(), excerpt: form.excerpt.trim() || null, content: form.content || null,
        ...(cover ? { cover_url: await upload(cover, "covers") } : {}),
        ...(pdf ? { attachment_path: await upload(pdf, "pdf"), attachment_name: pdf.name.replace(/\.pdf$/i, "") } : {}),
      };
      if (editing) {
        const { error } = await supabase.from("blog_posts").update(payload).eq("id", editing.id)
          .eq("status", editing.status).select("id").single();
        if (error) throw error;
      } else {
        const slug = form.title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
        const { error } = await supabase.from("blog_posts").insert({ ...payload, slug: `${slug}-${crypto.randomUUID()}`, author_id: user.id, status: "DRAFT" });
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Article enregistré."); setOpen(false); if (!editing) setTab("drafts"); refresh(); },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });
  const [returning, setReturning] = useState<Post | null>(null);
  const [note, setNote] = useState("");
  const changeStatus = useMutation({
    mutationFn: async ({ post, status, reviewNote }: { post: Post; status: "PUBLISHED" | "ARCHIVED" | "DRAFT" | "IN_REVIEW"; reviewNote?: string }) => {
      if (!canChangeArticleStatus(post, status, user?.id, isBureau)) throw new Error("Cette décision revient au Bureau.");
      const { error } = await supabase.from("blog_posts").update({ status,
        ...(isBureau ? { published_at: status === "PUBLISHED" ? new Date().toISOString() : null, review_note: reviewNote?.trim() || null } : {}),
      }).eq("id", post.id).eq("status", post.status).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Article mis à jour."); setReturning(null); setNote(""); refresh(); },
    onError: (error: Error) => toast.error(humanizeError(error)),
  });

  return (
    <AppShell title="Journal" subtitle="La vie de l’association" actions={
      <Button size="sm" className="gap-2" onClick={() => start(null)}><Plus className="size-4" />Nouvel article</Button>
    }>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList><TabsTrigger value="published">Articles publiés</TabsTrigger><TabsTrigger value="drafts">Brouillons</TabsTrigger><TabsTrigger value="review">En relecture</TabsTrigger>
          {isBureau ? <TabsTrigger value="archived">Archives</TabsTrigger> : null}
        </TabsList>
      <TabsContent value={tab} className="mt-5">
      {isLoading ? <InlineLoading label="Chargement du journal…" /> : error ? (
        <div className="space-y-2"><p role="alert" className="text-sm text-destructive">{humanizeError(error)}</p><Button variant="outline" onClick={() => void refetch()}>Réessayer</Button></div>
      ) : posts.length === 0 ? <p className="py-4 text-sm text-muted-foreground">Aucun article dans cette rubrique.</p> : (
        <div className="grid gap-4 md:grid-cols-2">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="min-w-0 break-words text-base"><Newspaper className="mr-2 inline size-4 text-primary" />{post.title}</CardTitle>
                  <Badge variant="secondary" className="shrink-0">{post.status === "PUBLISHED" ? "Publié" : post.status === "ARCHIVED" ? "Archivé" : post.status === "IN_REVIEW" ? "En relecture" : "Brouillon"}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {post.status === "DRAFT" && post.review_note ? <p className="rounded-md bg-muted p-2 text-xs"><span className="font-medium">Suggestions du Bureau : </span>{post.review_note}</p> : null}
                {post.excerpt ? <p className="break-words text-muted-foreground">{post.excerpt}</p> : null}
                <p className="text-xs text-muted-foreground">{new Date(post.published_at ?? post.created_at).toLocaleDateString("fr-FR")}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setReading(post)}>Lire</Button>
                  {canEditArticle(post, user?.id, isBureau) ? <Button size="sm" variant="ghost" className="gap-1" onClick={() => start(post)}><Pencil className="size-4" />Modifier</Button> : null}
                  {!isBureau && canChangeArticleStatus(post, "IN_REVIEW", user?.id, isBureau) ? <Button size="sm" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate({ post, status: "IN_REVIEW" })}>Proposer au Bureau</Button> : null}
                  {!isBureau && post.status === "IN_REVIEW" && canChangeArticleStatus(post, "DRAFT", user?.id, isBureau) ? <Button size="sm" variant="ghost" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate({ post, status: "DRAFT" })}>Reprendre</Button> : null}
                  {isBureau && (post.status === "DRAFT" || post.status === "IN_REVIEW") ? <Button size="sm" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate({ post, status: "PUBLISHED" })}>Publier</Button> : null}
                  {isBureau && post.status === "IN_REVIEW" ? <Button size="sm" variant="outline" onClick={() => { setReturning(post); setNote(""); }}>Renvoyer à l’auteur</Button> : null}
                  {isBureau ? <Button size="icon" variant="ghost" title={post.status === "ARCHIVED" ? "Restaurer en brouillon" : "Archiver"} aria-label={post.status === "ARCHIVED" ? "Restaurer en brouillon" : "Archiver"}
                    disabled={changeStatus.isPending} onClick={() => changeStatus.mutate({ post, status: post.status === "ARCHIVED" ? "DRAFT" : "ARCHIVED" })}>
                    {post.status === "ARCHIVED" ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
                  </Button> : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </TabsContent>
      </Tabs>
      <SidePanel open={open} onOpenChange={setOpen} title={editing ? "Modifier l’article" : "Nouvel article"} footer={
        <><Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button><Button disabled={save.isPending} onClick={() => save.mutate()}>Enregistrer</Button></>
      }>
        <div className="space-y-2"><Label htmlFor="bl-title">Titre</Label><Input id="bl-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor="bl-exc">Résumé</Label><Input id="bl-exc" value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor="bl-content">Contenu</Label><MarkdownEditor id="bl-content" value={form.content} onChange={(content) => setForm({ ...form, content })} /></div>
        {isBureau && (!editing || editing.author_id === user?.id) ? <div className="space-y-3">
          <div><Label htmlFor="bl-cover">Photo de couverture</Label><Input id="bl-cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setCover(e.target.files?.[0] ?? null)} /></div>
          <div><Label htmlFor="bl-pdf">Document PDF à joindre</Label><Input id="bl-pdf" type="file" accept="application/pdf" onChange={(e) => setPdf(e.target.files?.[0] ?? null)} /></div>
        </div> : null}
      </SidePanel>
      <SidePanel open={Boolean(returning)} onOpenChange={(value) => { if (!value) setReturning(null); }} title="Renvoyer à l’auteur" footer={
        <><Button variant="outline" onClick={() => setReturning(null)}>Annuler</Button><Button disabled={changeStatus.isPending || note.trim().length < 3} onClick={() => returning && changeStatus.mutate({ post: returning, status: "DRAFT", reviewNote: note })}>Envoyer les suggestions</Button></>
      }>
        <div className="space-y-2"><Label htmlFor="bl-note">Suggestions pour l’auteur</Label><Textarea id="bl-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ce qui est réussi, puis ce qui pourrait être précisé…" /></div>
      </SidePanel>
      <SidePanel open={Boolean(reading)} onOpenChange={(value) => { if (!value) setReading(null); }} title={reading?.title ?? "Article"}>
        {reading?.excerpt ? <p className="text-muted-foreground">{reading.excerpt}</p> : null}
        {reading?.cover_url && !/^https?:/.test(reading.cover_url) ? <LibraryAttachment path={reading.cover_url} name="Photo de couverture" mimeType="image/jpeg" /> : null}
        {reading?.cover_url && /^https?:/.test(reading.cover_url) && safeEditorialUrl(reading.cover_url) ? <img src={safeEditorialUrl(reading.cover_url)} alt={reading.title} className="max-w-full" /> : null}
        <MarkdownContent content={reading?.content ?? ""} />
        {reading?.attachment_path && !/^https?:/.test(reading.attachment_path) ? <LibraryAttachment path={reading.attachment_path} name={reading.attachment_name ?? "Document PDF"} mimeType="application/pdf" /> : null}
        {reading?.attachment_path && /^https?:/.test(reading.attachment_path) && safeEditorialUrl(reading.attachment_path) ? <Button asChild variant="outline"><a href={safeEditorialUrl(reading.attachment_path)} target="_blank" rel="noreferrer">{reading.attachment_name ?? "Document PDF"}</a></Button> : null}
      </SidePanel>
    </AppShell>
  );
}
