CREATE OR REPLACE FUNCTION public.guard_project_budget() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF ((TG_OP='INSERT' AND NEW.budget_amount IS NOT NULL) OR (TG_OP='UPDATE' AND NEW.budget_amount IS DISTINCT FROM OLD.budget_amount)) AND auth.uid() IS NOT NULL AND NOT public.bureau_has_permission(auth.uid(),'finance.update') THEN RAISE EXCEPTION 'Le budget est fixé par le Bureau disposant du droit finances.' USING ERRCODE='42501'; END IF;
 IF TG_OP='INSERT' THEN NEW.budget_alerted_at:=NULL;
 ELSIF NEW.budget_alerted_at IS DISTINCT FROM OLD.budget_alerted_at AND pg_trigger_depth()<=1 AND auth.uid() IS NOT NULL THEN NEW.budget_alerted_at:=OLD.budget_alerted_at; END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_project_budget() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS trg_guard_project_budget ON public.projects;
CREATE TRIGGER trg_guard_project_budget BEFORE INSERT OR UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.guard_project_budget();

CREATE OR REPLACE FUNCTION public.lock_project_budget_entries() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a uuid; b uuid;
BEGIN
 IF TG_OP<>'INSERT' THEN a:=OLD.project_id; END IF;
 IF TG_OP<>'DELETE' THEN b:=NEW.project_id; END IF;
 PERFORM id FROM public.projects WHERE id=a OR id=b ORDER BY id FOR UPDATE;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.lock_project_budget_entries() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER budget_lock_entries BEFORE INSERT OR UPDATE OR DELETE ON public.finance_entries FOR EACH ROW EXECUTE FUNCTION public.lock_project_budget_entries();

CREATE OR REPLACE FUNCTION public.check_project_budget(_project uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p record; spent numeric;
BEGIN
 IF _project IS NULL THEN RETURN; END IF;
 SELECT id,title,budget_amount,budget_alerted_at INTO p FROM projects WHERE id=_project FOR UPDATE;
 IF NOT FOUND THEN RETURN; END IF;
 SELECT COALESCE(sum(amount),0) INTO spent FROM finance_entries WHERE project_id=_project AND direction='DEPENSE' AND status<>'ANNULE';
 IF p.budget_amount IS NOT NULL AND spent>p.budget_amount THEN
  IF p.budget_alerted_at IS NULL THEN
   UPDATE projects SET budget_alerted_at=now() WHERE id=_project;
   PERFORM public.notify_bureau_members(auth.uid(),'PROJECT_BUDGET_EXCEEDED','Budget de projet dépassé','Un projet dépasse son budget prévu. Les personnes habilitées peuvent consulter le détail financier.','project',_project,'/projects/'||_project::text||'?onglet=budget');
  END IF;
 ELSIF p.budget_alerted_at IS NOT NULL THEN UPDATE projects SET budget_alerted_at=NULL WHERE id=_project; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.check_project_budget(uuid) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.project_budget_summary(_project uuid)
RETURNS TABLE(budget numeric, expenses numeric, revenues numeric, entries integer, receipts integer, can_see_entries boolean, can_set_budget boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.bureau_has_permission(auth.uid(),'finance.view_global') THEN RETURN; END IF;
 RETURN QUERY SELECT pr.budget_amount, COALESCE(sum(f.amount) FILTER(WHERE f.direction='DEPENSE'),0),COALESCE(sum(f.amount) FILTER(WHERE f.direction='RECETTE'),0),count(f.id)::int,count(f.receipt_url)::int,true,public.bureau_has_permission(auth.uid(),'finance.update') FROM projects pr LEFT JOIN finance_entries f ON f.project_id=pr.id AND f.status<>'ANNULE' WHERE pr.id=_project GROUP BY pr.budget_amount;
END $$;
REVOKE EXECUTE ON FUNCTION public.project_budget_summary(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.project_budget_summary(uuid) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.guard_task_guide_link() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.guide_id IS NOT NULL AND (TG_OP='INSERT' OR NEW.guide_id IS DISTINCT FROM OLD.guide_id) AND NOT EXISTS(SELECT 1 FROM public.help_guides WHERE id=NEW.guide_id AND status='PUBLISHED') THEN RAISE EXCEPTION 'Choisissez un guide publié qui vous est accessible.' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_task_guide_link() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER task_guide_link BEFORE INSERT OR UPDATE OF guide_id ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.guard_task_guide_link();