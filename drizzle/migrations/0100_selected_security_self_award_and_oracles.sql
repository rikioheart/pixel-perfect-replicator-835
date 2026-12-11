CREATE OR REPLACE FUNCTION public.guard_contest_winners()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); w text := lower(COALESCE(NEW.winners::text,'')); n text;
BEGIN
  IF me IS NULL OR (TG_OP='UPDATE' AND NEW.winners IS NOT DISTINCT FROM OLD.winners) OR NEW.winners IS NULL THEN RETURN NEW; END IF;
  FOR n IN SELECT lower(trim(x)) FROM public.profiles p, unnest(ARRAY[p.display_name, concat_ws(' ',p.first_name,p.last_name), concat_ws(' ',p.last_name,p.first_name)]) x
            WHERE p.id = me AND length(trim(COALESCE(x,''))) >= 3 LOOP
    IF position(n IN w) > 0 THEN
      RAISE EXCEPTION 'Vous ne pouvez pas vous désigner gagnant : un autre membre du Bureau doit saisir ce résultat' USING ERRCODE='42501';
    END IF;
  END LOOP;
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, old_values, new_values)
  VALUES (me, 'contest.winners_set', 'contest', NEW.id,
    CASE WHEN TG_OP='UPDATE' THEN jsonb_build_object('winners', to_jsonb(OLD.winners)) END, jsonb_build_object('winners', to_jsonb(NEW.winners)));
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_contest_winners() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS a_guard_contest_winners ON public.contests;
CREATE TRIGGER a_guard_contest_winners BEFORE INSERT OR UPDATE ON public.contests FOR EACH ROW EXECUTE FUNCTION public.guard_contest_winners();

CREATE OR REPLACE FUNCTION public.guard_loyalty_card()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND pg_trigger_depth() < 2 THEN
    IF TG_OP='INSERT' THEN NEW.total_stamps := 0;
    ELSIF NEW.total_stamps IS DISTINCT FROM OLD.total_stamps OR NEW.member_id IS DISTINCT FROM OLD.member_id OR NEW.qr_code IS DISTINCT FROM OLD.qr_code THEN
      RAISE EXCEPTION 'Le total de tampons se calcule uniquement à partir des tampons enregistrés' USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_loyalty_card() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS a_guard_loyalty_card ON public.loyalty_cards;
CREATE TRIGGER a_guard_loyalty_card BEFORE INSERT OR UPDATE ON public.loyalty_cards FOR EACH ROW EXECUTE FUNCTION public.guard_loyalty_card();

CREATE OR REPLACE FUNCTION public.grant_loyalty_on_event_validation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record;
BEGIN
  IF NEW.status IN ('VALIDATED','COMPLETED','DONE','TERMINE') AND COALESCE(OLD.status,'') IS DISTINCT FROM NEW.status THEN
    FOR p IN SELECT DISTINCT user_id, activity_id FROM public.participations
      WHERE event_id = NEW.id AND registration_status IN ('ATTENDED','VALIDATED')
        AND user_id IS DISTINCT FROM auth.uid()
        AND (validated_by IS NULL OR validated_by <> user_id)
    LOOP
      PERFORM public.apply_loyalty_rules(p.user_id, p.activity_id, NEW.id);
    END LOOP;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.grant_loyalty_on_event_validation() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.contribution_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE moderator boolean := public.is_bureau(auth.uid())
  OR (OLD.project_id IS NOT NULL AND public.is_project_coordinator(auth.uid(), OLD.project_id));
BEGIN
  IF NOT moderator THEN
    IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
      NEW.status = 'CANCELLED' OR (NEW.status IN ('IN_PROGRESS','COMPLETED','BLOCKED') AND OLD.status IN ('ACCEPTED','IN_PROGRESS','BLOCKED'))
    ) THEN RAISE EXCEPTION 'Seul le Bureau ou le coordinateur du projet peut changer ce statut'; END IF;
    NEW.bureau_reply := OLD.bureau_reply;
  ELSIF NOT public.is_bureau(auth.uid()) THEN
    NEW.project_id := OLD.project_id;
    NEW.user_id := OLD.user_id;
  END IF;
  IF NEW.status = 'ACCEPTED' AND OLD.status <> 'ACCEPTED' AND auth.uid() IS NOT NULL AND NEW.user_id = auth.uid() THEN
    RAISE EXCEPTION 'Une autre personne doit accepter votre propre proposition' USING ERRCODE='42501';
  END IF;
  IF NEW.status = 'COMPLETED' AND OLD.status <> 'COMPLETED' THEN NEW.completed_at := now(); END IF;
  IF NEW.status = 'ACCEPTED' AND OLD.status <> 'ACCEPTED' AND NEW.project_id IS NOT NULL THEN
    INSERT INTO public.project_members (project_id, user_id, project_role, participation_status)
    VALUES (NEW.project_id, NEW.user_id, CASE WHEN NEW.contribution_type = 'REFERENT' THEN 'REFERENT' ELSE 'CONTRIBUTEUR' END, 'ACTIVE')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.contribution_guard() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.guard_task_self_validation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid();
