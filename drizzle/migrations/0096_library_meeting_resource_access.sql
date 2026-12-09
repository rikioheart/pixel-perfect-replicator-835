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
 WHEN _type='MEETING' THEN EXISTS(SELECT 1 FROM public.governance_records WHERE id=_id)
 WHEN _type='HOUSEHOLD' THEN EXISTS(SELECT 1 FROM public.households WHERE id=_id)
 WHEN _type='DOG' THEN EXISTS(SELECT 1 FROM public.dogs WHERE id=_id)
 ELSE false END
$$;
REVOKE ALL ON FUNCTION public.library_parent_visible(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.library_parent_visible(text,uuid) TO authenticated,service_role;