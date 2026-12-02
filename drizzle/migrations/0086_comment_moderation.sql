ALTER TABLE public.comments
  ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'VISIBLE',
  ADD COLUMN IF NOT EXISTS report_reason text,
  ADD COLUMN IF NOT EXISTS reported_by uuid,
  ADD COLUMN IF NOT EXISTS reported_at timestamptz,
  ADD COLUMN IF NOT EXISTS moderation_note text,
  ADD COLUMN IF NOT EXISTS moderated_by uuid,
  ADD COLUMN IF NOT EXISTS moderated_at timestamptz;
ALTER TABLE public.comments ADD CONSTRAINT comments_moderation_status_check CHECK (moderation_status IN ('VISIBLE','REPORTED','HIDDEN'));
CREATE INDEX IF NOT EXISTS comments_moderation_idx ON public.comments (moderation_status) WHERE moderation_status <> 'VISIBLE';

CREATE OR REPLACE FUNCTION public.guard_comment_moderation() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF coalesce(current_setting('app.comment_moderation', true),'') = 'on' OR auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.moderation_status := 'VISIBLE'; NEW.report_reason := NULL; NEW.reported_by := NULL; NEW.reported_at := NULL;
    NEW.moderation_note := NULL; NEW.moderated_by := NULL; NEW.moderated_at := NULL;
    RETURN NEW;
  END IF;
  IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
     OR NEW.report_reason IS DISTINCT FROM OLD.report_reason OR NEW.reported_by IS DISTINCT FROM OLD.reported_by
     OR NEW.reported_at IS DISTINCT FROM OLD.reported_at OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note
     OR NEW.moderated_by IS DISTINCT FROM OLD.moderated_by OR NEW.moderated_at IS DISTINCT FROM OLD.moderated_at THEN
    RAISE EXCEPTION 'La modération passe uniquement par le signalement ou la décision du Bureau.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_comment_moderation ON public.comments;
CREATE TRIGGER trg_guard_comment_moderation BEFORE INSERT OR UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.guard_comment_moderation();

DROP POLICY IF EXISTS comments_select ON public.comments;
CREATE POLICY comments_select ON public.comments FOR SELECT TO authenticated USING (
  author_id = auth.uid() OR public.is_bureau(auth.uid()) OR (
    moderation_status <> 'HIDDEN'
    AND public.can_view_comment_target(auth.uid(), entity_type, entity_id)
    AND sensitivity <> 'SENSIBLE'));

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
    'Un message de discussion a été signalé et attend votre regard bienveillant.', 'comment', _comment_id, '/validations');
END $$;

CREATE OR REPLACE FUNCTION public.moderate_comment(_comment_id uuid, _action text, _note text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.comments; uid uuid := auth.uid(); n text := nullif(btrim(coalesce(_note,'')),'');
BEGIN
  IF uid IS NULL OR NOT public.is_bureau(uid) THEN RAISE EXCEPTION 'Action réservée au Bureau.' USING ERRCODE='42501'; END IF;
  IF _action NOT IN ('HIDE','RESTORE') THEN RAISE EXCEPTION 'Action inconnue.' USING ERRCODE='22023'; END IF;
  IF _action = 'HIDE' AND (n IS NULL OR length(n) < 3) THEN RAISE EXCEPTION 'Expliquez brièvement pourquoi le message est masqué.' USING ERRCODE='22023'; END IF;
  SELECT * INTO c FROM public.comments WHERE id = _comment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Message introuvable.' USING ERRCODE='42501'; END IF;
  PERFORM set_config('app.comment_moderation','on',true);
  UPDATE public.comments SET
    moderation_status = CASE WHEN _action='HIDE' THEN 'HIDDEN' ELSE 'VISIBLE' END,
    moderation_note = n, moderated_by = uid, moderated_at = now(),
    report_reason = CASE WHEN _action='RESTORE' THEN NULL ELSE report_reason END,
    reported_by = CASE WHEN _action='RESTORE' THEN NULL ELSE reported_by END,
    reported_at = CASE WHEN _action='RESTORE' THEN NULL ELSE reported_at END
  WHERE id=_comment_id;
  PERFORM set_config('app.comment_moderation','off',true);
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, old_values, new_values)
    VALUES (uid, 'comment.moderated', 'comment', _comment_id,
      jsonb_build_object('status', c.moderation_status, 'report_reason', c.report_reason),
      jsonb_build_object('action', _action, 'note', n));
  IF _action = 'HIDE' AND c.author_id <> uid THEN
    PERFORM public.notify_member(c.author_id, uid, 'COMMENT_MODERATED', 'Votre message a été masqué',
      'Le Bureau a masqué l''un de vos messages : ' || n, 'comment', _comment_id, NULL, NULL);
  END IF;
END $$;

REVOKE EXECUTE ON FUNCTION public.report_comment(uuid, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.moderate_comment(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.report_comment(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_comment(uuid, text, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_comment_moderation() FROM public, anon, authenticated;