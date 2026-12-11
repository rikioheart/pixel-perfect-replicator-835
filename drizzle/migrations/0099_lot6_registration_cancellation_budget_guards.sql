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

  PERFORM set_config('lvdc.cancel_sync', 'on', true);
  IF _activity_id IS NOT NULL THEN
    UPDATE public.activities SET status = 'CANCELLED', cancellation_reason = _reason, cancelled_at = now(), cancelled_by = me WHERE id = _activity_id;
  ELSE
    UPDATE public.events SET status = 'CANCELLED', cancellation_reason = _reason, cancelled_at = now(), cancelled_by = me WHERE id = _event_id;
  END IF;
  PERFORM set_config('lvdc.cancel_sync', '', true);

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

DO $$ DECLARE cols text; BEGIN
  SELECT string_agg(quote_ident(column_name), ',') INTO cols FROM information_schema.columns
   WHERE table_schema='public' AND table_name='projects' AND column_name NOT IN ('budget_amount','budget_alerted_at');
  EXECUTE 'REVOKE SELECT ON public.projects FROM authenticated, anon';
  EXECUTE 'GRANT SELECT (' || cols || ') ON public.projects TO authenticated';
END $$;

DROP INDEX IF EXISTS public.participations_user_activity_uq;
DROP INDEX IF EXISTS public.participations_user_event_uq;
CREATE UNIQUE INDEX participations_user_activity_uq ON public.participations (user_id, activity_id)
  WHERE activity_id IS NOT NULL AND registration_status NOT IN ('CANCELLED','REJECTED');
CREATE UNIQUE INDEX participations_user_event_uq ON public.participations (user_id, event_id)
  WHERE event_id IS NOT NULL AND registration_status NOT IN ('CANCELLED','REJECTED');

CREATE OR REPLACE FUNCTION public.guard_participation_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _me uuid := auth.uid();
  _stamp boolean := COALESCE(current_setting('lvdc.manual_stamp_sync', true),'')='on';
  _sync boolean := COALESCE(current_setting('lvdc.registration_sync', true),'')='on';
  _open boolean; _cap int; _used int; _people int;
