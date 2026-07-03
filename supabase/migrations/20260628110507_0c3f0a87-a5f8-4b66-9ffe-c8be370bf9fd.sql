ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS source jsonb;
CREATE INDEX IF NOT EXISTS tasks_business_source_idx ON public.tasks (business_id, ((source->>'kind')), ((source->>'key')));