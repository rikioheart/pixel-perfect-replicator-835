ALTER TABLE public.bureau_objectives
  ADD COLUMN declared_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN declared_at timestamptz,
  ADD COLUMN validated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN validated_at timestamptz;
CREATE INDEX bureau_objectives_declared_by_idx ON public.bureau_objectives (declared_by);
CREATE INDEX bureau_objectives_validated_by_idx ON public.bureau_objectives (validated_by);

ALTER TABLE public.bureau_objectives DROP CONSTRAINT IF EXISTS bureau_objectives_status_check;
ALTER TABLE public.bureau_objectives ADD CONSTRAINT bureau_objectives_status_chk
  CHECK (status IN ('TODO','IN_PROGRESS','TO_CONFIRM','DONE','PAUSED'));

-- Fonctions du Bureau sur lesquelles l'appelant peut agir.
CREATE OR REPLACE FUNCTION public.my_bureau_objective_functions()
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL OR NOT public.is_bureau(auth.uid()) THEN ARRAY[]::text[]
    WHEN public.has_role(auth.uid(), 'MEMBRE_FONDATEUR') OR EXISTS (
      SELECT 1 FROM public.member_functions f
      WHERE f.user_id = auth.uid() AND f.active AND f.scope_type = 'ASSOCIATION' AND f.function_type IN ('PRESIDENT','FOUNDER'))
      THEN ARRAY['PRESIDENCE','TRESORERIE','SECRETARIAT','REPRESENTANTS']
    ELSE COALESCE((
      SELECT array_agg(DISTINCT CASE f.function_type WHEN 'TREASURER' THEN 'TRESORERIE' WHEN 'SECRETARY' THEN 'SECRETARIAT' ELSE 'REPRESENTANTS' END)
      FROM public.member_functions f
      WHERE f.user_id = auth.uid() AND f.active AND f.scope_type = 'ASSOCIATION'
        AND f.function_type IN ('TREASURER','SECRETARY','REPRESENTANT_PRO','REPRESENTANT_PARTICULIER')), ARRAY[]::text[])
  END
$$;

CREATE OR REPLACE FUNCTION public.can_manage_bureau_objective(_function text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT _function = ANY (public.my_bureau_objective_functions())
$$;

REVOKE ALL ON FUNCTION public.my_bureau_objective_functions() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_manage_bureau_objective(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_bureau_objective_functions() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_manage_bureau_objective(text) TO authenticated, service_role;

DROP POLICY bo_insert ON public.bureau_objectives;
DROP POLICY bo_update ON public.bureau_objectives;
DROP POLICY bo_delete ON public.bureau_objectives;
CREATE POLICY bo_insert ON public.bureau_objectives FOR INSERT TO authenticated
  WITH CHECK ((select public.can_manage_bureau_objective(bureau_function)) AND created_by = (select auth.uid()));
CREATE POLICY bo_update ON public.bureau_objectives FOR UPDATE TO authenticated
  USING (public.can_manage_bureau_objective(bureau_function))
  WITH CHECK (public.can_manage_bureau_objective(bureau_function));
CREATE POLICY bo_delete ON public.bureau_objectives FOR DELETE TO authenticated
  USING (public.can_manage_bureau_objective(bureau_function));

DROP POLICY bol_insert ON public.bureau_objective_links;
DROP POLICY bol_delete ON public.bureau_objective_links;
CREATE POLICY bol_insert ON public.bureau_objective_links FOR INSERT TO authenticated
  WITH CHECK (created_by = (select auth.uid()) AND EXISTS (
    SELECT 1 FROM public.bureau_objectives o WHERE o.id = objective_id AND public.can_manage_bureau_objective(o.bureau_function)));
CREATE POLICY bol_delete ON public.bureau_objective_links FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.bureau_objectives o WHERE o.id = objective_id AND public.can_manage_bureau_objective(o.bureau_function)));