BEGIN
  IF _me IS NULL OR _stamp THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' THEN
    IF NOT (public.is_active_member(NEW.user_id) OR public.is_bureau(NEW.user_id)) THEN
      RAISE EXCEPTION 'Votre adhésion doit être validée avant de vous inscrire' USING ERRCODE='42501';
    END IF;
    IF NEW.activity_id IS NOT NULL THEN
      SELECT (a.created_by = NEW.user_id OR a.referent_id = NEW.user_id OR a.professional_id = NEW.user_id
              OR NEW.user_id = ANY(COALESCE(a.professional_ids,'{}'::uuid[]))
              OR upper(COALESCE(a.status,'')) NOT IN ('DRAFT','ARCHIVED','CANCELLED')) INTO _open
        FROM public.activities a WHERE a.id = NEW.activity_id;
    ELSE
      SELECT (e.created_by = NEW.user_id OR upper(COALESCE(e.visibility,'')) <> 'BUREAU') INTO _open
        FROM public.events e WHERE e.id = NEW.event_id;
    END IF;
    IF NOT COALESCE(_open,false) AND NOT public.is_bureau(_me) THEN
      RAISE EXCEPTION 'Ce rendez-vous n''est pas ouvert à votre inscription' USING ERRCODE='42501';
    END IF;
    IF NOT _sync THEN
      IF NEW.registration_status NOT IN ('PENDING','WAITLIST') THEN NEW.registration_status := 'PENDING'; END IF;
      NEW.validated_at := NULL; NEW.validated_by := NULL;
    END IF;
    RETURN NEW;
  END IF;

  NEW.user_id := OLD.user_id; NEW.activity_id := OLD.activity_id; NEW.event_id := OLD.event_id; NEW.household_id := OLD.household_id;
  IF NEW.registration_status IS DISTINCT FROM OLD.registration_status THEN
    IF NOT ((OLD.registration_status = 'PENDING' AND NEW.registration_status IN ('CONFIRMED','REJECTED','CANCELLED','WAITLIST'))
         OR (OLD.registration_status = 'WAITLIST' AND NEW.registration_status IN ('CONFIRMED','PENDING','CANCELLED','REJECTED'))
         OR (OLD.registration_status = 'CONFIRMED' AND NEW.registration_status IN ('CANCELLED','ATTENDED','VALIDATED'))
         OR (OLD.registration_status = 'ATTENDED' AND NEW.registration_status = 'VALIDATED')) THEN
      RAISE EXCEPTION 'Changement impossible : % vers %. Une inscription annulée ou refusée se refait par une nouvelle demande.',
        OLD.registration_status, NEW.registration_status USING ERRCODE='42501';
    END IF;
    IF _sync THEN RETURN NEW; END IF;
    IF NEW.registration_status = 'CANCELLED' AND OLD.user_id = _me THEN
      NEW.validated_at := OLD.validated_at; NEW.validated_by := OLD.validated_by; RETURN NEW;
    END IF;
    IF OLD.user_id = _me THEN
      RAISE EXCEPTION 'Une autre personne responsable doit décider de votre propre inscription' USING ERRCODE='42501';
    END IF;
    IF NOT public.can_validate_registration(_me, OLD.activity_id, OLD.event_id) THEN
      RAISE EXCEPTION 'Cette décision revient au référent, à l''organisateur ou au Bureau' USING ERRCODE='42501';
    END IF;
    IF NEW.registration_status = 'CONFIRMED' AND OLD.registration_status = 'WAITLIST' THEN
      IF OLD.activity_id IS NOT NULL THEN SELECT capacity INTO _cap FROM public.activities WHERE id = OLD.activity_id FOR UPDATE;
      ELSE SELECT capacity INTO _cap FROM public.events WHERE id = OLD.event_id FOR UPDATE; END IF;
      _used := public.occupied_spots(OLD.activity_id, OLD.event_id);
      SELECT GREATEST(1, count(*))::int INTO _people FROM public.participation_members WHERE participation_id = OLD.id;
      IF _cap IS NOT NULL AND _used + _people > _cap THEN
        RAISE EXCEPTION 'Complet : plus de place disponible pour confirmer cette inscription' USING ERRCODE='23514';
      END IF;
    END IF;
    NEW.validated_at := now(); NEW.validated_by := _me; RETURN NEW;
  END IF;
  IF NOT _sync THEN NEW.validated_at := OLD.validated_at; NEW.validated_by := OLD.validated_by; END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_participation_status() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.guard_direct_cancellation()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'CANCELLED' AND OLD.status IS DISTINCT FROM 'CANCELLED' AND auth.uid() IS NOT NULL
     AND COALESCE(current_setting('lvdc.cancel_sync', true),'') <> 'on' THEN
    RAISE EXCEPTION 'Utilisez l''action « Annuler » avec un motif : les participants seront prévenus' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_direct_cancellation() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS a_guard_direct_cancellation ON public.activities;
CREATE TRIGGER a_guard_direct_cancellation BEFORE UPDATE OF status ON public.activities FOR EACH ROW EXECUTE FUNCTION public.guard_direct_cancellation();
DROP TRIGGER IF EXISTS a_guard_direct_cancellation ON public.events;
CREATE TRIGGER a_guard_direct_cancellation BEFORE UPDATE OF status ON public.events FOR EACH ROW EXECUTE FUNCTION public.guard_direct_cancellation();

CREATE OR REPLACE FUNCTION public.calendar_feed_items(_token text)
RETURNS TABLE(uid text, title text, start_at timestamptz, end_at timestamptz, location text, link text, cancelled boolean, updated_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid;
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{48}$' THEN RETURN; END IF;
  SELECT f.user_id INTO _uid FROM public.calendar_feeds f WHERE f.token_hash = encode(sha256(convert_to(_token,'UTF8')), 'hex');
  IF _uid IS NULL OR NOT (public.is_active_member(_uid) OR public.is_bureau(_uid)) THEN RETURN; END IF;
  RETURN QUERY
  WITH mine AS (
    SELECT p.activity_id, p.event_id, p.registration_status, p.updated_at FROM public.participations p
    WHERE (p.user_id = _uid OR EXISTS (SELECT 1 FROM public.participation_members m WHERE m.participation_id = p.id AND m.user_id = _uid))
      AND p.registration_status IN ('CONFIRMED','ATTENDED','VALIDATED','CANCELLED')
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