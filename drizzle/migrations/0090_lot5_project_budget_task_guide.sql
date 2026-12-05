ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS budget_amount numeric(12,2) CHECK (budget_amount IS NULL OR budget_amount >= 0);
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS budget_alerted_at timestamptz;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS guide_id uuid REFERENCES public.help_guides(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS tasks_guide_id_idx ON public.tasks(guide_id);
CREATE INDEX IF NOT EXISTS finance_entries_project_idx ON public.finance_entries(project_id) WHERE project_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.guard_project_budget()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.budget_amount IS DISTINCT FROM OLD.budget_amount AND auth.uid() IS NOT NULL
     AND NOT public.bureau_has_permission(auth.uid(), 'finance.update') THEN
    RAISE EXCEPTION 'Le budget d''un projet est fixé par le Bureau.' USING ERRCODE = '42501';
  END IF;
  IF NEW.budget_alerted_at IS DISTINCT FROM OLD.budget_alerted_at AND pg_trigger_depth() <= 1 AND auth.uid() IS NOT NULL THEN
    NEW.budget_alerted_at := OLD.budget_alerted_at;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_project_budget() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_guard_project_budget ON public.projects;
CREATE TRIGGER trg_guard_project_budget BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.guard_project_budget();

CREATE OR REPLACE FUNCTION public.check_project_budget(_project uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record; spent numeric;
BEGIN
  IF _project IS NULL THEN RETURN; END IF;
  SELECT id, title, budget_amount, budget_alerted_at INTO p FROM projects WHERE id = _project;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT COALESCE(sum(amount),0) INTO spent FROM finance_entries
   WHERE project_id = _project AND direction = 'DEPENSE' AND status <> 'ANNULE';
  IF p.budget_amount IS NOT NULL AND spent > p.budget_amount THEN
    IF p.budget_alerted_at IS NULL THEN
      UPDATE projects SET budget_alerted_at = now() WHERE id = _project;
      PERFORM public.notify_bureau_members(auth.uid(), 'PROJECT_BUDGET_EXCEEDED', 'Budget de projet dépassé',
        format('Les dépenses du projet « %s » (%s €) dépassent le budget prévu (%s €).', p.title, spent, p.budget_amount),
        'project', _project, '/projects/' || _project::text);
    END IF;
  ELSIF p.budget_alerted_at IS NOT NULL THEN
    UPDATE projects SET budget_alerted_at = NULL WHERE id = _project;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.check_project_budget(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_finance_budget_check()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN PERFORM public.check_project_budget(OLD.project_id); END IF;
  IF TG_OP <> 'DELETE' AND (TG_OP = 'INSERT' OR NEW.project_id IS DISTINCT FROM OLD.project_id) THEN
    PERFORM public.check_project_budget(NEW.project_id);
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.trg_finance_budget_check() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_finance_budget_check ON public.finance_entries;
CREATE TRIGGER trg_finance_budget_check AFTER INSERT OR UPDATE OR DELETE ON public.finance_entries
  FOR EACH ROW EXECUTE FUNCTION public.trg_finance_budget_check();

CREATE OR REPLACE FUNCTION public.trg_project_budget_changed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.check_project_budget(NEW.id); RETURN NULL; END $$;
REVOKE EXECUTE ON FUNCTION public.trg_project_budget_changed() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_project_budget_changed ON public.projects;
CREATE TRIGGER trg_project_budget_changed AFTER UPDATE OF budget_amount ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.trg_project_budget_changed();

CREATE OR REPLACE FUNCTION public.project_budget_summary(_project uuid)
RETURNS TABLE(budget numeric, expenses numeric, revenues numeric, entries integer, receipts integer, can_see_entries boolean, can_set_budget boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); fin boolean;
BEGIN
  IF me IS NULL THEN RETURN; END IF;
  fin := public.bureau_has_permission(me, 'finance.view_global');
  IF NOT fin AND NOT public.is_project_coordinator(me, _project) THEN RETURN; END IF;
  RETURN QUERY
  SELECT pr.budget_amount,
    COALESCE(sum(f.amount) FILTER (WHERE f.direction = 'DEPENSE'),0),
    COALESCE(sum(f.amount) FILTER (WHERE f.direction = 'RECETTE'),0),
    count(f.id)::int, count(f.receipt_url)::int, fin,
    public.bureau_has_permission(me, 'finance.update')
  FROM projects pr LEFT JOIN finance_entries f ON f.project_id = pr.id AND f.status <> 'ANNULE'
  WHERE pr.id = _project GROUP BY pr.budget_amount;
END $$;
REVOKE EXECUTE ON FUNCTION public.project_budget_summary(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.project_budget_summary(uuid) TO authenticated, service_role;