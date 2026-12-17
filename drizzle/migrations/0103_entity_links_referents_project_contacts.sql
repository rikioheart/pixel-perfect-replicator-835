ALTER TABLE public.tasks ADD COLUMN event_id uuid REFERENCES public.events(id) ON DELETE SET NULL;
ALTER TABLE public.tasks ADD COLUMN formation_id uuid REFERENCES public.formations(id) ON DELETE SET NULL;
ALTER TABLE public.activities ADD COLUMN event_id uuid REFERENCES public.events(id) ON DELETE SET NULL;
ALTER TABLE public.formations ADD COLUMN project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL;
ALTER TABLE public.formations ADD COLUMN referent_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.professional_proposals ADD COLUMN referent_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX tasks_event_id_idx ON public.tasks(event_id) WHERE event_id IS NOT NULL;
CREATE INDEX tasks_formation_id_idx ON public.tasks(formation_id) WHERE formation_id IS NOT NULL;
CREATE INDEX tasks_activity_id_idx ON public.tasks(activity_id) WHERE activity_id IS NOT NULL;
CREATE INDEX activities_event_id_idx ON public.activities(event_id) WHERE event_id IS NOT NULL;
CREATE INDEX formations_project_id_idx ON public.formations(project_id) WHERE project_id IS NOT NULL;
CREATE INDEX formations_referent_id_idx ON public.formations(referent_id) WHERE referent_id IS NOT NULL;
CREATE INDEX professional_proposals_referent_id_idx ON public.professional_proposals(referent_id) WHERE referent_id IS NOT NULL;

-- Référent d'une formation ou d'une idée : désigné par le Bureau uniquement.
CREATE OR REPLACE FUNCTION public.guard_referent_assignment() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.referent_id IS DISTINCT FROM (CASE WHEN TG_OP = 'UPDATE' THEN OLD.referent_id END) THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_bureau(auth.uid()) THEN
      RAISE EXCEPTION 'Seul le Bureau désigne un référent';
    END IF;
    IF NEW.referent_id IS NOT NULL AND NOT public.is_active_member(NEW.referent_id) THEN
      RAISE EXCEPTION 'Le référent doit être un adhérent actif';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_referent_assignment() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER a_guard_referent BEFORE INSERT OR UPDATE OF referent_id ON public.formations FOR EACH ROW EXECUTE FUNCTION public.guard_referent_assignment();
CREATE TRIGGER a_guard_referent BEFORE INSERT OR UPDATE OF referent_id ON public.professional_proposals FOR EACH ROW EXECUTE FUNCTION public.guard_referent_assignment();

-- Relier une formation à un projet : Bureau uniquement (comme les activités et événements).
CREATE OR REPLACE FUNCTION public.guard_formation_project() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.project_id IS DISTINCT FROM (CASE WHEN TG_OP = 'UPDATE' THEN OLD.project_id END)
     AND auth.uid() IS NOT NULL AND NOT public.is_bureau(auth.uid()) THEN
    RAISE EXCEPTION 'Seul le Bureau relie une formation à un projet';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_formation_project() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER a_guard_formation_project BEFORE INSERT OR UPDATE OF project_id ON public.formations FOR EACH ROW EXECUTE FUNCTION public.guard_formation_project();

-- Une tâche ne peut être reliée qu'à une activité, un événement ou une formation que son auteur peut voir.
CREATE OR REPLACE FUNCTION public.guard_task_context_links() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RETURN NEW; END IF;
  IF NEW.activity_id IS NOT NULL AND NEW.activity_id IS DISTINCT FROM (CASE WHEN TG_OP='UPDATE' THEN OLD.activity_id END)
     AND NOT public.can_view_activity(_uid, NEW.activity_id) THEN
    RAISE EXCEPTION 'Cette activité ne vous est pas accessible';
  END IF;
  IF NEW.event_id IS NOT NULL AND NEW.event_id IS DISTINCT FROM (CASE WHEN TG_OP='UPDATE' THEN OLD.event_id END)
     AND NOT public.can_view_event(_uid, NEW.event_id) THEN
    RAISE EXCEPTION 'Cet événement ne vous est pas accessible';
  END IF;
  IF NEW.formation_id IS NOT NULL AND NEW.formation_id IS DISTINCT FROM (CASE WHEN TG_OP='UPDATE' THEN OLD.formation_id END)
     AND NOT EXISTS (SELECT 1 FROM public.formations f WHERE f.id = NEW.formation_id AND (public.is_bureau(_uid) OR f.created_by = _uid OR f.status <> 'DRAFT')) THEN
    RAISE EXCEPTION 'Cette formation ne vous est pas accessible';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_task_context_links() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER b_guard_task_context_links BEFORE INSERT OR UPDATE OF activity_id, event_id, formation_id ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.guard_task_context_links();

-- Contacts sans compte identifiés sur un projet.
CREATE TABLE public.project_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
  role_label text CHECK (role_label IS NULL OR char_length(role_label) <= 80),
  created_by uuid DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, person_id)
);
CREATE INDEX project_contacts_person_id_idx ON public.project_contacts(person_id);
ALTER TABLE public.project_contacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_contacts FROM anon;
GRANT SELECT, INSERT, DELETE ON public.project_contacts TO authenticated;
CREATE POLICY project_contacts_select ON public.project_contacts FOR SELECT TO authenticated
  USING ((select public.is_bureau((select auth.uid()))));
CREATE POLICY project_contacts_insert ON public.project_contacts FOR INSERT TO authenticated
  WITH CHECK ((select public.is_bureau((select auth.uid()))));
CREATE POLICY project_contacts_delete ON public.project_contacts FOR DELETE TO authenticated
  USING ((select public.is_bureau((select auth.uid()))));
COMMENT ON TABLE public.project_contacts IS 'Contacts sans compte (people) identifiés sur un projet. Écriture Bureau ; lecture filtrée par project_contacts_list (nom, structure, rôle uniquement). Un contact n''obtient aucun accès.';

CREATE OR REPLACE FUNCTION public.project_contacts_list(_project_id uuid)
RETURNS TABLE(link_id uuid, person_id uuid, name text, organization text, contact_type text, role_label text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, p.id,
         coalesce(nullif(trim(p.display_name),''), nullif(trim(concat_ws(' ', p.first_name, p.last_name)),''), 'Contact'),
         p.organization, p.contact_type, c.role_label
  FROM public.project_contacts c JOIN public.people p ON p.id = c.person_id
  WHERE c.project_id = _project_id
    AND auth.uid() IS NOT NULL
    AND (public.is_bureau(auth.uid()) OR public.can_view_project(auth.uid(), _project_id))
  ORDER BY 3
$$;
REVOKE EXECUTE ON FUNCTION public.project_contacts_list(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.project_contacts_list(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.audit_project_contact() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  VALUES (auth.uid(), CASE WHEN TG_OP='INSERT' THEN 'project.contact.added' ELSE 'project.contact.removed' END, 'project',
          coalesce(NEW.project_id, OLD.project_id), jsonb_build_object('person_id', coalesce(NEW.person_id, OLD.person_id)));
  RETURN coalesce(NEW, OLD);
END $$;
REVOKE EXECUTE ON FUNCTION public.audit_project_contact() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER z_audit_project_contact AFTER INSERT OR DELETE ON public.project_contacts FOR EACH ROW EXECUTE FUNCTION public.audit_project_contact();