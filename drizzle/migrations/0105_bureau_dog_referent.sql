CREATE OR REPLACE FUNCTION public.bureau_dogs()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE me uuid := auth.uid(); can_full boolean;
BEGIN
  IF NOT public.is_bureau(me) THEN RAISE EXCEPTION 'Réservé au Bureau'; END IF;
  can_full := public.bureau_dog_full(me);
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object(
    'id', d.id, 'name', d.name, 'breed', d.breed, 'sex', d.sex,
    'household_id', d.household_id, 'household', h.name,
    'owner', COALESCE(p.display_name, trim(concat(p.first_name,' ',p.last_name))),
    'keeper', CASE WHEN k.id IS NOT NULL THEN trim(concat(k.first_name,' ',k.last_name)) END,
    'archived_at', d.archived_at,
    'referents', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', r.professional_id,
        'name', COALESCE(nullif(trim(pp.display_name),''), nullif(trim(rp.display_name),''), nullif(trim(concat_ws(' ', rp.first_name, rp.last_name)),''), 'Professionnel')) ORDER BY r.created_at), '[]'::jsonb)
      FROM public.dog_referents r
      JOIN public.profiles rp ON rp.id = r.professional_id
      LEFT JOIN public.professional_public_profile pp ON pp.profile_id = r.professional_id
      WHERE r.dog_id = d.id),
    'full', can_full, 'private_sections', d.private_sections,
    'info', CASE WHEN can_full AND NOT ('info' = ANY (d.private_sections)) THEN jsonb_build_object(
      'character', d.character, 'needs', d.needs, 'useful_information', d.useful_information,
      'identification', d.identification, 'coat_color', d.coat_color, 'weight_kg', d.weight_kg,
      'arrival_date', d.arrival_date, 'birth_date', d.birth_date, 'sterilization', d.sterilization,
      'living_environment', d.living_environment) END,
    'indicators', CASE WHEN can_full THEN (SELECT COALESCE(jsonb_agg(jsonb_build_object('family', i.family, 'label', i.label)), '[]'::jsonb) FROM public.dog_indicators i WHERE i.dog_id = d.id) END,
    'goals', CASE WHEN can_full AND NOT ('goals' = ANY (d.private_sections)) THEN (SELECT COALESCE(jsonb_agg(jsonb_build_object('title', g.title, 'status', g.status)), '[]'::jsonb) FROM public.dog_goals g WHERE g.dog_id = d.id) END,
    'observations', CASE WHEN can_full AND NOT ('observations' = ANY (d.private_sections)) THEN (SELECT COALESCE(jsonb_agg(jsonb_build_object('body', o.body, 'created_at', o.created_at) ORDER BY o.created_at DESC), '[]'::jsonb) FROM public.dog_observations o WHERE o.dog_id = d.id) END
  ) ORDER BY d.archived_at NULLS FIRST, d.name)
  FROM public.dogs d
  LEFT JOIN public.households h ON h.id = d.household_id
  LEFT JOIN public.profiles p ON p.id = d.owner_id
  LEFT JOIN public.household_children k ON k.id = d.keeper_person_id), '[]'::jsonb);
END $function$;

CREATE OR REPLACE FUNCTION public.bureau_set_dog_referent(_dog_id uuid, _professional_id uuid, _on boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); _owner uuid; _dog text; _pro text;
BEGIN
  IF me IS NULL OR NOT public.is_bureau(me) OR NOT public.bureau_has_permission(me, 'dogs.read_sensitive') THEN
    RAISE EXCEPTION 'Réservé aux membres du Bureau habilités aux dossiers des chiens';
  END IF;
  IF _professional_id = me THEN RAISE EXCEPTION 'Vous ne pouvez pas vous désigner vous-même comme référent'; END IF;
  SELECT d.owner_id, d.name INTO _owner, _dog FROM public.dogs d WHERE d.id = _dog_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Chien introuvable'; END IF;
  SELECT COALESCE(nullif(trim(pp.display_name),''), nullif(trim(p.display_name),''), 'Un professionnel') INTO _pro
    FROM public.profiles p LEFT JOIN public.professional_public_profile pp ON pp.profile_id = p.id WHERE p.id = _professional_id;
  IF _on THEN
    IF NOT public.is_professional(_professional_id) THEN RAISE EXCEPTION 'Le référent doit être un professionnel validé'; END IF;
    INSERT INTO public.dog_referents(dog_id, professional_id, created_by) VALUES (_dog_id, _professional_id, me)
      ON CONFLICT (dog_id, professional_id) DO NOTHING;
    IF NOT FOUND THEN RETURN; END IF;
  ELSE
    DELETE FROM public.dog_referents WHERE dog_id = _dog_id AND professional_id = _professional_id;
    IF NOT FOUND THEN RETURN; END IF;
  END IF;
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  VALUES (me, CASE WHEN _on THEN 'dog.referent.set_by_bureau' ELSE 'dog.referent.removed_by_bureau' END, 'dog', _dog_id, jsonb_build_object('professional_id', _professional_id));
  IF _owner IS NOT NULL AND _owner <> me THEN
    INSERT INTO public.in_app_notifications(recipient_id, sender_id, kind, title, message, link_url, entity_type, entity_id)
    VALUES (_owner, me, 'DOG_REFERENT', CASE WHEN _on THEN 'Un professionnel référent a été proposé pour ' || _dog ELSE 'Un professionnel n''est plus référent de ' || _dog END,
      CASE WHEN _on THEN _pro || ' a été désigné référent par le Bureau. Vous gardez la main : vous pouvez le retirer depuis la fiche de votre chien.'
           ELSE _pro || ' a été retiré des référents par le Bureau.' END,
      '/foyer', 'dog', _dog_id);
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.bureau_set_dog_referent(uuid, uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bureau_set_dog_referent(uuid, uuid, boolean) TO authenticated, service_role;