ALTER TABLE public.finance_entries
  ADD COLUMN IF NOT EXISTS task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS finance_entries_task_idx ON public.finance_entries (task_id) WHERE task_id IS NOT NULL;

COMMENT ON COLUMN public.finance_entries.task_id IS 'Rattachement facultatif à une tâche, posé par le Bureau une fois l''écriture réglée. Le projet de la tâche est repris automatiquement.';

-- Une tâche de projet entraîne son projet : les deux rattachements ne peuvent pas se contredire.
CREATE OR REPLACE FUNCTION public.link_finance_entry_task() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _project uuid;
BEGIN
  IF NEW.task_id IS NULL THEN RETURN NEW; END IF;
  SELECT t.project_id INTO _project FROM public.tasks t WHERE t.id = NEW.task_id;
  IF _project IS NOT NULL THEN NEW.project_id := _project; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.link_finance_entry_task() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS a_link_task_project ON public.finance_entries;
CREATE TRIGGER a_link_task_project BEFORE INSERT OR UPDATE OF task_id, project_id ON public.finance_entries
  FOR EACH ROW EXECUTE FUNCTION public.link_finance_entry_task();