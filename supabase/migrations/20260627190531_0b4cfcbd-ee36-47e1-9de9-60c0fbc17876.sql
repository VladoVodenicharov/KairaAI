ALTER TABLE public.resources
  ADD COLUMN IF NOT EXISTS kit_mode text NOT NULL DEFAULT 'complete'
    CHECK (kit_mode IN ('complete','template'));