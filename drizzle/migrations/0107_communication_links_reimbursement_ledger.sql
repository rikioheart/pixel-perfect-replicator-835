ALTER TABLE public.bureau_communications
  ADD COLUMN IF NOT EXISTS activity_id uuid REFERENCES public.activities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS formation_id uuid REFERENCES public.formations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS contest_id uuid REFERENCES public.contests(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.guard_communication_links() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_bureau(auth.uid()) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.activity_id := NULL; NEW.event_id := NULL; NEW.formation_id := NULL; NEW.contest_id := NULL;
    ELSE
      NEW.activity_id := OLD.activity_id; NEW.event_id := OLD.event_id; NEW.formation_id := OLD.formation_id; NEW.contest_id := OLD.contest_id;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_communication_links() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS a_guard_communication_links ON public.bureau_communications;
CREATE TRIGGER a_guard_communication_links BEFORE INSERT OR UPDATE ON public.bureau_communications
  FOR EACH ROW EXECUTE FUNCTION public.guard_communication_links();

CREATE UNIQUE INDEX IF NOT EXISTS finance_entries_reimbursement_unique
  ON public.finance_entries(reimbursement_id) WHERE reimbursement_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.sync_reimbursement_ledger() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _st text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.finance_entries SET status = 'ANNULE',
      internal_note = concat_ws(' — ', internal_note, 'Demande de remboursement supprimée')
    WHERE reimbursement_id = OLD.id AND status = 'A_PAYER';
    RETURN OLD;
  END IF;
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NULL; END IF;
  _st := CASE WHEN NEW.status = 'REFUSED' THEN 'REJECTED' ELSE NEW.status END;
  IF _st IN ('APPROVED', 'PAID') THEN
    INSERT INTO public.finance_entries(entry_date, direction, category, amount, description, person_id, reimbursement_id, status, internal_note, created_by)
    VALUES (current_date, 'DEPENSE', 'REMBOURSEMENT', NEW.amount, left(NEW.label, 300), public.person_id_of(NEW.person_id), NEW.id,
            CASE WHEN _st = 'PAID' THEN 'PAYE' ELSE 'A_PAYER' END,
            'Ligne créée automatiquement depuis « Remboursements & Notes de frais »', auth.uid())
    ON CONFLICT (reimbursement_id) WHERE reimbursement_id IS NOT NULL DO UPDATE
      SET status = EXCLUDED.status,
          amount = EXCLUDED.amount,
          entry_date = CASE WHEN EXCLUDED.status = 'PAYE' THEN current_date ELSE public.finance_entries.entry_date END;
  ELSIF _st = 'REJECTED' THEN
    UPDATE public.finance_entries SET status = 'ANNULE' WHERE reimbursement_id = NEW.id AND status = 'A_PAYER';
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.sync_reimbursement_ledger() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS z_reimbursement_ledger ON public.reimbursements;
CREATE TRIGGER z_reimbursement_ledger AFTER UPDATE OF status ON public.reimbursements
  FOR EACH ROW EXECUTE FUNCTION public.sync_reimbursement_ledger();
DROP TRIGGER IF EXISTS z_reimbursement_ledger_delete ON public.reimbursements;
CREATE TRIGGER z_reimbursement_ledger_delete BEFORE DELETE ON public.reimbursements
  FOR EACH ROW EXECUTE FUNCTION public.sync_reimbursement_ledger();