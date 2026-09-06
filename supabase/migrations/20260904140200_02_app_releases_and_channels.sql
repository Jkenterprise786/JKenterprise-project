-- ==============================================================================
-- Migration: 02_app_releases_and_channels.sql
-- Description: App releases, channels ('stable', 'beta'), mandatory flags,
--              version enforcement, and download links.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.app_releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,
  min_version TEXT NOT NULL DEFAULT '1.0.0',
  channel TEXT NOT NULL DEFAULT 'stable',
  title TEXT NOT NULL,
  changelog JSONB NOT NULL DEFAULT '[]'::jsonb,
  mandatory BOOLEAN NOT NULL DEFAULT false,
  download_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure all columns exist idempotently
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'app_releases' AND column_name = 'channel') THEN
    ALTER TABLE public.app_releases ADD COLUMN channel TEXT NOT NULL DEFAULT 'stable';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'app_releases' AND column_name = 'min_version') THEN
    ALTER TABLE public.app_releases ADD COLUMN min_version TEXT NOT NULL DEFAULT '1.0.0';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'app_releases' AND column_name = 'changelog') THEN
    ALTER TABLE public.app_releases ADD COLUMN changelog JSONB NOT NULL DEFAULT '[]'::jsonb;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'app_releases' AND column_name = 'mandatory') THEN
    ALTER TABLE public.app_releases ADD COLUMN mandatory BOOLEAN NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'app_releases' AND column_name = 'download_url') THEN
    ALTER TABLE public.app_releases ADD COLUMN download_url TEXT;
  END IF;
END $$;

-- Check constraint for channel
DO $$
BEGIN
  ALTER TABLE public.app_releases DROP CONSTRAINT IF EXISTS app_releases_channel_check;
  ALTER TABLE public.app_releases ADD CONSTRAINT app_releases_channel_check CHECK (channel IN ('stable', 'beta'));
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

-- Indexes for version queries
CREATE INDEX IF NOT EXISTS app_releases_channel_idx ON public.app_releases(channel);
CREATE INDEX IF NOT EXISTS app_releases_created_at_idx ON public.app_releases(created_at DESC);
CREATE INDEX IF NOT EXISTS app_releases_version_idx ON public.app_releases(version);

-- Seed initial production release if table is empty
INSERT INTO public.app_releases (version, min_version, channel, title, changelog, mandatory, download_url)
SELECT
  '8.0.0',
  '7.0.0',
  'stable',
  'FitFusion v8.0 Enterprise Master Release',
  '["Real-time Super Admin Master Control Engine", "Clinical Lab Biomarker Analyzer v2", "AI Workout Generator with dynamic muscle targeting", "Liquid Glass System Architecture", "Automated Supabase Schema Synchronization"]'::jsonb,
  false,
  'https://github.com/fitfusion/app/releases/tag/v8.0.0'
WHERE NOT EXISTS (SELECT 1 FROM public.app_releases WHERE version = '8.0.0');
