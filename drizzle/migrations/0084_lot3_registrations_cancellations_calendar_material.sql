-- LOT 3 : inscriptions, annulations, flux agenda, demandes de matériel
ALTER TABLE public.activities ADD COLUMN IF NOT EXISTS requires_validation boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cancellation_reason text, ADD COLUMN IF NOT EXISTS cancelled_at timestamptz, ADD COLUMN IF NOT EXISTS cancelled_by uuid;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS requires_validation boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cancellation_reason text, ADD COLUMN IF NOT EXISTS cancelled_at timestamptz, ADD COLUMN IF NOT EXISTS cancelled_by uuid;

UPDATE public.participations SET registration_status = CASE upper(registration_status)
  WHEN 'ANNULE' THEN 'CANCELLED' WHEN 'REFUSE' THEN 'REJECTED' WHEN 'REFUSED' THEN 'REJECTED' ELSE upper(registration_status) END
WHERE registration_status IS DISTINCT FROM upper(registration_status) OR upper(registration_status) IN ('ANNULE','REFUSE','REFUSED');
ALTER TABLE public.participations ADD CONSTRAINT participations_status_chk
  CHECK (registration_status IN ('PENDING','CONFIRMED','WAITLIST','REJECTED','CANCELLED','ATTENDED','VALIDATED')) NOT VALID;
CREATE INDEX IF NOT EXISTS participations_activity_status_idx ON public.participations (activity_id, registration_status, registered_at);
CREATE INDEX IF NOT EXISTS participations_event_status_idx ON public.participations (event_id, registration_status, registered_at);

CREATE OR REPLACE FUNCTION public.can_validate_registration(_user_id uuid, _activity_id uuid, _event_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL AND (public.is_bureau(_user_id)
    OR (_activity_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.activities a WHERE a.id = _activity_id AND _user_id IN (a.referent_id, a.created_by)))
    OR (_event_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = _event_id AND _user_id IN (e.referent_id, e.created_by))))
$$;
REVOKE EXECUTE ON FUNCTION public.can_validate_registration(uuid,uuid,uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_validate_registration(uuid,uuid,uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.occupied_spots(_activity_id uuid, _event_id uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(SUM(GREATEST(1, (SELECT count(*) FROM public.participation_members m WHERE m.participation_id = p.id))), 0)::int
  FROM public.participations p
  WHERE ((_activity_id IS NOT NULL AND p.activity_id = _activity_id) OR (_event_id IS NOT NULL AND p.event_id = _event_id))
    AND p.registration_status IN ('PENDING','CONFIRMED','ATTENDED','VALIDATED')
$$;

CREATE OR REPLACE FUNCTION public.guard_participation_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _me uuid := auth.uid();
BEGIN
  IF _me IS NULL OR public.is_bureau(_me)
     OR COALESCE(current_setting('lvdc.manual_stamp_sync', true),'')='on'
     OR COALESCE(current_setting('lvdc.registration_sync', true),'')='on' THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' THEN
    IF NEW.registration_status NOT IN ('PENDING','WAITLIST') THEN NEW.registration_status := 'PENDING'; END IF;
    NEW.validated_at := NULL; NEW.validated_by := NULL;
    RETURN NEW;
  END IF;
  NEW.user_id := OLD.user_id; NEW.activity_id := OLD.activity_id; NEW.event_id := OLD.event_id; NEW.household_id := OLD.household_id;
  IF NEW.registration_status IS DISTINCT FROM OLD.registration_status THEN
    IF NEW.registration_status = 'CANCELLED' AND OLD.user_id = _me AND OLD.registration_status IN ('PENDING','CONFIRMED','WAITLIST') THEN
      NULL;
    ELSIF NEW.registration_status IN ('CONFIRMED','REJECTED','CANCELLED')
      AND public.can_validate_registration(_me, OLD.activity_id, OLD.event_id) THEN
      NEW.validated_at := now(); NEW.validated_by := _me; RETURN NEW;
    ELSE
      RAISE EXCEPTION 'Cette décision revient au référent, à l''organisateur ou au Bureau';
    END IF;
  END IF;
  NEW.validated_at := OLD.validated_at; NEW.validated_by := OLD.validated_by;
  RETURN NEW;
END $$;

DROP POLICY IF EXISTS participations_select ON public.participations;
CREATE POLICY participations_select ON public.participations FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.can_validate_registration((select auth.uid()), activity_id, event_id));
DROP POLICY IF EXISTS participations_update ON public.participations;
CREATE POLICY participations_update ON public.participations FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()) OR public.can_validate_registration((select auth.uid()), activity_id, event_id))
  WITH CHECK (user_id = (select auth.uid()) OR public.can_validate_registration((select auth.uid()), activity_id, event_id));

