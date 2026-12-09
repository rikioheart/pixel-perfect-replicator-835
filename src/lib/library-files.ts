import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export const LIBRARY_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";
export const LIBRARY_MAX_BYTES = 15 * 1024 * 1024;
const extensions: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function validateLibraryFile(file: File): Promise<string> {
  const ext = extensions[file.type];
  if (!ext) throw new Error("Choisissez un PDF ou une image JPG, PNG ou WebP.");
  if (!file.size || file.size > LIBRARY_MAX_BYTES) throw new Error("Le fichier doit contenir des données et ne pas dépasser 15 Mo.");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const text = new TextDecoder().decode(bytes);
  const valid = file.type === "application/pdf" ? text.startsWith("%PDF-")
    : file.type === "image/jpeg" ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : file.type === "image/png" ? bytes[0] === 137 && text.slice(1, 4) === "PNG" && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10
    : text.startsWith("RIFF") && text.slice(8, 12) === "WEBP";
  if (!valid) throw new Error("Le contenu du fichier ne correspond pas à son format.");
  return ext;
}

type DocumentInsert = Database["public"]["Tables"]["documents"]["Insert"];
/** A fresh cache nonce prevents a CDN hit from skipping the current access check. */
export function downloadLibraryFile(path: string) {
  return supabase.storage.from("blog-media").download(path, { cacheNonce: crypto.randomUUID() }, { cache: "no-store" });
}
/** Remove the private object while its parent row still authorizes Storage, then the row. */
export async function deleteLibraryDocument(id: string) {
  const { data: doc, error: readError } = await supabase.from("documents").select("storage_path").eq("id", id).single();
  if (readError) throw readError;
  if (doc.storage_path) {
    const { error } = await supabase.storage.from("blog-media").remove([doc.storage_path]);
    if (error) throw error;
  }
  const { error } = await supabase.from("documents").delete().eq("id", id).select("id").single();
  if (error) throw error;
}
/** Uses the existing document row and private bucket; never persists a signed URL. */
export async function createLibraryDocument(payload: DocumentInsert, file: File | null) {
  const ext = file ? await validateLibraryFile(file) : null;
  const { data: doc, error } = await supabase.from("documents").insert(payload).select("id,uploaded_by").single();
  if (error) throw error;
  if (!file || !ext) return doc.id;
  const path = `documents/${doc.uploaded_by}/${doc.id}/${crypto.randomUUID()}.${ext}`;
  try {
    const { error: uploadError } = await supabase.storage.from("blog-media").upload(path, file, { contentType: file.type, cacheControl: "0" });
    if (uploadError) throw uploadError;
    const { error: linkError } = await supabase.from("documents").update({ storage_path: path, file_name: file.name, mime_type: file.type }).eq("id", doc.id).select("id").single();
    if (linkError) throw linkError;
    return doc.id;
  } catch (error) {
    await supabase.storage.from("blog-media").remove([path]);
    await supabase.from("documents").delete().eq("id", doc.id);
    throw error;
  }
}