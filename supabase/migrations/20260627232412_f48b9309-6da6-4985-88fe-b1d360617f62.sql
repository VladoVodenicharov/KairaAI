ALTER TABLE public.ai_visibility ADD COLUMN IF NOT EXISTS audit_id uuid REFERENCES public.business_audits(id) ON DELETE SET NULL;
ALTER TABLE public.ai_visibility ADD COLUMN IF NOT EXISTS last_generated_at timestamptz;
ALTER TABLE public.mission_suggestions ADD COLUMN IF NOT EXISTS audit_id uuid REFERENCES public.business_audits(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS ai_visibility_business_id_idx ON public.ai_visibility(business_id);
CREATE INDEX IF NOT EXISTS mission_suggestions_audit_id_idx ON public.mission_suggestions(audit_id);