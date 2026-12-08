ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS storage_path text, ADD COLUMN IF NOT EXISTS file_name text, ADD COLUMN IF NOT EXISTS mime_type text, ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_context_type_chk;
ALTER TABLE public.documents ADD CONSTRAINT documents_context_type_chk CHECK (context_type IS NULL OR context_type IN ('ASSOCIATION','PERSON','HOUSEHOLD','DOG','PROFESSIONAL','PROJECT','ACTIVITY','EVENT','RESERVATION','TASK','FORMATION','MEETING','HELP_GUIDE','JOB_SHEET'));
CREATE OR REPLACE FUNCTION public.library_parent_visible(_type text,_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 SELECT CASE WHEN _type IS NULL OR _type='ASSOCIATION' THEN true
 WHEN _type='PROJECT' THEN EXISTS(SELECT 1 FROM public.projects WHERE id=_id)
 WHEN _type='TASK' THEN EXISTS(SELECT 1 FROM public.tasks WHERE id=_id)
 WHEN _type='ACTIVITY' THEN EXISTS(SELECT 1 FROM public.activities WHERE id=_id)
 WHEN _type='EVENT' THEN EXISTS(SELECT 1 FROM public.events WHERE id=_id)
 WHEN _type='HELP_GUIDE' THEN EXISTS(SELECT 1 FROM public.help_guides WHERE id=_id)
 WHEN _type='JOB_SHEET' THEN EXISTS(SELECT 1 FROM public.job_sheets WHERE id=_id)
 WHEN _type='FORMATION' THEN EXISTS(SELECT 1 FROM public.formations WHERE id=_id)
 WHEN _type='RESERVATION' THEN EXISTS(SELECT 1 FROM public.terrain_reservations WHERE id=_id)
 WHEN _type='HOUSEHOLD' THEN EXISTS(SELECT 1 FROM public.households WHERE id=_id)
 WHEN _type='DOG' THEN EXISTS(SELECT 1 FROM public.dogs WHERE id=_id)
 ELSE false END
$$;
REVOKE ALL ON FUNCTION public.library_parent_visible(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.library_parent_visible(text,uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.can_read_library_file(_path text) RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM public.documents d WHERE d.storage_path=_path AND public.can_view_document(auth.uid(),d.id) AND public.library_parent_visible(d.context_type,d.context_id))
$$;
REVOKE ALL ON FUNCTION public.can_read_library_file(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_read_library_file(text) TO authenticated,service_role;
ALTER POLICY blog_media_read ON storage.objects TO authenticated USING (bucket_id='blog-media' AND CASE WHEN name LIKE 'documents/%' THEN public.can_read_library_file(name) ELSE owner_id=auth.uid()::text OR public.is_bureau(auth.uid()) OR EXISTS(SELECT 1 FROM public.blog_posts b WHERE b.cover_url=storage.objects.name OR b.attachment_path=storage.objects.name) END);
CREATE OR REPLACE FUNCTION public.guard_document_file() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.storage_path IS NOT NULL THEN
  IF NEW.storage_path NOT LIKE 'documents/'||NEW.uploaded_by::text||'/'||NEW.id::text||'/%' OR NEW.uploaded_by IS NULL THEN RAISE EXCEPTION 'Le fichier doit appartenir à ce document.'; END IF;
  IF NOT EXISTS(SELECT 1 FROM storage.objects o WHERE o.bucket_id='blog-media' AND o.name=NEW.storage_path AND o.owner_id=NEW.uploaded_by::text) THEN RAISE EXCEPTION 'Le fichier doit être envoyé avant son rattachement.'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_document_file() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_document_file BEFORE INSERT OR UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.guard_document_file();
CREATE OR REPLACE FUNCTION public.guard_editorial_file_namespace() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF coalesce(NEW.cover_url,'') ~ '(^|/)documents/' OR coalesce(NEW.attachment_path,'') ~ '(^|/)documents/' THEN RAISE EXCEPTION 'Une pièce interne ne peut pas devenir un média public du Journal.'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_editorial_file_namespace() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_editorial_file_namespace BEFORE INSERT OR UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.guard_editorial_file_namespace();