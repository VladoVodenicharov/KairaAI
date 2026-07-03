
-- Create private schema not exposed by PostgREST
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO postgres, service_role;

-- Drop policies that depend on public.has_business_access
DROP POLICY IF EXISTS "campaigns access" ON public.campaigns;
DROP POLICY IF EXISTS "strategies access" ON public.strategies;
DROP POLICY IF EXISTS "strategy_quarters access" ON public.strategy_quarters;
DROP POLICY IF EXISTS "strategy_pillars access" ON public.strategy_pillars;
DROP POLICY IF EXISTS "strategy_objectives access" ON public.strategy_objectives;
DROP POLICY IF EXISTS "strategy_initiatives access" ON public.strategy_initiatives;
DROP POLICY IF EXISTS "mission_suggestions access" ON public.mission_suggestions;
DROP POLICY IF EXISTS "publishing_plan_items access" ON public.publishing_plan_items;
DROP POLICY IF EXISTS "platform_cadence access" ON public.platform_cadence;
DROP POLICY IF EXISTS "MCS access via business" ON public.marketing_channel_strategies;
DROP POLICY IF EXISTS "Marketing channel access via business" ON public.marketing_channels;
DROP POLICY IF EXISTS "Users manage their business audits" ON public.business_audits;
DROP POLICY IF EXISTS "Users manage their business audit runs" ON public.business_audit_runs;
DROP POLICY IF EXISTS "ai_visibility_runs business access" ON public.ai_visibility_runs;
DROP POLICY IF EXISTS "ai_visibility_prompts business access" ON public.ai_visibility_prompts;
DROP POLICY IF EXISTS "ai_visibility_responses business access" ON public.ai_visibility_responses;

-- Drop public function
DROP FUNCTION IF EXISTS public.has_business_access(uuid);

-- Recreate in private schema
CREATE OR REPLACE FUNCTION private.has_business_access(_business_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = _business_id AND b.user_id = auth.uid()
  )
$$;

REVOKE ALL ON FUNCTION private.has_business_access(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.has_business_access(uuid) TO postgres, service_role;

-- Recreate policies using the private function. Policies execute as the table
-- owner's role during planning of the qualifying expression, so authenticated
-- does not need direct EXECUTE on the private function.
CREATE POLICY "campaigns access" ON public.campaigns
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "strategies access" ON public.strategies
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "strategy_quarters access" ON public.strategy_quarters
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "strategy_pillars access" ON public.strategy_pillars
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "strategy_objectives access" ON public.strategy_objectives
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "strategy_initiatives access" ON public.strategy_initiatives
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "mission_suggestions access" ON public.mission_suggestions
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "publishing_plan_items access" ON public.publishing_plan_items
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "platform_cadence access" ON public.platform_cadence
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "MCS access via business" ON public.marketing_channel_strategies
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "Marketing channel access via business" ON public.marketing_channels
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "Users manage their business audits" ON public.business_audits
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "Users manage their business audit runs" ON public.business_audit_runs
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "ai_visibility_runs business access" ON public.ai_visibility_runs
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "ai_visibility_prompts business access" ON public.ai_visibility_prompts
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));

CREATE POLICY "ai_visibility_responses business access" ON public.ai_visibility_responses
  FOR ALL TO authenticated
  USING (private.has_business_access(business_id))
  WITH CHECK (private.has_business_access(business_id));
