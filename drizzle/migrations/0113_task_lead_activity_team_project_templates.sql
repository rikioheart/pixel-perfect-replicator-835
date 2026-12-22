-- ============ A. Tâches : responsable principal + autres personnes affectées ============
CREATE OR REPLACE FUNCTION public.is_task_assignee(_user_id uuid, _task_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT _user_id IS NOT NULL AND (auth.uid() IS NULL OR _user_id = auth.uid())
    AND EXISTS (SELECT 1 FROM public.task_assignees a WHERE a.task_id = _task_id AND a.user_id = _user_id)
$$;
REVOKE ALL ON FUNCTION public.is_task_assignee(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_task_assignee(uuid, uuid) TO authenticated, service_role;

DROP POLICY tasks_select ON public.tasks;
CREATE POLICY tasks_select ON public.tasks FOR SELECT TO authenticated USING (
  is_bureau(auth.uid())
  OR ((project_id IS NOT NULL) AND can_view_project(auth.uid(), project_id))
  OR ((project_id IS NULL) AND is_active_member(auth.uid())
      AND ((assigned_user_id = auth.uid()) OR (created_by = auth.uid()) OR public.is_task_assignee(auth.uid(), id)))
);

CREATE OR REPLACE FUNCTION public.guard_task_assignee()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); t public.tasks%ROWTYPE;
BEGIN
  SELECT * INTO t FROM public.tasks WHERE id = NEW.task_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Tâche introuvable'; END IF;
  -- Le responsable principal n'est jamais compté une seconde fois.
  IF t.assigned_user_id = NEW.user_id THEN RETURN NULL; END IF;
  IF NOT public.is_active_member(NEW.user_id) THEN
    RAISE EXCEPTION 'Seule une personne dont l''adhésion est active peut être affectée à une tâche';
  END IF;
  IF me IS NOT NULL AND NOT public.can_assign_task(me, NEW.task_id) THEN
    IF NEW.user_id <> me OR NOT (
      public.is_bureau(me)
      OR (t.project_id IS NOT NULL AND public.can_view_project(me, t.project_id))
      OR (t.project_id IS NULL AND (t.assigned_user_id = me OR t.created_by = me))
    ) THEN
      RAISE EXCEPTION 'Vous ne pouvez pas rejoindre cette tâche' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_task_assignee() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER a_guard_task_assignee BEFORE INSERT ON public.task_assignees
  FOR EACH ROW EXECUTE FUNCTION public.guard_task_assignee();

CREATE OR REPLACE FUNCTION public.notify_task_assignee_added()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); ttl text;
BEGIN
  IF me IS NOT NULL AND NEW.user_id <> me THEN
    SELECT title INTO ttl FROM public.tasks WHERE id = NEW.task_id;
    PERFORM public.notify_member(NEW.user_id, me, 'TASK_ASSIGNED', 'Vous participez à une tâche',
      coalesce(ttl, 'Tâche'), 'task', NEW.task_id, '/tasks?tache=' || NEW.task_id::text, interval '20 hours');
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_task_assignee_added() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_task_assignee_notify AFTER INSERT ON public.task_assignees
  FOR EACH ROW EXECUTE FUNCTION public.notify_task_assignee_added();

CREATE OR REPLACE FUNCTION public.task_primary_not_twice()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.assigned_user_id IS NOT NULL THEN
    DELETE FROM public.task_assignees WHERE task_id = NEW.id AND user_id = NEW.assigned_user_id;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.task_primary_not_twice() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER zz_task_primary_not_twice AFTER UPDATE OF assigned_user_id ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.task_primary_not_twice();
CREATE INDEX IF NOT EXISTS task_assignees_user_idx ON public.task_assignees (user_id);

