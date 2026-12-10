ALTER POLICY projects_select ON public.projects TO authenticated USING (
 public.is_bureau((select auth.uid())) OR
 (public.is_active_member((select auth.uid())) AND
 (owner_id = (select auth.uid()) OR public.is_project_member((select auth.uid()),id) OR visibility = 'ASSOCIATION')));