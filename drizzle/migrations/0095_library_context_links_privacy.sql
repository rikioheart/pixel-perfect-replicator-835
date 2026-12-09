ALTER POLICY documents_select ON public.documents TO authenticated USING (public.can_view_document(auth.uid(),id) AND ((storage_path IS NULL AND coalesce(context_type,'') NOT IN ('HELP_GUIDE','JOB_SHEET')) OR public.library_parent_visible(context_type,context_id)));
CREATE OR REPLACE FUNCTION public.can_share_entity(_user_id uuid,_entity_type text,_entity_id uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_vis text; v_sens text; v_owner uuid;
BEGIN
 IF _user_id IS NULL THEN RETURN false; END IF;
 IF _entity_type='document' THEN
  SELECT d.visibility,d.sensitivity,d.uploaded_by INTO v_vis,v_sens,v_owner FROM public.documents d WHERE d.id=_entity_id;
  IF NOT FOUND THEN RETURN false; END IF;
  IF upper(coalesce(v_vis,''))='BUREAU' OR v_sens='SENSIBLE' OR EXISTS(SELECT 1 FROM public.documents d WHERE d.id=_entity_id AND (d.storage_path IS NOT NULL OR d.context_type IN ('HELP_GUIDE','JOB_SHEET'))) THEN RETURN false; END IF;
  RETURN public.is_bureau(_user_id) OR v_owner=_user_id;
 END IF;
 IF public.is_bureau(_user_id) THEN RETURN true; END IF;
 IF _entity_type='project' THEN
  SELECT p.owner_id INTO v_owner FROM public.projects p WHERE p.id=_entity_id;
  RETURN v_owner IS NOT NULL AND v_owner=_user_id;
 END IF;
 IF _entity_type='event' THEN
  SELECT e.created_by INTO v_owner FROM public.events e WHERE e.id=_entity_id;
  RETURN v_owner IS NOT NULL AND v_owner=_user_id;
 END IF;
 RETURN false;
END $$;
REVOKE ALL ON FUNCTION public.can_share_entity(uuid,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_share_entity(uuid,text,uuid) TO authenticated,service_role;