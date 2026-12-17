CREATE OR REPLACE FUNCTION public.guard_profile_personal() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Soi-même, les traitements serveur (import, création) et la clôture de compte restent possibles.
  IF auth.uid() IS NULL OR auth.uid() = NEW.id OR NEW.deleted_at IS NOT NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.first_name IS DISTINCT FROM OLD.first_name OR NEW.last_name IS DISTINCT FROM OLD.last_name
     OR NEW.display_name IS DISTINCT FROM OLD.display_name OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.phone IS DISTINCT FROM OLD.phone OR NEW.city IS DISTINCT FROM OLD.city
     OR NEW.department IS DISTINCT FROM OLD.department OR NEW.bio IS DISTINCT FROM OLD.bio
     OR NEW.avatar_path IS DISTINCT FROM OLD.avatar_path OR NEW.skills IS DISTINCT FROM OLD.skills
     OR NEW.public_visibility IS DISTINCT FROM OLD.public_visibility THEN
    RAISE EXCEPTION 'Ces informations appartiennent à la personne : envoyez-lui une demande de modification';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_profile_personal() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER a_guard_profile_personal BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_profile_personal();

CREATE OR REPLACE FUNCTION public.request_profile_change(_profile_id uuid, _message text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); msg text := trim(coalesce(_message, ''));
BEGIN
  IF me IS NULL OR NOT public.is_bureau(me) THEN RAISE EXCEPTION 'Réservé au Bureau'; END IF;
  IF _profile_id = me THEN RAISE EXCEPTION 'Vous pouvez modifier directement votre propre fiche'; END IF;
  IF char_length(msg) < 5 OR char_length(msg) > 500 THEN RAISE EXCEPTION 'Précisez la modification souhaitée (5 à 500 caractères)'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _profile_id AND p.deleted_at IS NULL) THEN RAISE EXCEPTION 'Fiche introuvable'; END IF;
  INSERT INTO public.in_app_notifications(recipient_id, sender_id, kind, title, message, link_url, entity_type, entity_id)
  VALUES (_profile_id, me, 'PROFILE_CHANGE_REQUEST', 'Le Bureau vous propose de mettre à jour votre fiche', msg, '/profile', 'profile', _profile_id);
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  VALUES (me, 'profile.change_requested', 'profile', _profile_id, jsonb_build_object('length', char_length(msg)));
END $$;
REVOKE EXECUTE ON FUNCTION public.request_profile_change(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_profile_change(uuid, text) TO authenticated, service_role;