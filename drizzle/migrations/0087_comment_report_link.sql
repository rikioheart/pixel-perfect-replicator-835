CREATE OR REPLACE FUNCTION public.report_comment(_comment_id uuid, _reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.comments; uid uuid := auth.uid(); r text := btrim(coalesce(_reason,''));
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Connexion requise.' USING ERRCODE='42501'; END IF;
  IF length(r) < 3 OR length(r) > 500 THEN RAISE EXCEPTION 'Indiquez un motif (3 à 500 caractères).' USING ERRCODE='22023'; END IF;
  SELECT * INTO c FROM public.comments WHERE id = _comment_id;
  IF NOT FOUND OR c.moderation_status = 'HIDDEN'
     OR NOT public.can_view_comment_target(uid, c.entity_type, c.entity_id)
     OR (c.sensitivity = 'SENSIBLE' AND NOT public.is_bureau(uid)) THEN
    RAISE EXCEPTION 'Message introuvable.' USING ERRCODE='42501'; END IF;
  IF c.author_id = uid THEN RAISE EXCEPTION 'Vous ne pouvez pas signaler votre propre message.' USING ERRCODE='42501'; END IF;
  IF c.moderation_status = 'REPORTED' THEN RETURN; END IF;
  PERFORM set_config('app.comment_moderation','on',true);
  UPDATE public.comments SET moderation_status='REPORTED', report_reason=r, reported_by=uid, reported_at=now() WHERE id=_comment_id;
  PERFORM set_config('app.comment_moderation','off',true);
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, new_values)
    VALUES (uid, 'comment.reported', 'comment', _comment_id, jsonb_build_object('reason', r));
  PERFORM public.notify_bureau_members(uid, 'COMMENT_REPORTED', 'Message signalé',
    'Un message de discussion a été signalé et attend votre regard bienveillant.', 'comment', _comment_id, '/admin/validation');
END $$;
REVOKE EXECUTE ON FUNCTION public.report_comment(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.report_comment(uuid, text) TO authenticated;