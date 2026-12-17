CREATE OR REPLACE FUNCTION public.sync_activity_from_event_link() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e record;
BEGIN
  IF NEW.event_id IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.event_id IS NOT DISTINCT FROM OLD.event_id THEN RETURN NEW; END IF;
  IF EXISTS (SELECT 1 FROM public.activities a WHERE a.event_id = NEW.event_id AND a.id <> NEW.id) THEN RETURN NEW; END IF;
  SELECT ev.start_date, ev.location, ev.address INTO e FROM public.events ev WHERE ev.id = NEW.event_id;
  IF FOUND THEN
    NEW.date := COALESCE(e.start_date, NEW.date);
    NEW.location := COALESCE(NULLIF(btrim(e.location), ''), NEW.location);
    NEW.address := COALESCE(NULLIF(btrim(e.address), ''), NEW.address);
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.sync_event_from_activity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.event_id IS NULL THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE' AND NEW.event_id IS NOT DISTINCT FROM OLD.event_id AND NEW.date IS NOT DISTINCT FROM OLD.date
     AND NEW.location IS NOT DISTINCT FROM OLD.location AND NEW.address IS NOT DISTINCT FROM OLD.address THEN RETURN NULL; END IF;
  IF EXISTS (SELECT 1 FROM public.activities a WHERE a.event_id = NEW.event_id AND a.id <> NEW.id) THEN RETURN NULL; END IF;
  UPDATE public.events ev SET
    start_date = COALESCE(NEW.date, ev.start_date),
    end_date = CASE WHEN NEW.date IS NOT NULL AND ev.start_date IS NOT NULL AND ev.end_date IS NOT NULL
                    THEN ev.end_date + (NEW.date - ev.start_date) ELSE ev.end_date END,
    location = NEW.location,
    address = NEW.address
  WHERE ev.id = NEW.event_id
    AND (ev.start_date IS DISTINCT FROM COALESCE(NEW.date, ev.start_date)
      OR ev.location IS DISTINCT FROM NEW.location OR ev.address IS DISTINCT FROM NEW.address);
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.sync_activity_from_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.start_date IS NOT DISTINCT FROM OLD.start_date AND NEW.location IS NOT DISTINCT FROM OLD.location
     AND NEW.address IS NOT DISTINCT FROM OLD.address THEN RETURN NULL; END IF;
  IF (SELECT count(*) FROM public.activities a WHERE a.event_id = NEW.id) <> 1 THEN RETURN NULL; END IF;
  UPDATE public.activities a SET
    date = COALESCE(NEW.start_date, a.date), location = NEW.location, address = NEW.address
  WHERE a.event_id = NEW.id
    AND (a.date IS DISTINCT FROM COALESCE(NEW.start_date, a.date)
      OR a.location IS DISTINCT FROM NEW.location OR a.address IS DISTINCT FROM NEW.address);
  RETURN NULL;
END $$;

REVOKE ALL ON FUNCTION public.sync_activity_from_event_link() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_event_from_activity() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_activity_from_event() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS b_sync_activity_from_event_link ON public.activities;
CREATE TRIGGER b_sync_activity_from_event_link BEFORE INSERT OR UPDATE OF event_id ON public.activities
  FOR EACH ROW EXECUTE FUNCTION public.sync_activity_from_event_link();
DROP TRIGGER IF EXISTS y_sync_event_from_activity ON public.activities;
CREATE TRIGGER y_sync_event_from_activity AFTER INSERT OR UPDATE OF event_id, date, location, address ON public.activities
  FOR EACH ROW EXECUTE FUNCTION public.sync_event_from_activity();
DROP TRIGGER IF EXISTS y_sync_activity_from_event ON public.events;
CREATE TRIGGER y_sync_activity_from_event AFTER UPDATE OF start_date, location, address ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.sync_activity_from_event();

COMMENT ON COLUMN public.activities.event_id IS 'Événement (entrée d''agenda) relié. Si l''activité est la seule reliée, date, heure, lieu et adresse sont synchronisés dans les deux sens par déclencheur.';