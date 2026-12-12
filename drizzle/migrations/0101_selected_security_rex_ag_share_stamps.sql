CREATE OR REPLACE FUNCTION public.add_task_rex(_task_id uuid, _field text, _note text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); t record; line text; current_text text;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 IF _field IS NULL OR _field NOT IN ('rex_successes','rex_improvements','rex_advice') THEN RAISE EXCEPTION 'Rubrique du retour d’expérience inconnue'; END IF;
 IF char_length(trim(coalesce(_note,'')))<3 OR char_length(trim(_note))>1000 THEN RAISE EXCEPTION 'Le retour doit contenir entre 3 et 1000 caractères.'; END IF;
 SELECT tk.id,tk.title,tk.status,tk.project_id,p.owner_id INTO t FROM public.tasks tk JOIN public.projects p ON p.id=tk.project_id WHERE tk.id=_task_id FOR UPDATE OF p;
 IF NOT FOUND OR t.status<>'COMPLETED' THEN RAISE EXCEPTION 'Une tâche validée dans un projet est nécessaire.'; END IF;
 IF NOT (coalesce(public.is_bureau(uid),false) OR (t.owner_id IS NOT NULL AND t.owner_id=uid) OR coalesce(public.is_project_coordinator(uid,t.project_id),false)) THEN RAISE EXCEPTION 'Réservé au Bureau et aux responsables du projet'; END IF;
 line := '• '||t.title||' — '||trim(_note);
 SELECT CASE _field WHEN 'rex_successes' THEN rex_successes WHEN 'rex_improvements' THEN rex_improvements ELSE rex_advice END INTO current_text FROM public.projects WHERE id=t.project_id;
 IF coalesce(current_text,'')<>'' AND position(line IN current_text)>0 THEN RETURN; END IF;
 current_text := CASE WHEN coalesce(current_text,'')='' THEN line ELSE current_text||E'\n'||line END;
 UPDATE public.projects SET rex_successes=CASE WHEN _field='rex_successes' THEN current_text ELSE rex_successes END, rex_improvements=CASE WHEN _field='rex_improvements' THEN current_text ELSE rex_improvements END, rex_advice=CASE WHEN _field='rex_advice' THEN current_text ELSE rex_advice END WHERE id=t.project_id;
 INSERT INTO public.audit_logs(actor_id,action,entity_type,entity_id,metadata) VALUES(uid,'project.rex_from_task','project',t.project_id,jsonb_build_object('task_id',t.id,'field',_field));
END $function$;

CREATE OR REPLACE FUNCTION public.guard_ag_attendance()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.governance_records WHERE id = NEW.record_id AND kind = 'AG') THEN
    RAISE EXCEPTION 'L''émargement est réservé aux assemblées générales.';
  END IF;
  IF auth.uid() IS NOT NULL AND (NEW.member_id = auth.uid() OR NEW.proxy_holder_id = auth.uid()) THEN
    RAISE EXCEPTION 'Un autre membre du Bureau doit enregistrer votre présence.';
  END IF;
  IF NEW.status = 'REPRESENTED' AND NOT EXISTS (
    SELECT 1 FROM public.ag_attendance
    WHERE record_id = NEW.record_id AND member_id = NEW.proxy_holder_id AND status = 'PRESENT'
  ) THEN
    RAISE EXCEPTION 'Le mandataire doit être émargé présent.';
  END IF;
  IF NEW.status <> 'REPRESENTED' THEN NEW.proxy_holder_id := NULL; END IF;
  NEW.recorded_by := auth.uid();
  NEW.recorded_at := now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.can_share_entity(_user_id uuid, _entity_type text, _entity_id uuid)
 RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_vis text; v_sens text; v_owner uuid;
BEGIN
 IF _user_id IS NULL THEN RETURN false; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id=_user_id) THEN RETURN false; END IF;
 IF NOT (coalesce(public.is_bureau(_user_id),false) OR coalesce(public.is_active_member(_user_id),false)) THEN RETURN false; END IF;
 IF _entity_type='document' THEN
  SELECT d.visibility,d.sensitivity,d.uploaded_by INTO v_vis,v_sens,v_owner FROM public.documents d WHERE d.id=_entity_id;
  IF NOT FOUND THEN RETURN false; END IF;
  IF upper(coalesce(v_vis,''))='BUREAU' OR v_sens='SENSIBLE' OR EXISTS(SELECT 1 FROM public.documents d WHERE d.id=_entity_id AND (d.storage_path IS NOT NULL OR d.context_type IN ('HELP_GUIDE','JOB_SHEET'))) THEN RETURN false; END IF;
  RETURN public.is_bureau(_user_id) OR v_owner=_user_id;
 END IF;
 IF public.is_bureau(_user_id) THEN RETURN true; END IF;
 IF _entity_type='project' THEN
  SELECT p.owner_id INTO v_owner FROM public.projects p WHERE p.id=_entity_id;
  RETURN v_owner IS NOT NULL AND v_owner=_user_id;
 END IF;
 IF _entity_type='event' THEN
  SELECT e.created_by INTO v_owner FROM public.events e WHERE e.id=_entity_id;
  RETURN v_owner IS NOT NULL AND v_owner=_user_id;
 END IF;
 RETURN false;
END $function$;

DROP POLICY IF EXISTS loyalty_stamps_insert ON public.loyalty_stamps;
CREATE POLICY loyalty_stamps_insert ON public.loyalty_stamps FOR INSERT TO authenticated
WITH CHECK (
  public.is_bureau(auth.uid())
  AND NOT EXISTS (SELECT 1 FROM public.loyalty_cards c WHERE c.id = loyalty_stamps.card_id AND c.member_id = auth.uid())
);