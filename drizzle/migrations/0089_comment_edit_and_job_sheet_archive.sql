ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS edited_at timestamptz;
ALTER TABLE public.job_sheets ADD COLUMN IF NOT EXISTS archived_at timestamptz;

CREATE OR REPLACE FUNCTION public.guard_comment_edit()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF auth.role() = 'service_role' THEN RETURN NEW; END IF;
  IF NEW.author_id IS DISTINCT FROM OLD.author_id
     OR NEW.entity_type IS DISTINCT FROM OLD.entity_type
     OR NEW.entity_id IS DISTINCT FROM OLD.entity_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Un message ne peut pas changer d''auteur ni de discussion.' USING ERRCODE = '42501';
  END IF;
  IF NEW.body IS DISTINCT FROM OLD.body THEN
    IF OLD.moderation_status = 'HIDDEN' THEN
      RAISE EXCEPTION 'Un message masqué par le Bureau ne peut plus être modifié.' USING ERRCODE = '42501';
    END IF;
    IF length(btrim(NEW.body)) < 2 THEN
      RAISE EXCEPTION 'Le message est trop court.' USING ERRCODE = '22023';
    END IF;
    NEW.edited_at := now();
  ELSIF NEW.edited_at IS DISTINCT FROM OLD.edited_at THEN
    NEW.edited_at := OLD.edited_at;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_comment_edit() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS guard_comment_edit ON public.comments;
CREATE TRIGGER guard_comment_edit BEFORE UPDATE ON public.comments
FOR EACH ROW EXECUTE FUNCTION public.guard_comment_edit();