-- ============ B. Équipe d'une activité ============
CREATE TABLE public.activity_team (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('ENCADREMENT','CO_ANIMATION','ACCUEIL','LOGISTIQUE','PHOTOS','SOUTIEN')),
  note text CHECK (note IS NULL OR char_length(note) <= 200),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (activity_id, user_id)
);
CREATE INDEX activity_team_user_idx ON public.activity_team (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_team TO authenticated;
GRANT ALL ON public.activity_team TO service_role;
ALTER TABLE public.activity_team ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_view_activity(_user_id uuid, _activity_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT _user_id IS NOT NULL AND (auth.uid() IS NULL OR _user_id = auth.uid() OR public.is_bureau(auth.uid())) AND EXISTS (
    SELECT 1 FROM public.activities a WHERE a.id = _activity_id AND (
      public.is_bureau(_user_id)
      OR a.created_by = _user_id OR a.referent_id = _user_id OR a.professional_id = _user_id
      OR _user_id = ANY(coalesce(a.professional_ids, '{}'::uuid[]))
      OR EXISTS (SELECT 1 FROM public.participations p WHERE p.activity_id = a.id AND p.user_id = _user_id)
      OR (public.is_active_member(_user_id) AND EXISTS (SELECT 1 FROM public.activity_team at WHERE at.activity_id = a.id AND at.user_id = _user_id))
      OR (upper(coalesce(a.status,'')) NOT IN ('DRAFT','ARCHIVED','CANCELLED') AND public.is_active_member(_user_id))
    ));
$function$;

CREATE POLICY activity_team_select ON public.activity_team FOR SELECT TO authenticated
  USING (public.can_view_activity(auth.uid(), activity_id));
CREATE POLICY activity_team_insert ON public.activity_team FOR INSERT TO authenticated
  WITH CHECK (public.is_bureau(auth.uid()));
CREATE POLICY activity_team_update ON public.activity_team FOR UPDATE TO authenticated
  USING (public.is_bureau(auth.uid())) WITH CHECK (public.is_bureau(auth.uid()));
CREATE POLICY activity_team_delete ON public.activity_team FOR DELETE TO authenticated
  USING (public.is_bureau(auth.uid()));

CREATE OR REPLACE FUNCTION public.guard_activity_team()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.activity_id IS DISTINCT FROM OLD.activity_id OR NEW.user_id IS DISTINCT FROM OLD.user_id) THEN
    RAISE EXCEPTION 'Retirez la personne puis ajoutez-la de nouveau pour la changer';
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NOT public.is_active_member(NEW.user_id) THEN
      RAISE EXCEPTION 'Seule une personne dont l''adhésion est active peut rejoindre l''équipe';
    END IF;
    NEW.created_by := coalesce(auth.uid(), NEW.created_by);
  END IF;
  NEW.note := nullif(trim(coalesce(NEW.note, '')), '');
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_activity_team() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER a_guard_activity_team BEFORE INSERT OR UPDATE ON public.activity_team
  FOR EACH ROW EXECUTE FUNCTION public.guard_activity_team();

CREATE OR REPLACE FUNCTION public.notify_activity_team_added()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); ttl text;
BEGIN
  IF me IS NOT NULL AND NEW.user_id <> me THEN
    SELECT title INTO ttl FROM public.activities WHERE id = NEW.activity_id;
    PERFORM public.notify_member(NEW.user_id, me, 'ACTIVITY_TEAM', 'Vous rejoignez l''équipe d''une activité',
      coalesce(ttl, 'Activité'), 'activity', NEW.activity_id, '/activities/' || NEW.activity_id::text, interval '20 hours');
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_activity_team_added() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_activity_team_notify AFTER INSERT ON public.activity_team
  FOR EACH ROW EXECUTE FUNCTION public.notify_activity_team_added();

-- ============ C. Duplication de projet et modèles réutilisables ============
CREATE TABLE public.project_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 3 AND 120),
  description text CHECK (description IS NULL OR char_length(description) <= 500),
  payload jsonb NOT NULL,
  source_project_id uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.project_templates TO authenticated;
GRANT UPDATE (name, description) ON public.project_templates TO authenticated;
GRANT ALL ON public.project_templates TO service_role;
ALTER TABLE public.project_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY project_templates_select ON public.project_templates FOR SELECT TO authenticated
  USING (public.is_bureau(auth.uid()) OR public.has_permission(auth.uid(), 'projects.create'));
CREATE POLICY project_templates_update ON public.project_templates FOR UPDATE TO authenticated
  USING (public.is_bureau(auth.uid())) WITH CHECK (public.is_bureau(auth.uid()));
CREATE POLICY project_templates_delete ON public.project_templates FOR DELETE TO authenticated
  USING (public.is_bureau(auth.uid()));
