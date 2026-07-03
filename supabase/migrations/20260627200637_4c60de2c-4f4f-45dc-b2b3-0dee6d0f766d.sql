ALTER TABLE public.strategy_pillars ADD COLUMN IF NOT EXISTS advisor jsonb;
ALTER TABLE public.strategy_objectives ADD COLUMN IF NOT EXISTS advisor jsonb;
ALTER TABLE public.strategy_initiatives ADD COLUMN IF NOT EXISTS advisor jsonb;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS advisor jsonb;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS advisor jsonb;
ALTER TABLE public.mission_suggestions ADD COLUMN IF NOT EXISTS advisor jsonb;