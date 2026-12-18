CREATE INDEX IF NOT EXISTS bureau_communications_owner_idx ON public.bureau_communications(owner_id);
CREATE POLICY bc_responsible_select ON public.bureau_communications FOR SELECT TO authenticated USING (owner_id = auth.uid() AND public.is_active_member(auth.uid()));
CREATE POLICY bc_responsible_update ON public.bureau_communications FOR UPDATE TO authenticated USING (owner_id = auth.uid() AND public.is_active_member(auth.uid())) WITH CHECK (owner_id = auth.uid() AND public.is_active_member(auth.uid()));
CREATE OR REPLACE FUNCTION public.guard_communication_links() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_bureau(auth.uid()) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.activity_id := NULL; NEW.event_id := NULL; NEW.formation_id := NULL; NEW.contest_id := NULL;
    ELSE
      NEW.activity_id := OLD.activity_id; NEW.event_id := OLD.event_id; NEW.formation_id := OLD.formation_id; NEW.contest_id := OLD.contest_id;
      IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
        RAISE EXCEPTION 'Seul le Bureau change le responsable de la communication';
      END IF;
      IF NOT public.can_work_on_communication(auth.uid(), OLD.project_id) AND (NEW.project_id IS DISTINCT FROM OLD.project_id OR NEW.task_id IS DISTINCT FROM OLD.task_id) THEN
        RAISE EXCEPTION 'Seul le Bureau change le rattachement de cette communication';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_communication_links() FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.notify_bureau_communication() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  author uuid := COALESCE(NEW.owner_id, NEW.created_by);
  link text := '/admin/communication';
BEGIN
  IF NEW.status = 'IN_REVIEW' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'IN_REVIEW') THEN
    PERFORM public.notify_bureau_members(me, 'COMMUNICATION_REVIEW', 'Communication à valider', NEW.title, 'bureau_communication', NEW.id, link);
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'IN_REVIEW' AND NEW.status = 'READY' THEN
    PERFORM public.notify_member(author, me, 'COMMUNICATION_VALIDATED', 'Communication validée par le Bureau', NEW.title, 'bureau_communication', NEW.id, link, interval '10 minutes');
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'IN_REVIEW' AND NEW.status = 'DRAFT' THEN
    PERFORM public.notify_member(author, me, 'COMMUNICATION_RETURNED', 'Communication à retravailler', NEW.title, 'bureau_communication', NEW.id, link, interval '10 minutes');
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_bureau_communication() FROM PUBLIC, anon, authenticated;