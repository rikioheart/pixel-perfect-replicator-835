CREATE OR REPLACE FUNCTION public.is_project_coordinator(_user_id uuid, _project_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT _user_id IS NOT NULL
 AND (auth.uid() IS NULL OR _user_id = auth.uid())
 AND (EXISTS (SELECT 1 FROM public.project_members pm WHERE pm.project_id = _project_id
   AND pm.user_id = _user_id AND upper(coalesce(pm.project_role,'')) IN ('OWNER','COORDINATOR'))
 OR EXISTS (SELECT 1 FROM public.member_functions mf WHERE mf.user_id = _user_id AND mf.active
   AND mf.scope_type = 'PROJECT' AND mf.scope_id = _project_id
   AND upper(mf.function_type) IN ('COORDINATOR','COORDINATEUR')
   AND (mf.end_date IS NULL OR mf.end_date >= current_date)));
$$;
REVOKE EXECUTE ON FUNCTION public.is_project_coordinator(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_project_coordinator(uuid,uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_validate_registration(_user_id uuid, _activity_id uuid, _event_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT _user_id IS NOT NULL AND (auth.uid() IS NULL OR _user_id = auth.uid())
 AND (public.is_bureau(_user_id)
 OR (_activity_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.activities a WHERE a.id = _activity_id AND _user_id IN (a.referent_id, a.created_by)))
 OR (_event_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = _event_id AND _user_id IN (e.referent_id, e.created_by))));
$$;
REVOKE EXECUTE ON FUNCTION public.can_validate_registration(uuid,uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_validate_registration(uuid,uuid,uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_view_project(_user_id uuid, _project_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT _user_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.projects p
 WHERE p.id = _project_id AND (public.is_bureau(_user_id)
 OR (public.is_active_member(_user_id) AND (p.owner_id = _user_id
 OR public.is_project_member(_user_id, p.id) OR p.visibility = 'ASSOCIATION'))));
$$;
ALTER POLICY projects_select ON public.projects TO authenticated
 USING (public.can_view_project((select auth.uid()), id));

CREATE OR REPLACE FUNCTION public.comment_target_visible_to(_user_id uuid, _type text, _id uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE proj uuid; assignee uuid; creator uuid;
BEGIN
 IF _user_id IS NULL THEN RETURN false; END IF;
 IF public.is_bureau(_user_id) THEN RETURN true; END IF;
 IF _type = 'project' THEN RETURN public.can_view_project(_user_id, _id); END IF;
 IF _type = 'task' THEN
   IF NOT public.is_active_member(_user_id) THEN RETURN false; END IF;
   SELECT t.project_id, t.assigned_user_id, t.created_by INTO proj, assignee, creator FROM public.tasks t WHERE t.id = _id;
   IF NOT FOUND THEN RETURN false; END IF;
   IF proj IS NOT NULL THEN RETURN public.can_view_project(_user_id, proj); END IF;
   RETURN coalesce(assignee = _user_id OR creator = _user_id, false);
 END IF;
 IF _type = 'event' THEN RETURN public.can_view_event(_user_id, _id); END IF;
 IF _type = 'document' THEN RETURN public.can_view_document(_user_id, _id); END IF;
 RETURN false;
END;
$$;
ALTER POLICY comments_select ON public.comments TO authenticated USING (
 public.is_bureau((select auth.uid())) OR
 (public.can_view_comment_target((select auth.uid()),entity_type,entity_id)
  AND (author_id = (select auth.uid()) OR (moderation_status <> 'HIDDEN' AND sensitivity <> 'SENSIBLE'))));

REVOKE SELECT ON public.inventory FROM anon, authenticated;
REVOKE SELECT (unit_price) ON public.inventory FROM anon, authenticated;
GRANT SELECT (id,name,category,quantity,alert_threshold,location,created_at,updated_at,type,condition,referent_person_id,document_url,description,archived_at,archive_reason,visibility) ON public.inventory TO authenticated;
CREATE OR REPLACE FUNCTION public.inventory_purchase_prices()
RETURNS TABLE(inventory_id uuid, unit_price numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT i.id, i.unit_price FROM public.inventory i
 WHERE auth.uid() IS NOT NULL AND public.is_bureau(auth.uid())
 AND i.archived_at IS NULL AND public.can_see_inventory(auth.uid(), i.visibility);
$$;
REVOKE EXECUTE ON FUNCTION public.inventory_purchase_prices() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.inventory_purchase_prices() TO authenticated, service_role;