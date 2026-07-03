
-- Runs: one row per probe execution
CREATE TABLE public.ai_visibility_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  error text,
  audit_id uuid,
  engines_requested text[] NOT NULL DEFAULT '{}',
  engines_completed text[] NOT NULL DEFAULT '{}',
  score integer,
  confidence text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_visibility_runs TO authenticated;
GRANT ALL ON public.ai_visibility_runs TO service_role;
ALTER TABLE public.ai_visibility_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_visibility_runs business access"
  ON public.ai_visibility_runs FOR ALL
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));
CREATE INDEX ai_visibility_runs_business_idx ON public.ai_visibility_runs(business_id, started_at DESC);

-- Prompts generated per run (re-used across engines)
CREATE TABLE public.ai_visibility_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES public.ai_visibility_runs(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  prompt text NOT NULL,
  intent_category text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_visibility_prompts TO authenticated;
GRANT ALL ON public.ai_visibility_prompts TO service_role;
ALTER TABLE public.ai_visibility_prompts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_visibility_prompts business access"
  ON public.ai_visibility_prompts FOR ALL
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));
CREATE INDEX ai_visibility_prompts_run_idx ON public.ai_visibility_prompts(run_id);

-- Responses: one row per (prompt × engine)
CREATE TABLE public.ai_visibility_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES public.ai_visibility_runs(id) ON DELETE CASCADE,
  prompt_id uuid NOT NULL REFERENCES public.ai_visibility_prompts(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  engine text NOT NULL,
  classification text,
  raw_answer text,
  citations jsonb NOT NULL DEFAULT '[]'::jsonb,
  competitors_found text[] NOT NULL DEFAULT '{}',
  latency_ms integer,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_visibility_responses TO authenticated;
GRANT ALL ON public.ai_visibility_responses TO service_role;
ALTER TABLE public.ai_visibility_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_visibility_responses business access"
  ON public.ai_visibility_responses FOR ALL
  USING (public.has_business_access(business_id))
  WITH CHECK (public.has_business_access(business_id));
CREATE INDEX ai_visibility_responses_run_idx ON public.ai_visibility_responses(run_id);
CREATE INDEX ai_visibility_responses_engine_idx ON public.ai_visibility_responses(run_id, engine);

-- Extend the existing ai_visibility row with freshness + breakdown
ALTER TABLE public.ai_visibility
  ADD COLUMN IF NOT EXISTS last_run_id uuid REFERENCES public.ai_visibility_runs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS engine_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS confidence text,
  ADD COLUMN IF NOT EXISTS last_probed_at timestamptz,
  ADD COLUMN IF NOT EXISTS next_refresh_at timestamptz,
  ADD COLUMN IF NOT EXISTS data_source text NOT NULL DEFAULT 'legacy_ai_generated';