CREATE OR REPLACE FUNCTION public.notify_registration_validators(_pid uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record; _title text; _ref uuid; _creator uuid; _link text; _msg text; _kind text; _who text; r uuid;
BEGIN
  SELECT * INTO p FROM public.participations WHERE id = _pid;
  IF NOT FOUND OR p.registration_status NOT IN ('PENDING','CONFIRMED','WAITLIST') THEN RETURN; END IF;
  IF p.activity_id IS NOT NULL THEN
    SELECT title, referent_id, created_by INTO _title, _ref, _creator FROM public.activities WHERE id = p.activity_id;
    _link := '/activities/' || p.activity_id;
  ELSE
    SELECT title, referent_id, created_by INTO _title, _ref, _creator FROM public.events WHERE id = p.event_id;
    _link := '/events/' || p.event_id;
  END IF;
  SELECT COALESCE(NULLIF(display_name,''), first_name, 'Un membre') INTO _who FROM public.profiles WHERE id = p.user_id;
  _who := COALESCE(_who, 'Un membre');
  IF p.registration_status = 'PENDING' THEN
    _kind := 'REGISTRATION_TO_VALIDATE'; _msg := _who || ' souhaite participer à « ' || _title || ' ». Sa demande attend votre validation.';
  ELSIF p.registration_status = 'WAITLIST' THEN
    _kind := 'REGISTRATION_WAITLIST'; _msg := _who || ' rejoint la liste d''attente de « ' || _title || ' ».';
  ELSE
    _kind := 'REGISTRATION_NEW'; _msg := _who || ' est inscrit(e) à « ' || _title || ' ».';
  END IF;
  FOR r IN SELECT DISTINCT x FROM unnest(ARRAY[_ref, _creator]) x WHERE x IS NOT NULL AND NOT public.is_bureau(x) LOOP
    PERFORM public.notify_member(r, p.user_id, _kind, 'Nouvelle inscription', _msg, 'participation', p.id, _link, interval '1 minute');
  END LOOP;
  PERFORM public.notify_bureau_members(p.user_id, _kind, 'Nouvelle inscription', _msg, 'participation', p.id,
    CASE WHEN p.registration_status = 'PENDING' THEN '/admin/validation' ELSE _link END);
END $$;
REVOKE EXECUTE ON FUNCTION public.notify_registration_validators(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.promote_waitlist(_activity_id uuid, _event_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cap int; st text; reqv boolean; _title text; _link text; w record; n int := 0; prev text; newst text;
BEGIN
  IF _activity_id IS NOT NULL THEN
    SELECT capacity, status, requires_validation, title INTO cap, st, reqv, _title FROM public.activities WHERE id = _activity_id FOR UPDATE;
    _link := '/activities/' || _activity_id;
  ELSE
    SELECT capacity, status, requires_validation, title INTO cap, st, reqv, _title FROM public.events WHERE id = _event_id FOR UPDATE;
    _link := '/events/' || _event_id;
  END IF;
  IF st IS NULL OR st = 'CANCELLED' THEN RETURN 0; END IF;
  prev := COALESCE(current_setting('lvdc.registration_sync', true), '');
  PERFORM set_config('lvdc.registration_sync', 'on', true);
  FOR w IN
    SELECT p.id, p.user_id, GREATEST(1, (SELECT count(*) FROM public.participation_members m WHERE m.participation_id = p.id))::int AS need
    FROM public.participations p
    WHERE ((_activity_id IS NOT NULL AND p.activity_id = _activity_id) OR (_event_id IS NOT NULL AND p.event_id = _event_id))
      AND p.registration_status = 'WAITLIST'
    ORDER BY p.registered_at, p.created_at
  LOOP
    EXIT WHEN cap IS NOT NULL AND public.occupied_spots(_activity_id, _event_id) + w.need > cap;
    newst := CASE WHEN reqv THEN 'PENDING' ELSE 'CONFIRMED' END;
    UPDATE public.participations SET registration_status = newst WHERE id = w.id;
    PERFORM public.notify_member(w.user_id, NULL, 'REGISTRATION_PROMOTED', 'Une place s''est libérée',
      CASE WHEN reqv THEN 'Bonne nouvelle : une place s''est libérée pour « ' || _title || ' ». Votre demande passe en validation.'
           ELSE 'Bonne nouvelle : une place s''est libérée pour « ' || _title || ' ». Votre inscription est confirmée.' END,
      'participation', w.id, _link, interval '1 second');
    IF reqv THEN PERFORM public.notify_registration_validators(w.id); END IF;
    n := n + 1;
  END LOOP;
  PERFORM set_config('lvdc.registration_sync', prev, true);
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.promote_waitlist(uuid,uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.participation_after_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF COALESCE(current_setting('lvdc.registration_sync', true),'') <> 'on' THEN PERFORM public.notify_registration_validators(NEW.id); END IF;
    RETURN NEW;
  END IF;
  IF OLD.registration_status IN ('PENDING','CONFIRMED') AND (TG_OP = 'DELETE' OR NEW.registration_status IN ('CANCELLED','REJECTED','WAITLIST')) THEN
    PERFORM public.promote_waitlist(OLD.activity_id, OLD.event_id);
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.registration_status IS DISTINCT FROM OLD.registration_status
     AND NEW.registration_status IN ('CONFIRMED','REJECTED') AND NEW.validated_by IS NOT NULL THEN
    PERFORM public.notify_member(NEW.user_id, NEW.validated_by, 'REGISTRATION_DECISION',
      CASE WHEN NEW.registration_status = 'CONFIRMED' THEN 'Inscription confirmée' ELSE 'Inscription non retenue' END,
      CASE WHEN NEW.registration_status = 'CONFIRMED' THEN 'Votre inscription est confirmée. À bientôt !'
           ELSE 'Votre inscription n''a pas pu être retenue cette fois-ci.' || COALESCE(' Message : ' || NULLIF(NEW.notes,''), '') END,
      'participation', NEW.id,
      CASE WHEN NEW.activity_id IS NOT NULL THEN '/activities/' || NEW.activity_id ELSE '/events/' || NEW.event_id END, interval '1 second');
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;
REVOKE EXECUTE ON FUNCTION public.participation_after_change() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS z_participation_after_change ON public.participations;
CREATE TRIGGER z_participation_after_change AFTER INSERT OR UPDATE OF registration_status OR DELETE ON public.participations
  FOR EACH ROW EXECUTE FUNCTION public.participation_after_change();

CREATE OR REPLACE FUNCTION public.capacity_after_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status <> 'CANCELLED' AND (NEW.capacity IS NULL OR NEW.capacity > COALESCE(OLD.capacity, 0)) AND NEW.capacity IS DISTINCT FROM OLD.capacity THEN
    IF TG_TABLE_NAME = 'activities' THEN PERFORM public.promote_waitlist(NEW.id, NULL); ELSE PERFORM public.promote_waitlist(NULL, NEW.id); END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.capacity_after_change() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS z_activity_capacity ON public.activities;
CREATE TRIGGER z_activity_capacity AFTER UPDATE OF capacity ON public.activities FOR EACH ROW EXECUTE FUNCTION public.capacity_after_change();
DROP TRIGGER IF EXISTS z_event_capacity ON public.events;
CREATE TRIGGER z_event_capacity AFTER UPDATE OF capacity ON public.events FOR EACH ROW EXECUTE FUNCTION public.capacity_after_change();

CREATE OR REPLACE FUNCTION public.register_participation(_activity_id uuid, _event_id uuid, _household_id uuid, _user_ids uuid[], _child_ids uuid[], _dog_ids uuid[], _notes text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  me uuid := auth.uid();
  cap int; wl boolean; pol text; maxd int; reqv boolean; tst text;
  used int; people int; ndogs int; st text; pid uuid; u uuid; c uuid; d uuid; prev text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
  IF (_activity_id IS NULL) = (_event_id IS NULL) THEN RAISE EXCEPTION 'Choisissez une activité OU un événement'; END IF;
  IF _household_id IS NOT NULL AND NOT public.is_household_member(me, _household_id) THEN
    RAISE EXCEPTION 'Ce foyer ne vous appartient pas';
  END IF;
  IF _activity_id IS NOT NULL THEN
    SELECT capacity, waitlist_enabled, dog_policy, max_dogs, requires_validation, status INTO cap, wl, pol, maxd, reqv, tst FROM public.activities WHERE id = _activity_id FOR UPDATE;
  ELSE
    SELECT capacity, waitlist_enabled, dog_policy, max_dogs, requires_validation, status INTO cap, wl, pol, maxd, reqv, tst FROM public.events WHERE id = _event_id FOR UPDATE;
  END IF;
  IF pol IS NULL THEN RAISE EXCEPTION 'Activité ou événement introuvable'; END IF;
  IF tst = 'CANCELLED' THEN RAISE EXCEPTION 'Ce rendez-vous a été annulé : les inscriptions sont fermées'; END IF;

  _user_ids := COALESCE(_user_ids, '{}'); _child_ids := COALESCE(_child_ids, '{}'); _dog_ids := COALESCE(_dog_ids, '{}');
  IF cardinality(_user_ids) = 0 AND cardinality(_child_ids) = 0 THEN _user_ids := ARRAY[me]; END IF;

  FOREACH u IN ARRAY _user_ids LOOP
    IF u <> me AND (_household_id IS NULL OR NOT public.is_household_member(u, _household_id)) THEN
      RAISE EXCEPTION 'Participant hors du foyer';
    END IF;
    IF EXISTS (SELECT 1 FROM public.participation_members m JOIN public.participations p ON p.id = m.participation_id
      WHERE m.user_id = u AND ((_activity_id IS NOT NULL AND p.activity_id = _activity_id) OR (_event_id IS NOT NULL AND p.event_id = _event_id))
        AND p.registration_status NOT IN ('CANCELLED','REJECTED')) THEN
      RAISE EXCEPTION 'Une personne sélectionnée est déjà inscrite';
    END IF;
  END LOOP;
  FOREACH c IN ARRAY _child_ids LOOP
    IF NOT EXISTS (SELECT 1 FROM public.household_children hc WHERE hc.id = c AND hc.household_id = _household_id) THEN
      RAISE EXCEPTION 'Enfant hors du foyer';
    END IF;
  END LOOP;

  ndogs := cardinality(_dog_ids);
  IF pol = 'NONE' AND ndogs > 0 THEN RAISE EXCEPTION 'Cette activité se fait sans chien'; END IF;
  IF pol = 'REQUIRED' AND ndogs = 0 THEN RAISE EXCEPTION 'Cette activité nécessite un chien'; END IF;
  IF pol IN ('OPTIONAL','REQUIRED') AND ndogs > 1 AND maxd IS NULL THEN RAISE EXCEPTION 'Un seul chien par inscription'; END IF;
  IF maxd IS NOT NULL AND ndogs > maxd THEN RAISE EXCEPTION 'Maximum % chien(s) par inscription', maxd; END IF;
  FOREACH d IN ARRAY _dog_ids LOOP
    IF NOT public.can_manage_dog(me, d) THEN RAISE EXCEPTION 'Chien non autorisé'; END IF;
  END LOOP;

  people := cardinality(_user_ids) + cardinality(_child_ids);
  used := public.occupied_spots(_activity_id, _event_id);
  IF cap IS NULL OR used + people <= cap THEN st := CASE WHEN reqv THEN 'PENDING' ELSE 'CONFIRMED' END;
  ELSIF wl THEN st := 'WAITLIST';
  ELSE RAISE EXCEPTION 'Complet : plus de place disponible';
  END IF;

  prev := COALESCE(current_setting('lvdc.registration_sync', true), '');
  PERFORM set_config('lvdc.registration_sync', 'on', true);
  INSERT INTO public.participations (user_id, household_id, activity_id, event_id, role, registration_status, notes)
  VALUES (me, _household_id, _activity_id, _event_id, 'PARTICIPANT', st, NULLIF(trim(_notes), ''))
  RETURNING id INTO pid;
  FOREACH u IN ARRAY _user_ids LOOP INSERT INTO public.participation_members (participation_id, user_id, role) VALUES (pid, u, 'ADULT'); END LOOP;
  FOREACH c IN ARRAY _child_ids LOOP INSERT INTO public.participation_members (participation_id, household_child_id, role) VALUES (pid, c, 'CHILD'); END LOOP;
  FOREACH d IN ARRAY _dog_ids LOOP INSERT INTO public.participation_dogs (participation_id, dog_id) VALUES (pid, d); END LOOP;
  PERFORM set_config('lvdc.registration_sync', prev, true);
  PERFORM public.notify_registration_validators(pid);
  RETURN jsonb_build_object('participation_id', pid, 'status', st);
END $function$;

CREATE OR REPLACE FUNCTION public.cancel_activity_or_event(_activity_id uuid, _event_id uuid, _reason text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); _title text; _st text; _link text; _terrain uuid; prev text; r uuid; nusers int := 0; nres int := 0; nterr int := 0;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
  IF (_activity_id IS NULL) = (_event_id IS NULL) THEN RAISE EXCEPTION 'Choisissez une activité OU un événement'; END IF;
  _reason := trim(COALESCE(_reason, ''));
  IF char_length(_reason) < 5 OR char_length(_reason) > 500 THEN RAISE EXCEPTION 'Indiquez un motif (5 à 500 caractères)'; END IF;
  IF NOT public.can_validate_registration(me, _activity_id, _event_id) THEN
    RAISE EXCEPTION 'L''annulation revient au référent, à l''organisateur ou au Bureau';
  END IF;
  IF _activity_id IS NOT NULL THEN
    SELECT title, status, terrain_reservation_id INTO _title, _st, _terrain FROM public.activities WHERE id = _activity_id FOR UPDATE;
    _link := '/activities/' || _activity_id;
  ELSE
    SELECT title, status INTO _title, _st FROM public.events WHERE id = _event_id FOR UPDATE;
    _link := '/events/' || _event_id;
  END IF;
  IF _st IS NULL THEN RAISE EXCEPTION 'Introuvable'; END IF;
  IF _st = 'CANCELLED' THEN RAISE EXCEPTION 'Déjà annulé'; END IF;

  IF _activity_id IS NOT NULL THEN
    UPDATE public.activities SET status = 'CANCELLED', cancellation_reason = _reason, cancelled_at = now(), cancelled_by = me WHERE id = _activity_id;
  ELSE
    UPDATE public.events SET status = 'CANCELLED', cancellation_reason = _reason, cancelled_at = now(), cancelled_by = me WHERE id = _event_id;
  END IF;

  FOR r IN
    SELECT DISTINCT x FROM (
      SELECT p.user_id AS x FROM public.participations p
       WHERE ((_activity_id IS NOT NULL AND p.activity_id = _activity_id) OR (_event_id IS NOT NULL AND p.event_id = _event_id))
         AND p.registration_status IN ('PENDING','CONFIRMED','WAITLIST')
      UNION
      SELECT m.user_id FROM public.participation_members m JOIN public.participations p ON p.id = m.participation_id
       WHERE ((_activity_id IS NOT NULL AND p.activity_id = _activity_id) OR (_event_id IS NOT NULL AND p.event_id = _event_id))
         AND p.registration_status IN ('PENDING','CONFIRMED','WAITLIST')) s WHERE x IS NOT NULL
  LOOP
    PERFORM public.notify_member(r, me, 'ACTIVITY_CANCELLED', 'Rendez-vous annulé',
      '« ' || _title || ' » est annulé. Motif : ' || _reason || ' Merci de votre compréhension.',
      CASE WHEN _activity_id IS NOT NULL THEN 'activity' ELSE 'event' END, COALESCE(_activity_id, _event_id), _link, interval '1 second');
    nusers := nusers + 1;
  END LOOP;

  prev := COALESCE(current_setting('lvdc.registration_sync', true), '');
  PERFORM set_config('lvdc.registration_sync', 'on', true);
  UPDATE public.participations SET registration_status = 'CANCELLED'
   WHERE ((_activity_id IS NOT NULL AND activity_id = _activity_id) OR (_event_id IS NOT NULL AND event_id = _event_id))
     AND registration_status IN ('PENDING','CONFIRMED','WAITLIST');
  PERFORM set_config('lvdc.registration_sync', prev, true);

  UPDATE public.inventory_reservations SET status = 'CANCELLED'
   WHERE ((_activity_id IS NOT NULL AND activity_id = _activity_id) OR (_event_id IS NOT NULL AND event_id = _event_id))
     AND status IN ('REQUESTED','ACTIVE');
  GET DIAGNOSTICS nres = ROW_COUNT;

  UPDATE public.terrain_reservations t SET status = 'CANCELLED'
   WHERE (t.id = _terrain OR (_activity_id IS NOT NULL AND t.activity_id = _activity_id) OR (_event_id IS NOT NULL AND t.event_id = _event_id))
     AND t.status IN ('DRAFT','PENDING','CHANGES_REQUESTED','APPROVED')
     AND (public.is_bureau(me) OR t.requested_by = me);
  GET DIAGNOSTICS nterr = ROW_COUNT;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, new_values, metadata)
  VALUES (me, 'activity.cancelled', CASE WHEN _activity_id IS NOT NULL THEN 'activity' ELSE 'event' END, COALESCE(_activity_id, _event_id),
    jsonb_build_object('status','CANCELLED','reason',_reason), jsonb_build_object('notified', nusers, 'material_released', nres, 'terrain_released', nterr));

  RETURN jsonb_build_object('notified', nusers, 'material_released', nres, 'terrain_released', nterr);
END $$;
REVOKE EXECUTE ON FUNCTION public.cancel_activity_or_event(uuid,uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_activity_or_event(uuid,uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.registrations_to_validate()
RETURNS TABLE(id uuid, activity_id uuid, event_id uuid, target_title text, target_date timestamptz, user_id uuid, member_name text,
  people_count int, dogs_count int, notes text, registration_status text, registered_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.activity_id, p.event_id, COALESCE(a.title, e.title), COALESCE(a.date, e.start_date), p.user_id,
    COALESCE(NULLIF(pr.display_name,''), concat_ws(' ', pr.first_name, pr.last_name), 'Membre'),
    GREATEST(1, (SELECT count(*) FROM public.participation_members m WHERE m.participation_id = p.id))::int,
    (SELECT count(*) FROM public.participation_dogs d WHERE d.participation_id = p.id)::int,
    p.notes, p.registration_status, p.registered_at
  FROM public.participations p
  LEFT JOIN public.activities a ON a.id = p.activity_id
  LEFT JOIN public.events e ON e.id = p.event_id
  LEFT JOIN public.profiles pr ON pr.id = p.user_id
  WHERE p.registration_status = 'PENDING'
    AND COALESCE(a.status, e.status) <> 'CANCELLED'
    AND public.can_validate_registration(auth.uid(), p.activity_id, p.event_id)
  ORDER BY p.registered_at
$$;
REVOKE EXECUTE ON FUNCTION public.registrations_to_validate() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.registrations_to_validate() TO authenticated;

CREATE TABLE IF NOT EXISTS public.calendar_feeds (
  user_id uuid PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.calendar_feeds TO service_role;
ALTER TABLE public.calendar_feeds ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.rotate_calendar_feed()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); tok text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  INSERT INTO public.calendar_feeds (user_id, token_hash) VALUES (me, encode(sha256(convert_to(tok,'UTF8')), 'hex'))
  ON CONFLICT (user_id) DO UPDATE SET token_hash = EXCLUDED.token_hash, created_at = now();
  RETURN tok;
END $$;
CREATE OR REPLACE FUNCTION public.revoke_calendar_feed()
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.calendar_feeds WHERE user_id = auth.uid()
$$;
CREATE OR REPLACE FUNCTION public.has_calendar_feed()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.calendar_feeds WHERE user_id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.rotate_calendar_feed() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.revoke_calendar_feed() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.has_calendar_feed() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.rotate_calendar_feed() TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_calendar_feed() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_calendar_feed() TO authenticated;

CREATE OR REPLACE FUNCTION public.calendar_feed_items(_token text)
RETURNS TABLE(uid text, title text, start_at timestamptz, end_at timestamptz, location text, link text, cancelled boolean, updated_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid;
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{48}$' THEN RETURN; END IF;
  SELECT f.user_id INTO _uid FROM public.calendar_feeds f WHERE f.token_hash = encode(sha256(convert_to(_token,'UTF8')), 'hex');
  IF _uid IS NULL THEN RETURN; END IF;
  RETURN QUERY
  WITH mine AS (
    SELECT p.activity_id, p.event_id, p.registration_status, p.updated_at FROM public.participations p
    WHERE (p.user_id = _uid OR EXISTS (SELECT 1 FROM public.participation_members m WHERE m.participation_id = p.id AND m.user_id = _uid))
      AND p.registration_status IN ('PENDING','CONFIRMED','ATTENDED','VALIDATED','CANCELLED')
  )
  SELECT 'activity-' || a.id::text, a.title, a.date, NULL::timestamptz, NULLIF(concat_ws(', ', a.location, a.address), ''),
         '/activities/' || a.id, (a.status = 'CANCELLED' OR bool_and(m.registration_status = 'CANCELLED')), GREATEST(a.updated_at, max(m.updated_at))
  FROM mine m JOIN public.activities a ON a.id = m.activity_id
  WHERE a.date IS NOT NULL AND a.date > now() - interval '60 days'
  GROUP BY a.id
  UNION ALL
  SELECT 'event-' || e.id::text, e.title, e.start_date, e.end_date, NULLIF(concat_ws(', ', e.location, e.address), ''),
         '/events/' || e.id, (e.status = 'CANCELLED' OR bool_and(m.registration_status = 'CANCELLED')), GREATEST(e.updated_at, max(m.updated_at))
  FROM mine m JOIN public.events e ON e.id = m.event_id
  WHERE e.start_date IS NOT NULL AND e.start_date > now() - interval '60 days'
  GROUP BY e.id;
END $$;
REVOKE EXECUTE ON FUNCTION public.calendar_feed_items(text) FROM public;
GRANT EXECUTE ON FUNCTION public.calendar_feed_items(text) TO anon, authenticated, service_role;

ALTER TABLE public.inventory_reservations
  ADD COLUMN IF NOT EXISTS activity_id uuid REFERENCES public.activities(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS decided_by uuid, ADD COLUMN IF NOT EXISTS decided_at timestamptz;
ALTER TABLE public.inventory_reservations ALTER COLUMN project_id DROP NOT NULL;
ALTER TABLE public.inventory_reservations ADD CONSTRAINT inventory_reservations_context_chk
  CHECK (num_nonnulls(project_id, activity_id, event_id, task_id) >= 1);
ALTER TABLE public.inventory_reservations DROP CONSTRAINT inventory_reservations_status_check;
ALTER TABLE public.inventory_reservations ADD CONSTRAINT inventory_reservations_status_check
  CHECK (status IN ('REQUESTED','ACTIVE','REFUSED','RETURNED','CANCELLED'));
CREATE INDEX IF NOT EXISTS inv_resv_activity_idx ON public.inventory_reservations (activity_id);
CREATE INDEX IF NOT EXISTS inv_resv_event_idx ON public.inventory_reservations (event_id);
CREATE INDEX IF NOT EXISTS inv_resv_task_idx ON public.inventory_reservations (task_id);
CREATE INDEX IF NOT EXISTS inv_resv_created_by_idx ON public.inventory_reservations (created_by);

CREATE OR REPLACE FUNCTION public.can_manage_inventory_context(_user_id uuid, _project_id uuid, _activity_id uuid, _event_id uuid, _task_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL AND (public.is_bureau(_user_id)
    OR (_project_id IS NOT NULL AND public.is_project_coordinator(_user_id, _project_id))
    OR ((_activity_id IS NOT NULL OR _event_id IS NOT NULL) AND public.can_validate_registration(_user_id, _activity_id, _event_id))
    OR (_task_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = _task_id AND (
          t.created_by = _user_id OR t.assigned_user_id = _user_id
          OR EXISTS (SELECT 1 FROM public.task_assignees ta WHERE ta.task_id = t.id AND ta.user_id = _user_id)
          OR (t.project_id IS NOT NULL AND public.is_project_coordinator(_user_id, t.project_id))))))
$$;
REVOKE EXECUTE ON FUNCTION public.can_manage_inventory_context(uuid,uuid,uuid,uuid,uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_inventory_context(uuid,uuid,uuid,uuid,uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS inv_resv_select ON public.inventory_reservations;
DROP POLICY IF EXISTS inv_resv_insert ON public.inventory_reservations;
DROP POLICY IF EXISTS inv_resv_update ON public.inventory_reservations;
CREATE POLICY inv_resv_select ON public.inventory_reservations FOR SELECT TO authenticated
  USING (created_by = (select auth.uid()) OR public.can_manage_inventory_context((select auth.uid()), project_id, activity_id, event_id, task_id));
CREATE POLICY inv_resv_insert ON public.inventory_reservations FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_inventory_context((select auth.uid()), project_id, activity_id, event_id, task_id)
    AND EXISTS (SELECT 1 FROM public.inventory i WHERE i.id = inventory_reservations.inventory_id AND public.can_see_inventory((select auth.uid()), i.visibility)));
CREATE POLICY inv_resv_update ON public.inventory_reservations FOR UPDATE TO authenticated
  USING (created_by = (select auth.uid()) OR public.can_manage_inventory_context((select auth.uid()), project_id, activity_id, event_id, task_id))
  WITH CHECK (created_by = (select auth.uid()) OR public.can_manage_inventory_context((select auth.uid()), project_id, activity_id, event_id, task_id));

CREATE OR REPLACE FUNCTION public.guard_inventory_reservation()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE _stock integer; _reserved integer; _me uuid := auth.uid(); _bureau boolean; _coord boolean;
BEGIN
  _bureau := _me IS NULL OR public.is_bureau(_me);
  IF TG_OP = 'INSERT' THEN
    NEW.created_by := _me; NEW.created_at := now(); NEW.decided_by := NULL; NEW.decided_at := NULL;
    _coord := NEW.project_id IS NOT NULL AND public.is_project_coordinator(_me, NEW.project_id);
    IF NOT _bureau AND NOT _coord THEN NEW.status := 'REQUESTED';
    ELSIF NEW.status NOT IN ('REQUESTED','ACTIVE') THEN NEW.status := 'ACTIVE'; END IF;
  ELSE
    NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    IF NOT _bureau THEN
      NEW.inventory_id := OLD.inventory_id; NEW.project_id := OLD.project_id; NEW.activity_id := OLD.activity_id;
      NEW.event_id := OLD.event_id; NEW.task_id := OLD.task_id;
      _coord := OLD.project_id IS NOT NULL AND public.is_project_coordinator(_me, OLD.project_id);
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NEW.status = 'CANCELLED' AND OLD.status IN ('REQUESTED','ACTIVE') THEN NULL;
        ELSIF NEW.status = 'RETURNED' AND OLD.status = 'ACTIVE' THEN NULL;
        ELSIF _coord AND NEW.status IN ('ACTIVE','REFUSED') AND OLD.status = 'REQUESTED' THEN NULL;
        ELSE RAISE EXCEPTION 'La décision sur une demande de matériel revient au Bureau'; END IF;
      END IF;
      IF NEW.decided_by IS DISTINCT FROM OLD.decided_by OR NEW.decided_at IS DISTINCT FROM OLD.decided_at THEN
        NEW.decided_by := OLD.decided_by; NEW.decided_at := OLD.decided_at;
      END IF;
    END IF;
    IF OLD.status = 'REQUESTED' AND NEW.status IN ('ACTIVE','REFUSED') THEN NEW.decided_by := _me; NEW.decided_at := now(); END IF;
  END IF;

  IF NEW.status <> 'ACTIVE' THEN RETURN NEW; END IF;
  IF current_setting('transaction_isolation') = 'repeatable read' THEN
    RAISE EXCEPTION 'Réservation de matériel impossible dans ce mode de transaction.' USING ERRCODE = '40001';
  END IF;
  SELECT quantity INTO _stock FROM public.inventory WHERE id = NEW.inventory_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Article introuvable.'; END IF;
  _reserved := public.inventory_reserved_quantity(NEW.inventory_id, NEW.start_date, NEW.end_date, CASE WHEN TG_OP = 'UPDATE' THEN OLD.id END);
  IF _reserved + NEW.quantity > _stock THEN
    RAISE EXCEPTION 'Stock insuffisant : % disponible(s) sur cette période, % demandé(s).', GREATEST(_stock - _reserved, 0), NEW.quantity USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.inventory_reservation_after_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _name text;
BEGIN
  SELECT name INTO _name FROM public.inventory WHERE id = NEW.inventory_id;
  IF TG_OP = 'INSERT' AND NEW.status = 'REQUESTED' THEN
    PERFORM public.notify_bureau_members(NEW.created_by, 'MATERIAL_REQUESTED', 'Demande de matériel',
      'Nouvelle demande : ' || NEW.quantity || ' × ' || COALESCE(_name, 'matériel') || '.', 'inventory_reservation', NEW.id, '/inventory');
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'REQUESTED' AND NEW.status IN ('ACTIVE','REFUSED') THEN
    PERFORM public.notify_member(NEW.created_by, NEW.decided_by, 'MATERIAL_DECISION',
      CASE WHEN NEW.status = 'ACTIVE' THEN 'Matériel réservé' ELSE 'Demande de matériel non retenue' END,
      NEW.quantity || ' × ' || COALESCE(_name, 'matériel') || CASE WHEN NEW.status = 'ACTIVE' THEN ' : c''est réservé pour vous.' ELSE ' : la demande n''a pas pu être acceptée.' END,
      'inventory_reservation', NEW.id, '/inventory', interval '1 second');
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.inventory_reservation_after_change() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS z_inventory_reservation_after ON public.inventory_reservations;
CREATE TRIGGER z_inventory_reservation_after AFTER INSERT OR UPDATE OF status ON public.inventory_reservations
  FOR EACH ROW EXECUTE FUNCTION public.inventory_reservation_after_change();