CREATE TRIGGER trg_project_templates_updated BEFORE UPDATE ON public.project_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.project_snapshot(_project_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE p public.projects%ROWTYPE; ref date;
BEGIN
  SELECT * INTO p FROM public.projects WHERE id = _project_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Projet introuvable'; END IF;
  ref := coalesce(p.start_date, p.created_at::date);
  RETURN jsonb_build_object(
    'project', jsonb_build_object(
      'description', p.description, 'category_id', p.category_id, 'priority', p.priority, 'visibility', p.visibility,
      'why', p.why, 'for_whom', p.for_whom, 'objective', p.objective, 'how_to_contribute', p.how_to_contribute,
      'duration_days', CASE WHEN p.deadline IS NOT NULL THEN p.deadline - ref END),
    'milestones', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'key', m.id, 'title', m.title, 'description', m.description, 'deliverable', m.deliverable,
        'position', m.position, 'offset_days', m.due_date - ref) ORDER BY m.position, m.due_date NULLS LAST, m.created_at), '[]'::jsonb)
      FROM public.project_milestones m WHERE m.project_id = _project_id),
    'themes', (SELECT coalesce(jsonb_agg(jsonb_build_object('key', th.id, 'name', th.name, 'color', th.color) ORDER BY th.name), '[]'::jsonb)
      FROM public.project_themes th WHERE th.project_id = _project_id),
    'tasks', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'key', t.id, 'parent_key', t.parent_task_id, 'title', t.title, 'description', t.description, 'priority', t.priority,
        'milestone_key', t.milestone_id, 'theme_key', t.theme_id, 'is_volunteer_task', t.is_volunteer_task,
        'visibility', t.visibility, 'team_label', t.team_label, 'guide_id', t.guide_id,
        'offset_days', t.deadline - ref) ORDER BY t.created_at, t.id), '[]'::jsonb)
      FROM public.tasks t WHERE t.project_id = _project_id AND t.status NOT IN ('CANCELLED','REJECTED','ARCHIVED'))
  );
END $$;
REVOKE ALL ON FUNCTION public.project_snapshot(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.instantiate_project_snapshot(_payload jsonb, _title text, _start date)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); pr jsonb := coalesce(_payload->'project', '{}'::jsonb); r jsonb; pid uuid; nid uuid;
  mmap jsonb := '{}'::jsonb; thmap jsonb := '{}'::jsonb; kmap jsonb := '{}'::jsonb; new_tasks uuid[] := '{}';
  ttl text := trim(coalesce(_title, ''));
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Connexion requise' USING ERRCODE = '42501'; END IF;
  IF char_length(ttl) < 3 OR char_length(ttl) > 160 THEN
    RAISE EXCEPTION 'Le titre du projet doit faire entre 3 et 160 caractères';
  END IF;
  INSERT INTO public.projects (title, slug, description, category_id, priority, visibility, why, for_whom, objective,
      how_to_contribute, start_date, deadline, owner_id, created_by)
  VALUES (ttl,
    trim(both '-' from left(regexp_replace(lower(ttl), '[^a-z0-9]+', '-', 'g'), 60)) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8),
    pr->>'description',
    (SELECT c.id FROM public.project_categories c WHERE c.id::text = pr->>'category_id'),
    coalesce(pr->>'priority', 'NORMAL'), coalesce(pr->>'visibility', 'ASSOCIATION'),
    pr->>'why', pr->>'for_whom', pr->>'objective', pr->>'how_to_contribute',
    _start, CASE WHEN _start IS NOT NULL AND pr->>'duration_days' IS NOT NULL THEN _start + (pr->>'duration_days')::int END,
    me, me)
  RETURNING id INTO pid;

  FOR r IN SELECT value FROM jsonb_array_elements(coalesce(_payload->'milestones', '[]'::jsonb)) LOOP
    INSERT INTO public.project_milestones (project_id, title, description, deliverable, position, due_date, created_by)
    VALUES (pid, r->>'title', r->>'description', r->>'deliverable', coalesce((r->>'position')::int, 0),
      CASE WHEN _start IS NOT NULL AND r->>'offset_days' IS NOT NULL THEN _start + (r->>'offset_days')::int END, me)
    RETURNING id INTO nid;
    mmap := mmap || jsonb_build_object(r->>'key', nid);
  END LOOP;

  FOR r IN SELECT value FROM jsonb_array_elements(coalesce(_payload->'themes', '[]'::jsonb)) LOOP
    INSERT INTO public.project_themes (project_id, name, color, created_by)
    VALUES (pid, r->>'name', r->>'color', me) RETURNING id INTO nid;
    thmap := thmap || jsonb_build_object(r->>'key', nid);
  END LOOP;

  FOR r IN SELECT value FROM jsonb_array_elements(coalesce(_payload->'tasks', '[]'::jsonb)) LOOP
    INSERT INTO public.tasks (project_id, title, description, priority, status, milestone_id, theme_id, is_volunteer_task,
        visibility, team_label, guide_id, deadline, created_by)
    VALUES (pid, r->>'title', r->>'description', coalesce(r->>'priority', 'NORMAL'), 'TODO',
      (mmap->>(r->>'milestone_key'))::uuid, (thmap->>(r->>'theme_key'))::uuid,
      coalesce((r->>'is_volunteer_task')::boolean, false), coalesce(r->>'visibility', 'ASSOCIATION'), r->>'team_label',
      (SELECT g.id FROM public.help_guides g WHERE g.id::text = r->>'guide_id' AND g.status = 'PUBLISHED'),
      CASE WHEN _start IS NOT NULL AND r->>'offset_days' IS NOT NULL THEN _start + (r->>'offset_days')::int END, me)
    RETURNING id INTO nid;
    kmap := kmap || jsonb_build_object(r->>'key', nid);
    new_tasks := new_tasks || nid;
  END LOOP;

  FOR r IN SELECT value FROM jsonb_array_elements(coalesce(_payload->'tasks', '[]'::jsonb)) LOOP
    IF r->>'parent_key' IS NOT NULL AND kmap ? (r->>'parent_key') THEN
      UPDATE public.tasks SET parent_task_id = (kmap->>(r->>'parent_key'))::uuid WHERE id = (kmap->>(r->>'key'))::uuid;
    END IF;
  END LOOP;

  -- Une copie n'envoie pas une alerte « nouvelle tâche » par tâche : le projet créé suffit.
  DELETE FROM public.in_app_notifications
   WHERE kind = 'TASK_CREATED' AND entity_type = 'task' AND entity_id = ANY(new_tasks);
  RETURN pid;
