import { useEffect, useState } from "react";
import { Eye, Download } from "lucide-react";
import { downloadLibraryFile } from "@/lib/library-files";
import { Button } from "@/components/ui/button";
import { SidePanel } from "@/components/SidePanel";
import { humanizeError } from "@/lib/user-messages";
import { InlineLoading } from "@/components/LoadingState";

/** Access is checked by Storage on every open. Blob URLs stay on this device. */
export function LibraryAttachment({ path, name, mimeType }: { path: string; name: string; mimeType?: string | null }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    let disposed = false;
    let objectUrl: string | null = null;
    setUrl(null); setError(null);
    void downloadLibraryFile(path).then(({ data, error }) => {
      if (disposed) return;
      if (error || !data) { setError(humanizeError(error ?? new Error("Ce fichier n’est plus accessible."))); return; }
      const type = mimeType === "application/pdf" ? "application/pdf" : mimeType?.startsWith("image/") ? mimeType : "application/octet-stream";
      objectUrl = URL.createObjectURL(new Blob([data], { type })); setUrl(objectUrl);
    });
    return () => { disposed = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [open, path, mimeType]);
  return <>
    <Button size="sm" variant="outline" className="min-w-0 gap-2" onClick={() => setOpen(true)}><Eye className="size-4 shrink-0" /><span className="truncate">{name}</span></Button>
    <SidePanel open={open} onOpenChange={setOpen} title={name} footer={url ? <Button asChild variant="outline"><a href={url} download={name}><Download className="mr-2 size-4" />Télécharger</a></Button> : null}>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : !url ? <InlineLoading label="Ouverture du fichier…" />
        : mimeType?.startsWith("image/") ? <img src={url} alt={name} className="h-auto max-w-full rounded-md" />
        : mimeType === "application/pdf" ? <iframe src={url} title={name} className="h-[65dvh] w-full border border-border" />
        : <p className="text-sm text-muted-foreground">Fichier disponible au téléchargement.</p>}
    </SidePanel>
  </>;
}