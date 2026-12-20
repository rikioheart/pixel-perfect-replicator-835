CREATE TABLE public.bureau_objectives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bureau_function text NOT NULL CHECK (bureau_function IN ('PRESIDENCE','TRESORERIE','SECRETARIAT','REPRESENTANTS')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 160),
  specific text NOT NULL DEFAULT '' CHECK (char_length(specific) <= 1000),
  measurable text NOT NULL DEFAULT '' CHECK (char_length(measurable) <= 1000),
  achievable text NOT NULL DEFAULT '' CHECK (char_length(achievable) <= 1000),
  relevant text NOT NULL DEFAULT '' CHECK (char_length(relevant) <= 1000),
  due_date date,
  status text NOT NULL DEFAULT 'TODO' CHECK (status IN ('TODO','IN_PROGRESS','DONE','PAUSED')),
  progress_percent integer NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bureau_objectives_owner_idx ON public.bureau_objectives (owner_id);
CREATE INDEX bureau_objectives_function_idx ON public.bureau_objectives (bureau_function, due_date);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.bureau_objectives TO authenticated;
GRANT ALL ON public.bureau_objectives TO service_role;
ALTER TABLE public.bureau_objectives ENABLE ROW LEVEL SECURITY;

CREATE POLICY bo_select ON public.bureau_objectives FOR SELECT TO authenticated
  USING ((select public.is_bureau((select auth.uid()))));
CREATE POLICY bo_insert ON public.bureau_objectives FOR INSERT TO authenticated
  WITH CHECK ((select public.is_bureau((select auth.uid()))) AND created_by = (select auth.uid()));
CREATE POLICY bo_update ON public.bureau_objectives FOR UPDATE TO authenticated
  USING ((select public.is_bureau((select auth.uid()))))
  WITH CHECK ((select public.is_bureau((select auth.uid()))));
CREATE POLICY bo_delete ON public.bureau_objectives FOR DELETE TO authenticated
  USING ((select public.is_bureau((select auth.uid()))));

CREATE TRIGGER trg_bureau_objectives_updated BEFORE UPDATE ON public.bureau_objectives
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.bureau_objective_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  objective_id uuid NOT NULL REFERENCES public.bureau_objectives(id) ON DELETE CASCADE,
  entity_type text NOT NULL CHECK (entity_type IN ('project','task','activity','event','formation')),
  entity_id uuid NOT NULL,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (objective_id, entity_type, entity_id)
);
CREATE INDEX bureau_objective_links_entity_idx ON public.bureau_objective_links (entity_type, entity_id);

GRANT SELECT, INSERT, DELETE ON public.bureau_objective_links TO authenticated;
GRANT ALL ON public.bureau_objective_links TO service_role;
ALTER TABLE public.bureau_objective_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY bol_select ON public.bureau_objective_links FOR SELECT TO authenticated
  USING ((select public.is_bureau((select auth.uid()))));
CREATE POLICY bol_insert ON public.bureau_objective_links FOR INSERT TO authenticated
  WITH CHECK ((select public.is_bureau((select auth.uid()))) AND created_by = (select auth.uid()));
CREATE POLICY bol_delete ON public.bureau_objective_links FOR DELETE TO authenticated
  USING ((select public.is_bureau((select auth.uid()))));