
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS objective_id uuid REFERENCES public.strategy_objectives(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS quarter smallint,
  ADD COLUMN IF NOT EXISTS business_impact text,
  ADD COLUMN IF NOT EXISTS expected_outcome text,
  ADD COLUMN IF NOT EXISTS key_message text,
  ADD COLUMN IF NOT EXISTS positioning text,
  ADD COLUMN IF NOT EXISTS target_channels text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS phase text DEFAULT 'amplify',
  ADD COLUMN IF NOT EXISTS performance_summary jsonb,
  ADD COLUMN IF NOT EXISTS last_evaluated_at timestamptz;

CREATE INDEX IF NOT EXISTS campaigns_objective_id_idx ON public.campaigns(objective_id);

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS campaign_phase text;

CREATE INDEX IF NOT EXISTS tasks_campaign_phase_idx ON public.tasks(campaign_id, campaign_phase);