BEGIN
  IF me IS NOT NULL AND NEW.status IN ('COMPLETED','VALIDATED') AND NEW.status IS DISTINCT FROM OLD.status
     AND (OLD.assigned_user_id = me OR EXISTS (SELECT 1 FROM public.task_assignees a WHERE a.task_id = OLD.id AND a.user_id = me)) THEN
    RAISE EXCEPTION 'Une autre personne responsable doit valider une tâche qui vous est confiée' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_task_self_validation() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS a_guard_task_self_validation ON public.tasks;
CREATE TRIGGER a_guard_task_self_validation BEFORE UPDATE OF status ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.guard_task_self_validation();

CREATE OR REPLACE FUNCTION public.guard_blog_self_publication()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.status = 'PUBLISHED' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'PUBLISHED')
     AND NEW.author_id = auth.uid() THEN
    RAISE EXCEPTION 'Un autre membre du Bureau doit relire et publier votre article' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_blog_self_publication() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS a_guard_blog_self_publication ON public.blog_posts;
CREATE TRIGGER a_guard_blog_self_publication BEFORE INSERT OR UPDATE OF status ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.guard_blog_self_publication();

CREATE OR REPLACE FUNCTION public.can_validate_task(_user uuid, _task_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (auth.uid() IS NULL OR _user = auth.uid() OR public.is_bureau(auth.uid()))
    AND EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = _task_id
      AND public.task_validator(_user, t.project_id, t.created_by, t.assigned_user_id))
$$;
CREATE OR REPLACE FUNCTION public.can_view_activity(_user_id uuid, _activity_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL AND (auth.uid() IS NULL OR _user_id = auth.uid() OR public.is_bureau(auth.uid())) AND EXISTS (
    SELECT 1 FROM public.activities a WHERE a.id = _activity_id AND (
      public.is_bureau(_user_id)
      OR a.created_by = _user_id OR a.referent_id = _user_id OR a.professional_id = _user_id
      OR _user_id = ANY(coalesce(a.professional_ids, '{}'::uuid[]))
      OR EXISTS (SELECT 1 FROM public.participations p WHERE p.activity_id = a.id AND p.user_id = _user_id)
      OR (upper(coalesce(a.status,'')) NOT IN ('DRAFT','ARCHIVED','CANCELLED') AND public.is_active_member(_user_id))
    ));
$$;
CREATE OR REPLACE FUNCTION public.can_see_inventory(_user_id uuid, _visibility text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (auth.uid() IS NULL OR _user_id = auth.uid() OR public.is_bureau(auth.uid())) AND (
    public.is_bureau(_user_id)
    OR (_visibility = 'MEMBERS' AND public.is_active_member(_user_id))
    OR (_visibility IN ('PROS', 'MEMBERS') AND public.is_professional(_user_id)))
$$;

CREATE OR REPLACE FUNCTION public.revoke_feed_on_account_end()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (NEW.membership_status IN ('EXCLUDED','REFUSED') AND NEW.membership_status IS DISTINCT FROM OLD.membership_status)
     OR (NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL) THEN
    DELETE FROM public.calendar_feeds WHERE user_id = NEW.id;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.revoke_feed_on_account_end() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS z_revoke_feed_on_account_end ON public.profiles;
CREATE TRIGGER z_revoke_feed_on_account_end AFTER UPDATE OF membership_status, deleted_at ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.revoke_feed_on_account_end();
DELETE FROM public.calendar_feeds f USING public.profiles p WHERE p.id = f.user_id AND (p.membership_status IN ('EXCLUDED','REFUSED') OR p.deleted_at IS NOT NULL);