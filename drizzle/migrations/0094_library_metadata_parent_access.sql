ALTER POLICY documents_select ON public.documents TO authenticated USING (public.can_view_document(auth.uid(),id) AND (storage_path IS NULL OR public.library_parent_visible(context_type,context_id)));
CREATE OR REPLACE FUNCTION public.guard_document_file() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE meta jsonb;
BEGIN
 IF NEW.storage_path IS NOT NULL THEN
  IF NEW.storage_path NOT LIKE 'documents/'||NEW.uploaded_by::text||'/'||NEW.id::text||'/%' OR NEW.uploaded_by IS NULL THEN RAISE EXCEPTION 'Le fichier doit appartenir à ce document.'; END IF;
  SELECT o.metadata INTO meta FROM storage.objects o WHERE o.bucket_id='blog-media' AND o.name=NEW.storage_path AND o.owner_id=NEW.uploaded_by::text;
  IF NOT FOUND THEN RAISE EXCEPTION 'Le fichier doit être envoyé avant son rattachement.'; END IF;
  IF coalesce(meta->>'mimetype','') NOT IN ('application/pdf','image/jpeg','image/png','image/webp') OR coalesce((meta->>'size')::bigint,0)<=0 OR (meta->>'size')::bigint>15728640 THEN RAISE EXCEPTION 'Choisissez un PDF ou une image de 15 Mo maximum.'; END IF;
  NEW.mime_type:=meta->>'mimetype';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_document_file() FROM PUBLIC,anon,authenticated;