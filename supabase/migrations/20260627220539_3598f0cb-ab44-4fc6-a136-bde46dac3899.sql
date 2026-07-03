
-- =========================================================================
-- business_audits
-- =========================================================================
CREATE TABLE public.business_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'ready' CHECK (status IN ('generating','ready','failed')),
  version integer NOT NULL DEFAULT 1,
  overall_score integer,
  growth_potential_score integer,
  confidence text CHECK (confidence IN ('low','medium','high')),
  summary text,
  categories jsonb NOT NULL DEFAULT '[]'::jsonb,
  strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
  opportunities jsonb NOT NULL DEFAULT '[]'::jsonb,
  priority_actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  growth_projection jsonb NOT NULL DEFAULT '[]'::jsonb,
  recommended_next_step jsonb,
  inputs_snapshot jsonb,
  generated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, version)
);

CREATE INDEX business_audits_business_generated_idx
  ON public.business_audits (business_id, generated_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_audits TO authenticated;
GRANT ALL ON public.business_audits TO service_role;

ALTER TABLE public.business_audits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their business audits"
  ON public.business_audits
  FOR ALL
  TO authenticated
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));

CREATE TRIGGER business_audits_touch_updated_at
  BEFORE UPDATE ON public.business_audits
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================================
-- business_audit_runs
-- =========================================================================
CREATE TABLE public.business_audit_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  audit_id uuid REFERENCES public.business_audits(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'generating' CHECK (status IN ('generating','ready','failed')),
  error text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX business_audit_runs_business_started_idx
  ON public.business_audit_runs (business_id, started_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_audit_runs TO authenticated;
GRANT ALL ON public.business_audit_runs TO service_role;

ALTER TABLE public.business_audit_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their business audit runs"
  ON public.business_audit_runs
  FOR ALL
  TO authenticated
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));

CREATE TRIGGER business_audit_runs_touch_updated_at
  BEFORE UPDATE ON public.business_audit_runs
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================================
-- Optional audit references on existing strategic tables (all nullable)
-- =========================================================================
ALTER TABLE public.strategies
  ADD COLUMN IF NOT EXISTS audit_id uuid REFERENCES public.business_audits(id) ON DELETE SET NULL;

ALTER TABLE public.marketing_channel_strategies
  ADD COLUMN IF NOT EXISTS audit_id uuid REFERENCES public.business_audits(id) ON DELETE SET NULL;

ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS audit_id uuid REFERENCES public.business_audits(id) ON DELETE SET NULL;

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS audit_opportunity_id text;