-- Validation à deux : « atteint » seulement après la confirmation d'un autre membre du Bureau.
CREATE OR REPLACE FUNCTION public.guard_bureau_objective_validation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid();
BEGIN
  IF me IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'DONE' THEN
      RAISE EXCEPTION 'Un objectif n''est « atteint » qu''après la confirmation d''un autre membre du Bureau.';
    END IF;
    NEW.validated_by := NULL; NEW.validated_at := NULL;
    IF NEW.status = 'TO_CONFIRM' THEN
      NEW.declared_by := me; NEW.declared_at := now(); NEW.progress_percent := 100;
    ELSE
      NEW.declared_by := NULL; NEW.declared_at := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status = 'DONE' THEN
    IF OLD.status = 'DONE' THEN
      NEW.declared_by := OLD.declared_by; NEW.declared_at := OLD.declared_at;
      NEW.validated_by := OLD.validated_by; NEW.validated_at := OLD.validated_at;
    ELSE
      IF OLD.status <> 'TO_CONFIRM' THEN
        RAISE EXCEPTION 'L''objectif doit d''abord être déclaré réalisé par la fonction concernée.';
      END IF;
      IF OLD.declared_by IS NOT DISTINCT FROM me THEN
        RAISE EXCEPTION 'La confirmation doit venir d''un autre membre du Bureau.';
      END IF;
      IF NOT public.is_bureau(me) THEN
        RAISE EXCEPTION 'Réservé aux membres du Bureau.';
      END IF;
      NEW.declared_by := OLD.declared_by; NEW.declared_at := OLD.declared_at;
      NEW.validated_by := me; NEW.validated_at := now();
    END IF;
    NEW.progress_percent := 100;
  ELSIF NEW.status = 'TO_CONFIRM' THEN
    IF OLD.status = 'TO_CONFIRM' THEN
      NEW.declared_by := OLD.declared_by; NEW.declared_at := OLD.declared_at;
    ELSE
      NEW.declared_by := me; NEW.declared_at := now();
    END IF;
    NEW.validated_by := NULL; NEW.validated_at := NULL;
    NEW.progress_percent := 100;
  ELSE
    NEW.declared_by := NULL; NEW.declared_at := NULL;
    NEW.validated_by := NULL; NEW.validated_at := NULL;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_bureau_objective_validation() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER a_guard_objective_validation BEFORE INSERT OR UPDATE ON public.bureau_objectives
  FOR EACH ROW EXECUTE FUNCTION public.guard_bureau_objective_validation();

CREATE OR REPLACE FUNCTION public.notify_bureau_objective_validation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status = 'TO_CONFIRM' AND (TG_OP = 'INSERT' OR OLD.status <> 'TO_CONFIRM') THEN
    INSERT INTO public.in_app_notifications(recipient_id, sender_id, kind, title, message, link_url, entity_type, entity_id)
    SELECT b.user_id, NEW.declared_by, 'OBJECTIVE_TO_CONFIRM', 'Un objectif du Bureau attend votre confirmation',
      '« ' || NEW.title || ' » a été déclaré réalisé. Il sera atteint dès qu''un autre membre du Bureau l''aura confirmé.',
      '/member', 'bureau_objective', NEW.id
    FROM (SELECT DISTINCT ur.user_id FROM public.user_roles ur JOIN public.roles r ON r.id = ur.role_id WHERE r.code = 'ADMIN_BUREAU') b
    WHERE b.user_id IS DISTINCT FROM NEW.declared_by;
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'DONE' AND OLD.status <> 'DONE' AND NEW.validated_by IS NOT NULL THEN
    INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
    VALUES (NEW.validated_by, 'bureau_objective.confirmed', 'bureau_objective', NEW.id,
      jsonb_build_object('declared_by', NEW.declared_by, 'bureau_function', NEW.bureau_function));
    IF NEW.declared_by IS NOT NULL AND NEW.declared_by <> NEW.validated_by THEN
      INSERT INTO public.in_app_notifications(recipient_id, sender_id, kind, title, message, link_url, entity_type, entity_id)
      VALUES (NEW.declared_by, NEW.validated_by, 'OBJECTIVE_CONFIRMED', 'Votre objectif est confirmé',
        '« ' || NEW.title || ' » est maintenant atteint : un autre membre du Bureau l''a confirmé.',
        '/member', 'bureau_objective', NEW.id);
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_bureau_objective_validation() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER z_notify_objective_validation AFTER INSERT OR UPDATE OF status ON public.bureau_objectives
  FOR EACH ROW EXECUTE FUNCTION public.notify_bureau_objective_validation();

-- Confirmation par un autre membre du Bureau, quelle que soit sa fonction.
CREATE OR REPLACE FUNCTION public.confirm_bureau_objective(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); _status text; _declared uuid;
BEGIN
  IF me IS NULL OR NOT public.is_bureau(me) THEN
    RAISE EXCEPTION 'Réservé aux membres du Bureau.';
  END IF;
  SELECT status, declared_by INTO _status, _declared FROM public.bureau_objectives WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Objectif introuvable.'; END IF;
  IF _status <> 'TO_CONFIRM' THEN RAISE EXCEPTION 'Cet objectif n''attend pas de confirmation.'; END IF;
  IF _declared IS NOT DISTINCT FROM me THEN RAISE EXCEPTION 'La confirmation doit venir d''un autre membre du Bureau.'; END IF;
  UPDATE public.bureau_objectives SET status = 'DONE' WHERE id = _id;
END $$;
REVOKE ALL ON FUNCTION public.confirm_bureau_objective(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_bureau_objective(uuid) TO authenticated, service_role;