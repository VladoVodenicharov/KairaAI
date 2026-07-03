
-- Helper: does the current user own this business?
CREATE OR REPLACE FUNCTION public.has_business_access(_business_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = _business_id AND b.user_id = auth.uid()
  )
$$;

-- Extend businesses
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS business_type text,
  ADD COLUMN IF NOT EXISTS products_services text,
  ADD COLUMN IF NOT EXISTS target_audience text,
  ADD COLUMN IF NOT EXISTS budget text,
  ADD COLUMN IF NOT EXISTS team_size text,
  ADD COLUMN IF NOT EXISTS marketing_maturity text,
  ADD COLUMN IF NOT EXISTS current_challenges text[],
  ADD COLUMN IF NOT EXISTS competitors text[],
  ADD COLUMN IF NOT EXISTS website_quality text,
  ADD COLUMN IF NOT EXISTS seo_maturity text,
  ADD COLUMN IF NOT EXISTS ai_search_opportunities text,
  ADD COLUMN IF NOT EXISTS existing_content text,
  ADD COLUMN IF NOT EXISTS brand_positioning text;

-- Strategies
CREATE TABLE IF NOT EXISTS public.strategies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  goal_headline text NOT NULL,
  goal_metric text,
  strategy_summary text,
  current_stage text,
  estimated_timeline text,
  is_active boolean NOT NULL DEFAULT true,
  last_reassessed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strategies TO authenticated;
GRANT ALL ON public.strategies TO service_role;
ALTER TABLE public.strategies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "strategies access" ON public.strategies
  FOR ALL TO authenticated
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));
CREATE TRIGGER strategies_touch BEFORE UPDATE ON public.strategies
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX IF NOT EXISTS strategies_business_idx ON public.strategies(business_id);

-- Quarters
CREATE TABLE IF NOT EXISTS public.strategy_quarters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id uuid NOT NULL REFERENCES public.strategies(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  quarter smallint NOT NULL,
  theme text NOT NULL,
  narrative text,
  expected_outcomes text[] NOT NULL DEFAULT '{}',
  key_initiatives text[] NOT NULL DEFAULT '{}',
  success_metrics jsonb NOT NULL DEFAULT '[]'::jsonb,
  estimated_impact text,
  "order" smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strategy_quarters TO authenticated;
GRANT ALL ON public.strategy_quarters TO service_role;
ALTER TABLE public.strategy_quarters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "strategy_quarters access" ON public.strategy_quarters
  FOR ALL TO authenticated
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));
CREATE TRIGGER strategy_quarters_touch BEFORE UPDATE ON public.strategy_quarters
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX IF NOT EXISTS strategy_quarters_strategy_idx ON public.strategy_quarters(strategy_id);

-- Pillars
CREATE TABLE IF NOT EXISTS public.strategy_pillars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id uuid NOT NULL REFERENCES public.strategies(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL,
  why_it_matters text,
  current_maturity smallint NOT NULL DEFAULT 1,
  priority smallint NOT NULL DEFAULT 3,
  expected_impact text,
  "order" smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strategy_pillars TO authenticated;
GRANT ALL ON public.strategy_pillars TO service_role;
ALTER TABLE public.strategy_pillars ENABLE ROW LEVEL SECURITY;
CREATE POLICY "strategy_pillars access" ON public.strategy_pillars
  FOR ALL TO authenticated
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));
CREATE TRIGGER strategy_pillars_touch BEFORE UPDATE ON public.strategy_pillars
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX IF NOT EXISTS strategy_pillars_strategy_idx ON public.strategy_pillars(strategy_id);

-- Objectives
CREATE TABLE IF NOT EXISTS public.strategy_objectives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pillar_id uuid NOT NULL REFERENCES public.strategy_pillars(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  quarter smallint,
  title text NOT NULL,
  outcome text,
  "order" smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strategy_objectives TO authenticated;
GRANT ALL ON public.strategy_objectives TO service_role;
ALTER TABLE public.strategy_objectives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "strategy_objectives access" ON public.strategy_objectives
  FOR ALL TO authenticated
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));
CREATE TRIGGER strategy_objectives_touch BEFORE UPDATE ON public.strategy_objectives
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX IF NOT EXISTS strategy_objectives_pillar_idx ON public.strategy_objectives(pillar_id);

-- Initiatives
CREATE TABLE IF NOT EXISTS public.strategy_initiatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  objective_id uuid NOT NULL REFERENCES public.strategy_objectives(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  "order" smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strategy_initiatives TO authenticated;
GRANT ALL ON public.strategy_initiatives TO service_role;
ALTER TABLE public.strategy_initiatives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "strategy_initiatives access" ON public.strategy_initiatives
  FOR ALL TO authenticated
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));
CREATE TRIGGER strategy_initiatives_touch BEFORE UPDATE ON public.strategy_initiatives
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX IF NOT EXISTS strategy_initiatives_objective_idx ON public.strategy_initiatives(objective_id);

-- Extend tasks with strategy linkage
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS initiative_id uuid REFERENCES public.strategy_initiatives(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS pillar_id uuid REFERENCES public.strategy_pillars(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS quarter smallint;

CREATE INDEX IF NOT EXISTS tasks_pillar_idx ON public.tasks(pillar_id);
CREATE INDEX IF NOT EXISTS tasks_initiative_idx ON public.tasks(initiative_id);