END $$;
REVOKE ALL ON FUNCTION public.instantiate_project_snapshot(jsonb, text, date) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.duplicate_project(_project_id uuid, _title text, _start_date date DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); pid uuid;
BEGIN
  IF me IS NULL OR NOT (public.is_bureau(me) OR public.has_permission(me, 'projects.create')) THEN
    RAISE EXCEPTION 'La création d''un projet est réservée aux personnes qui en ont le droit' USING ERRCODE = '42501';
  END IF;
  IF NOT public.can_view_project(me, _project_id) THEN
    RAISE EXCEPTION 'Projet introuvable' USING ERRCODE = '42501';
  END IF;
  pid := public.instantiate_project_snapshot(public.project_snapshot(_project_id), _title, _start_date);
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  VALUES (me, 'project.duplicate', 'project', pid, jsonb_build_object('source_project_id', _project_id));
  RETURN pid;
END $$;
REVOKE ALL ON FUNCTION public.duplicate_project(uuid, text, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.duplicate_project(uuid, text, date) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.save_project_template(_project_id uuid, _name text, _description text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); tid uuid;
BEGIN
  IF me IS NULL OR NOT public.is_bureau(me) THEN
    RAISE EXCEPTION 'Seul le Bureau enregistre un modèle de projet' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.project_templates (name, description, payload, source_project_id, created_by)
  VALUES (trim(coalesce(_name, '')), nullif(trim(coalesce(_description, '')), ''), public.project_snapshot(_project_id), _project_id, me)
  RETURNING id INTO tid;
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  VALUES (me, 'project.template_save', 'project_template', tid, jsonb_build_object('source_project_id', _project_id, 'name', trim(_name)));
  RETURN tid;
END $$;
REVOKE ALL ON FUNCTION public.save_project_template(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_project_template(uuid, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.create_project_from_template(_template_id uuid, _title text, _start_date date DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); pl jsonb; pid uuid;
BEGIN
  IF me IS NULL OR NOT (public.is_bureau(me) OR public.has_permission(me, 'projects.create')) THEN
    RAISE EXCEPTION 'La création d''un projet est réservée aux personnes qui en ont le droit' USING ERRCODE = '42501';
  END IF;
  SELECT payload INTO pl FROM public.project_templates WHERE id = _template_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Modèle introuvable'; END IF;
  pid := public.instantiate_project_snapshot(pl, _title, _start_date);
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  VALUES (me, 'project.from_template', 'project', pid, jsonb_build_object('template_id', _template_id));
  RETURN pid;
END $$;
REVOKE ALL ON FUNCTION public.create_project_from_template(uuid, text, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_project_from_template(uuid, text, date) TO authenticated, service_role;