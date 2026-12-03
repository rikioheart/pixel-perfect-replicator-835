
DROP POLICY IF EXISTS task_submissions_select ON public.task_submissions;
CREATE POLICY task_submissions_select ON public.task_submissions FOR SELECT TO authenticated USING (
  public.is_bureau(auth.uid()) OR EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_submissions.task_id AND (
    (t.project_id IS NOT NULL AND public.is_project_coordinator(auth.uid(), t.project_id))
    OR (public.is_active_member(auth.uid())
        AND (task_submissions.submitted_by = auth.uid() OR t.assigned_user_id = auth.uid() OR t.created_by = auth.uid())
        AND (t.project_id IS NULL OR public.can_view_project(auth.uid(), t.project_id))))));

DROP POLICY IF EXISTS task_history_select ON public.task_history;
CREATE POLICY task_history_select ON public.task_history FOR SELECT TO authenticated USING (
  public.is_bureau(auth.uid()) OR EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_history.task_id AND (
    (t.project_id IS NOT NULL AND public.is_project_coordinator(auth.uid(), t.project_id))
    OR (public.is_active_member(auth.uid()) AND (t.assigned_user_id = auth.uid() OR t.created_by = auth.uid())
        AND (t.project_id IS NULL OR public.can_view_project(auth.uid(), t.project_id))))));

DROP POLICY IF EXISTS task_validation_select ON public.task_validation;
CREATE POLICY task_validation_select ON public.task_validation FOR SELECT TO authenticated USING (
  public.is_bureau(auth.uid()) OR EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_validation.task_id AND (
    (t.project_id IS NOT NULL AND public.is_project_coordinator(auth.uid(), t.project_id))
    OR (public.is_active_member(auth.uid()) AND (t.assigned_user_id = auth.uid() OR t.created_by = auth.uid())
        AND (t.project_id IS NULL OR public.can_view_project(auth.uid(), t.project_id))))));

DROP POLICY IF EXISTS tasks_select ON public.tasks;
CREATE POLICY tasks_select ON public.tasks FOR SELECT TO authenticated USING (
  public.is_bureau(auth.uid())
  OR (project_id IS NOT NULL AND public.can_view_project(auth.uid(), project_id))
  OR (project_id IS NULL AND public.is_active_member(auth.uid()) AND (assigned_user_id = auth.uid() OR created_by = auth.uid())));

DROP POLICY IF EXISTS dpa_manage ON public.dog_professional_access;
CREATE POLICY dpa_manage ON public.dog_professional_access FOR ALL TO authenticated
  USING (public.can_manage_dog(auth.uid(), dog_id))
  WITH CHECK (public.can_manage_dog(auth.uid(), dog_id) AND professional_id <> auth.uid());

DROP POLICY IF EXISTS dr_manage ON public.dog_referents;
CREATE POLICY dr_manage ON public.dog_referents FOR ALL TO authenticated
  USING (public.can_manage_dog(auth.uid(), dog_id))
  WITH CHECK (public.can_manage_dog(auth.uid(), dog_id) AND professional_id <> auth.uid());

REVOKE EXECUTE ON FUNCTION public.occupied_spots(uuid, uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.spots_info(_activity_id uuid, _event_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE cap int; wl boolean; used int;
BEGIN
  IF auth.role() <> 'service_role' THEN
    IF _activity_id IS NOT NULL THEN
      IF NOT public.can_view_activity(auth.uid(), _activity_id) THEN RETURN NULL; END IF;
    ELSIF _event_id IS NULL OR NOT public.can_view_event(auth.uid(), _event_id) THEN RETURN NULL; END IF;
  END IF;
  IF _activity_id IS NOT NULL THEN SELECT capacity, waitlist_enabled INTO cap, wl FROM public.activities WHERE id = _activity_id;
  ELSE SELECT capacity, waitlist_enabled INTO cap, wl FROM public.events WHERE id = _event_id; END IF;
  used := public.occupied_spots(_activity_id, _event_id);
  RETURN jsonb_build_object('capacity', cap, 'taken', used,
    'remaining', CASE WHEN cap IS NULL THEN NULL ELSE GREATEST(cap - used, 0) END,
    'full', cap IS NOT NULL AND used >= cap, 'waitlist', COALESCE(wl, false));
END $function$;

CREATE OR REPLACE FUNCTION public.bureau_dog_full(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT (_user_id = auth.uid() OR auth.role() = 'service_role' OR (auth.uid() IS NULL AND session_user IN ('postgres','supabase_admin')))
    AND public.is_bureau(_user_id) AND public.has_permission(_user_id, 'dogs.read_sensitive')
    AND NOT COALESCE((SELECT hide_sensitive_dogs FROM public.profiles WHERE id = _user_id), false)
$function$;

DROP POLICY IF EXISTS households_select ON public.households;
CREATE POLICY households_select ON public.households FOR SELECT TO authenticated USING (
  public.is_household_member(auth.uid(), id) OR public.is_bureau(auth.uid())
  OR (created_by = auth.uid() AND created_at > now() - interval '2 minutes'
      AND NOT EXISTS (SELECT 1 FROM public.household_members hm WHERE hm.household_id = households.id)));

CREATE OR REPLACE FUNCTION public.list_bureau_members()
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN auth.uid() IS NULL OR NOT (public.is_active_member(auth.uid()) OR public.is_bureau(auth.uid())) THEN '[]'::jsonb
  ELSE COALESCE((SELECT jsonb_agg(DISTINCT jsonb_build_object('id', p.id, 'name', COALESCE(p.display_name, trim(concat(p.first_name,' ',p.last_name)))))
    FROM public.profiles p WHERE public.is_bureau(p.id) AND (COALESCE(p.public_visibility, false) OR public.is_bureau(auth.uid()))), '[]'::jsonb) END
$function$;
