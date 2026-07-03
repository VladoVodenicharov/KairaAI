
-- 1. Extend tasks table with classification + implementation metadata
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS task_kind text NOT NULL DEFAULT 'content',
  ADD COLUMN IF NOT EXISTS content_format text,
  ADD COLUMN IF NOT EXISTS channel text,
  ADD COLUMN IF NOT EXISTS difficulty text,
  ADD COLUMN IF NOT EXISTS estimated_time text;

-- Backfill content_format for existing content-kind tasks
UPDATE public.tasks
SET content_format = 'blog_post'
WHERE task_kind = 'content' AND content_format IS NULL;

-- 2. task_guides: implementation guide JSON per task
CREATE TABLE IF NOT EXISTS public.task_guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL UNIQUE REFERENCES public.tasks(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_guides TO authenticated;
GRANT ALL ON public.task_guides TO service_role;

ALTER TABLE public.task_guides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage guides for their own business"
  ON public.task_guides FOR ALL
  USING (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = task_guides.business_id AND b.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = task_guides.business_id AND b.user_id = auth.uid()));

-- 3. task_research: research output JSON per task
CREATE TABLE IF NOT EXISTS public.task_research (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL UNIQUE REFERENCES public.tasks(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_research TO authenticated;
GRANT ALL ON public.task_research TO service_role;

ALTER TABLE public.task_research ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage research for their own business"
  ON public.task_research FOR ALL
  USING (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = task_research.business_id AND b.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = task_research.business_id AND b.user_id = auth.uid()));

-- 4. updated_at trigger function (idempotent)
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS task_guides_touch ON public.task_guides;
CREATE TRIGGER task_guides_touch BEFORE UPDATE ON public.task_guides
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS task_research_touch ON public.task_research;
CREATE TRIGGER task_research_touch BEFORE UPDATE ON public.task_research
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
