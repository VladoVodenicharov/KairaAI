
-- Marketing Channel Strategy tables
CREATE TABLE public.marketing_channel_strategies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  strategy_id uuid REFERENCES public.strategies(id) ON DELETE SET NULL,
  summary text,
  version int NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  last_generated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_channel_strategies TO authenticated;
GRANT ALL ON public.marketing_channel_strategies TO service_role;

ALTER TABLE public.marketing_channel_strategies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "MCS access via business" ON public.marketing_channel_strategies
  FOR ALL TO authenticated
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));

CREATE TRIGGER trg_mcs_updated_at BEFORE UPDATE ON public.marketing_channel_strategies
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX idx_mcs_business ON public.marketing_channel_strategies(business_id, is_active);

CREATE TABLE public.marketing_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id uuid NOT NULL REFERENCES public.marketing_channel_strategies(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  channel text NOT NULL,
  display_name text,
  priority int NOT NULL DEFAULT 3,
  effort_pct int NOT NULL DEFAULT 0,
  rationale text,
  business_impact text,
  impact_level text,
  time_to_results text,
  objective text,
  status text NOT NULL DEFAULT 'supporting',
  cadence jsonb NOT NULL DEFAULT '{}'::jsonb,
  content_types text[] NOT NULL DEFAULT '{}',
  "order" int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_channels TO authenticated;
GRANT ALL ON public.marketing_channels TO service_role;

ALTER TABLE public.marketing_channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Marketing channel access via business" ON public.marketing_channels
  FOR ALL TO authenticated
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));

CREATE TRIGGER trg_mc_updated_at BEFORE UPDATE ON public.marketing_channels
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX idx_mc_strategy ON public.marketing_channels(strategy_id);
CREATE INDEX idx_mc_business ON public.marketing_channels(business_id);

-- Extend campaigns
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS primary_channel text,
  ADD COLUMN IF NOT EXISTS channel_mix text[] NOT NULL DEFAULT '{}';
