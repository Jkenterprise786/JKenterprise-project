-- ==============================================================================
-- Migration: 03_feature_flags_and_remote_config.sql
-- Description: Dynamic remote toggles (feature_switches, feature_flags,
--              site_content, global_announcements).
-- ==============================================================================

-- 1. Feature Switches (Dynamic remote feature gates)
CREATE TABLE IF NOT EXISTS public.feature_switches (
  feature_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  min_app_version TEXT NOT NULL DEFAULT '1.0.0',
  allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['super_admin', 'admin', 'user'],
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure all columns exist idempotently
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'feature_switches' AND column_name = 'allowed_roles') THEN
    ALTER TABLE public.feature_switches ADD COLUMN allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['super_admin', 'admin', 'user'];
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'feature_switches' AND column_name = 'min_app_version') THEN
    ALTER TABLE public.feature_switches ADD COLUMN min_app_version TEXT NOT NULL DEFAULT '1.0.0';
  END IF;
END $$;

-- 2. Legacy / Compatibility Feature Flags Table
CREATE TABLE IF NOT EXISTS public.feature_flags (
  key TEXT PRIMARY KEY,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  description TEXT,
  allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['super_admin', 'admin', 'user'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Site Content (Dynamic CMS sections, hero text, motivational quotes, banners)
CREATE TABLE IF NOT EXISTS public.site_content (
  key TEXT PRIMARY KEY,
  section TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS site_content_section_idx ON public.site_content(section);

-- 4. Global Announcements (Live banner alerts, system notices)
CREATE TABLE IF NOT EXISTS public.global_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$
BEGIN
  ALTER TABLE public.global_announcements DROP CONSTRAINT IF EXISTS global_announcements_type_check;
  ALTER TABLE public.global_announcements ADD CONSTRAINT global_announcements_type_check CHECK (type IN ('info', 'warning', 'critical'));
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS global_announcements_active_idx ON public.global_announcements(active, created_at DESC);

-- 5. Seed default core feature switches
INSERT INTO public.feature_switches (feature_id, name, is_enabled, min_app_version, allowed_roles, description)
VALUES
  ('ai_workout_generator', 'AI Workout Generator', true, '1.0.0', ARRAY['super_admin', 'admin', 'user'], 'Generates tailored multi-week workout protocols using Gemini.'),
  ('clinical_lab_analyzer', 'Clinical Lab Biomarker Analyzer', true, '1.0.0', ARRAY['super_admin', 'admin', 'user'], 'Biomarker parsing, metabolic risk alerts, and PDF dossier generator.'),
  ('camera_vision_pose', 'Camera Pose Tracker', true, '1.0.0', ARRAY['super_admin', 'admin', 'user'], 'Computer vision real-time rep counter and form analysis.'),
  ('one_rm_calculator', '1-Rep Max Calculator', true, '1.0.0', ARRAY['super_admin', 'admin', 'user'], 'Scientific strength percentage and fatigue calculator.'),
  ('nutrition_macro_scanner', 'Nutrition & Macro Scanner', true, '1.0.0', ARRAY['super_admin', 'admin', 'user'], 'AI meal image recognition and caloric decomposition.'),
  ('beta_community_forum', 'Beta Community Forum', true, '1.0.0', ARRAY['super_admin', 'admin', 'user'], 'Interactive athlete community sharing routines.')
ON CONFLICT (feature_id) DO NOTHING;

-- Seed default site content
INSERT INTO public.site_content (key, section, content)
VALUES
  ('hero_banner', 'homepage', '{"title": "Transform Your Body with Next-Gen Intelligence", "subtitle": "Elite training algorithms, metabolic biomarker tracking, and personalized workouts powered by Google AI Studio.", "badge": "FITFUSION 8.0 READY"}'::jsonb),
  ('daily_quote', 'motivation', '{"quote": "Discipline is choosing between what you want now and what you want most.", "author": "Abraham Lincoln"}'::jsonb),
  ('workout_notice', 'workouts', '{"enabled": false, "message": "Server-side performance upgrades in progress. All offline routines remain active."}'::jsonb),
  ('announcement_banner', 'global', '{"active": false, "text": "Welcome to FitFusion 8.0! Explore the new AI Workout Generator.", "action_label": "Try Now", "action_url": "/tools/ai-workout-generator"}'::jsonb),
  ('maintenance_mode', 'system', '{"active": false, "headline": "Scheduled Platform Upgrade", "message": "FitFusion is undergoing scheduled maintenance to upgrade our real-time synchronization engine. We will be back shortly!", "eta": "Under 15 minutes"}'::jsonb)
ON CONFLICT (key) DO NOTHING;
