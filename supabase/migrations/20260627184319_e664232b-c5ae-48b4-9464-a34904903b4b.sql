
-- campaigns
CREATE TABLE public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  initiative_id uuid REFERENCES public.strategy_initiatives(id) ON DELETE SET NULL,
  pillar_id uuid REFERENCES public.strategy_pillars(id) ON DELETE SET NULL,
  title text NOT NULL,
  goal text,
  narrative text,
  status text NOT NULL DEFAULT 'planning',
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX campaigns_business_idx ON public.campaigns(business_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
GRANT ALL ON public.campaigns TO service_role;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "campaigns access" ON public.campaigns FOR ALL TO authenticated
  USING (public.has_business_access(business_id)) WITH CHECK (public.has_business_access(business_id));
CREATE TRIGGER campaigns_touch BEFORE UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- mission_suggestions
CREATE TABLE public.mission_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES public.campaigns(id) ON DELETE CASCADE,
  source_task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL,
  description text,
  why text,
  task_kind text NOT NULL DEFAULT 'content',
  content_format text,
  channel text,
  impact integer NOT NULL DEFAULT 3,
  estimated_time text,
  status text NOT NULL DEFAULT 'suggested',
  accepted_task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  "order" smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mission_suggestions_source_idx ON public.mission_suggestions(source_task_id);
CREATE INDEX mission_suggestions_business_idx ON public.mission_suggestions(business_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mission_suggestions TO authenticated;
GRANT ALL ON public.mission_suggestions TO service_role;
ALTER TABLE public.mission_suggestions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mission_suggestions access" ON public.mission_suggestions FOR ALL TO authenticated
  USING (public.has_business_access(business_id)) WITH CHECK (public.has_business_access(business_id));

-- publishing_plan_items
CREATE TABLE public.publishing_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES public.campaigns(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  channel text NOT NULL,
  format text,
  title text NOT NULL,
  scheduled_for date,
  notes text,
  status text NOT NULL DEFAULT 'planned',
  "order" smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX publishing_plan_campaign_idx ON public.publishing_plan_items(campaign_id);
CREATE INDEX publishing_plan_business_idx ON public.publishing_plan_items(business_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.publishing_plan_items TO authenticated;
GRANT ALL ON public.publishing_plan_items TO service_role;
ALTER TABLE public.publishing_plan_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "publishing_plan_items access" ON public.publishing_plan_items FOR ALL TO authenticated
  USING (public.has_business_access(business_id)) WITH CHECK (public.has_business_access(business_id));
CREATE TRIGGER publishing_plan_items_touch BEFORE UPDATE ON public.publishing_plan_items
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- platform_cadence
CREATE TABLE public.platform_cadence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  channel text NOT NULL,
  recommended_min integer NOT NULL DEFAULT 1,
  recommended_max integer NOT NULL DEFAULT 1,
  unit text NOT NULL DEFAULT 'per_week',
  rationale text,
  "order" smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, channel)
);
CREATE INDEX platform_cadence_business_idx ON public.platform_cadence(business_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.platform_cadence TO authenticated;
GRANT ALL ON public.platform_cadence TO service_role;
ALTER TABLE public.platform_cadence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "platform_cadence access" ON public.platform_cadence FOR ALL TO authenticated
  USING (public.has_business_access(business_id)) WITH CHECK (public.has_business_access(business_id));
CREATE TRIGGER platform_cadence_touch BEFORE UPDATE ON public.platform_cadence
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- tasks extensions
ALTER TABLE public.tasks
  ADD COLUMN campaign_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL,
  ADD COLUMN parent_task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  ADD COLUMN source_suggestion_id uuid REFERENCES public.mission_suggestions(id) ON DELETE SET NULL;
CREATE INDEX tasks_campaign_idx ON public.tasks(campaign_id);
CREATE INDEX tasks_parent_idx ON public.tasks(parent_task_id);
