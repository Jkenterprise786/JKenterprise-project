-- ==============================================================================
-- FitFusion Super Admin Master Control System & Dynamic Remote Configuration
-- Project Ref: ojapqugvomkekvzfxzye
-- Migration: 20260904130000_super_admin_master_control.sql
-- ==============================================================================

-- 1. Profiles Table Enhancement (Super Admin, Admin, Beta, Suspension)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT UNIQUE,
  email TEXT,
  name TEXT,
  username TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  beta_tester BOOLEAN NOT NULL DEFAULT false,
  is_suspended BOOLEAN NOT NULL DEFAULT false,
  subscription_tier TEXT NOT NULL DEFAULT 'free',
  fitness_level TEXT DEFAULT 'beginner',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure all columns exist on existing profiles table
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role') THEN
    ALTER TABLE public.profiles ADD COLUMN role TEXT NOT NULL DEFAULT 'user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'beta_tester') THEN
    ALTER TABLE public.profiles ADD COLUMN beta_tester BOOLEAN NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'is_suspended') THEN
    ALTER TABLE public.profiles ADD COLUMN is_suspended BOOLEAN NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'subscription_tier') THEN
    ALTER TABLE public.profiles ADD COLUMN subscription_tier TEXT NOT NULL DEFAULT 'free';
  END IF;
END $$;

-- Ensure role check constraint includes 'super_admin'
DO $$
BEGIN
  ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('super_admin', 'admin', 'user'));
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS profiles_role_idx ON public.profiles(role);
CREATE INDEX IF NOT EXISTS profiles_beta_tester_idx ON public.profiles(beta_tester);
CREATE INDEX IF NOT EXISTS profiles_is_suspended_idx ON public.profiles(is_suspended);

-- 2. Helper Security Functions (Super Admin & Admin Verification)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
DECLARE
  _role TEXT;
  _email TEXT;
BEGIN
  -- Check user email fallback for app owner/super admin
  _email := NULLIF(current_setting('request.jwt.claims', true)::jsonb->>'email', '');
  IF LOWER(_email) = 'crepychat@gmail.com' THEN
    RETURN true;
  END IF;

  SELECT role INTO _role
  FROM public.profiles
  WHERE user_id = auth.uid()::text
  LIMIT 1;

  RETURN COALESCE(_role = 'super_admin', false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  _role TEXT;
  _email TEXT;
BEGIN
  -- Super admin has all admin privileges
  _email := NULLIF(current_setting('request.jwt.claims', true)::jsonb->>'email', '');
  IF LOWER(_email) = 'crepychat@gmail.com' THEN
    RETURN true;
  END IF;

  SELECT role INTO _role
  FROM public.profiles
  WHERE user_id = auth.uid()::text
  LIMIT 1;

  RETURN COALESCE(_role IN ('super_admin', 'admin'), false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.has_role(_role TEXT, _user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
DECLARE
  _user_role TEXT;
  _email TEXT;
BEGIN
  IF _user_id IS NULL THEN
    RETURN false;
  END IF;

  _email := NULLIF(current_setting('request.jwt.claims', true)::jsonb->>'email', '');
  IF LOWER(_email) = 'crepychat@gmail.com' THEN
    RETURN true;
  END IF;

  SELECT role INTO _user_role
  FROM public.profiles
  WHERE user_id = _user_id::text
  LIMIT 1;

  IF _role = 'admin' THEN
    RETURN COALESCE(_user_role IN ('super_admin', 'admin'), false);
  END IF;

  RETURN COALESCE(_user_role = _role, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- 3. Dynamic Config Table: site_content (CMS & Live Text/Banners)
CREATE TABLE IF NOT EXISTS public.site_content (
  key TEXT PRIMARY KEY,
  section TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS site_content_section_idx ON public.site_content(section);

-- 4. Dynamic Config Table: feature_switches (Live Feature Gates)
CREATE TABLE IF NOT EXISTS public.feature_switches (
  feature_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  min_app_version TEXT NOT NULL DEFAULT '1.0.0',
  allowed_tiers TEXT[] NOT NULL DEFAULT ARRAY['free', 'pro', 'elite'],
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Backwards-compatible view / table for feature_flags
CREATE TABLE IF NOT EXISTS public.feature_flags (
  key TEXT PRIMARY KEY,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  description TEXT,
  allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['user', 'admin'],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Release Center Table: app_releases
CREATE TABLE IF NOT EXISTS public.app_releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,
  min_version TEXT NOT NULL DEFAULT '1.0.0',
  channel TEXT NOT NULL DEFAULT 'stable' CHECK (channel IN ('stable', 'beta')),
  title TEXT NOT NULL DEFAULT '',
  mandatory BOOLEAN NOT NULL DEFAULT false,
  changelog TEXT[] NOT NULL DEFAULT '{}',
  download_url TEXT,
  published BOOLEAN NOT NULL DEFAULT true,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS app_releases_channel_idx ON public.app_releases(channel);
CREATE INDEX IF NOT EXISTS app_releases_published_idx ON public.app_releases(published);
CREATE INDEX IF NOT EXISTS app_releases_created_at_idx ON public.app_releases(created_at DESC);

-- 6. Global Announcements Table: global_announcements
CREATE TABLE IF NOT EXISTS public.global_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'critical')),
  active BOOLEAN NOT NULL DEFAULT true,
  dismissible BOOLEAN NOT NULL DEFAULT true,
  action_label TEXT,
  action_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS global_announcements_active_idx ON public.global_announcements(active);

-- 7. Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_switches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_announcements ENABLE ROW LEVEL SECURITY;

-- Profiles RLS Policies
DROP POLICY IF EXISTS "Public profiles read" ON public.profiles;
CREATE POLICY "Public profiles read" ON public.profiles
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid()::text)
  WITH CHECK (
    user_id = auth.uid()::text 
    AND (role IS NULL OR role = (SELECT role FROM public.profiles WHERE user_id = auth.uid()::text))
  );

DROP POLICY IF EXISTS "Super admins can manage all profiles" ON public.profiles;
CREATE POLICY "Super admins can manage all profiles" ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- site_content RLS Policies
DROP POLICY IF EXISTS "Anyone can read site content" ON public.site_content;
CREATE POLICY "Anyone can read site content" ON public.site_content
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "Admins can manage site content" ON public.site_content;
CREATE POLICY "Admins can manage site content" ON public.site_content
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- feature_switches RLS Policies
DROP POLICY IF EXISTS "Anyone can read feature switches" ON public.feature_switches;
CREATE POLICY "Anyone can read feature switches" ON public.feature_switches
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "Admins can manage feature switches" ON public.feature_switches;
CREATE POLICY "Admins can manage feature switches" ON public.feature_switches
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- feature_flags RLS Policies
DROP POLICY IF EXISTS "Anyone can read feature flags" ON public.feature_flags;
CREATE POLICY "Anyone can read feature flags" ON public.feature_flags
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "Admins can manage feature flags" ON public.feature_flags;
CREATE POLICY "Admins can manage feature flags" ON public.feature_flags
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- app_releases RLS Policies
DROP POLICY IF EXISTS "Anyone can view published releases" ON public.app_releases;
CREATE POLICY "Anyone can view published releases" ON public.app_releases
  FOR SELECT TO public USING (published = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage app releases" ON public.app_releases;
CREATE POLICY "Admins can manage app releases" ON public.app_releases
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- global_announcements RLS Policies
DROP POLICY IF EXISTS "Anyone can view active announcements" ON public.global_announcements;
CREATE POLICY "Anyone can view active announcements" ON public.global_announcements
  FOR SELECT TO public USING (active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage announcements" ON public.global_announcements;
CREATE POLICY "Admins can manage announcements" ON public.global_announcements
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8. Realtime Replication
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.site_content;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.feature_switches;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.feature_flags;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.app_releases;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.global_announcements;
    EXCEPTION WHEN OTHERS THEN NULL; END;
  END IF;
END $$;

-- 9. Automatic Profile Creation Trigger on Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  _role TEXT := 'user';
BEGIN
  IF LOWER(NEW.email) = 'crepychat@gmail.com' THEN
    _role := 'super_admin';
  END IF;

  INSERT INTO public.profiles (user_id, email, name, username, avatar_url, role, beta_tester)
  VALUES (
    NEW.id::text,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    _role,
    CASE WHEN _role = 'super_admin' THEN true ELSE false END
  )
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    role = CASE WHEN LOWER(EXCLUDED.email) = 'crepychat@gmail.com' THEN 'super_admin' ELSE public.profiles.role END,
    updated_at = now();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 10. Seed Initial Production Data

-- 10A. Feature Switches
INSERT INTO public.feature_switches (feature_id, name, is_enabled, min_app_version, allowed_tiers, description)
VALUES
  ('ai_workout_builder', 'AI Workout Builder', true, '1.0.0', ARRAY['free', 'pro', 'elite'], 'Gemini-powered personalized workout plan generation'),
  ('ocr_scanner', 'Nutrition & Equipment OCR Scanner', true, '1.0.0', ARRAY['free', 'pro', 'elite'], 'Camera text recognition for nutrition labels and gym equipment'),
  ('one_rep_max_calc', '1RM Strength Calculator', true, '1.0.0', ARRAY['free', 'pro', 'elite'], 'Scientific 1RM and percentage load calculator'),
  ('nutrition_tracker', 'Macro & Nutrition Tracker', true, '1.0.0', ARRAY['free', 'pro', 'elite'], 'Calorie and macronutrient logging dashboard'),
  ('pose_vision_tracking', 'Pose Vision AI Correction', true, '1.0.0', ARRAY['pro', 'elite'], 'Realtime MediaPipe camera rep counting and posture feedback'),
  ('community_chat', 'Realtime Community Chat', true, '1.0.0', ARRAY['free', 'pro', 'elite'], 'Live member chat channels, threads, and direct messages'),
  ('vault_offline_sync', 'Offline Vault Sync', true, '1.0.0', ARRAY['free', 'pro', 'elite'], 'IndexedDB offline caching for exercises and workout logs'),
  ('maintenance_mode', 'Global Maintenance Mode', false, '1.0.0', ARRAY['free', 'pro', 'elite'], 'When enabled, puts public pages in scheduled maintenance state'),
  ('beta_channel_access', 'Beta Channel Opt-in', true, '1.0.0', ARRAY['free', 'pro', 'elite'], 'Allows enrolled beta testers to test pre-release builds')
ON CONFLICT (feature_id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  updated_at = now();

-- Also mirror in feature_flags for backward compatibility
INSERT INTO public.feature_flags (key, is_enabled, description, allowed_roles)
VALUES
  ('maintenance_banner', false, 'Emergency system maintenance banner shown at top of app', ARRAY['admin']),
  ('ai_workout_generator', true, 'Gemini-powered personalized workout generator module', ARRAY['user', 'admin']),
  ('ocr_scanner', true, 'Camera-assisted nutrition and equipment label OCR scanner', ARRAY['user', 'admin']),
  ('realtime_pose_detection', true, 'MediaPipe vision pose correction during workout sessions', ARRAY['user', 'admin']),
  ('beta_channel_access', true, 'Enables users to opt-in to early preview channels and bleeding-edge builds', ARRAY['user', 'admin']),
  ('offline_sync_engine', true, 'IndexedDB client-side workout offline caching and synchronization', ARRAY['user', 'admin'])
ON CONFLICT (key) DO UPDATE SET
  description = EXCLUDED.description,
  updated_at = now();

-- 10B. Site Content (CMS Defaults)
INSERT INTO public.site_content (key, section, content)
VALUES
  ('hero_section', 'home', '{
    "headline": "Sculpt Your Ultimate Strength & Physique",
    "subtitle": "AI-guided hyper-personalized workouts, real-time computer vision pose analysis, and scientific nutrition tracking.",
    "badge_text": "FitFusion v8.0 Active",
    "cta_primary": "Start Workout",
    "cta_secondary": "Explore Plans"
  }'::jsonb),
  ('motivation_quote', 'home', '{
    "quote": "Discipline is choosing between what you want now and what you want most.",
    "author": "FitFusion Coaching",
    "category": "strength"
  }'::jsonb),
  ('maintenance_settings', 'system', '{
    "is_enabled": false,
    "headline": "Scheduled System Maintenance",
    "message": "We are currently deploying an update to enhance AI vision models and performance. We will be back shortly.",
    "eta": "Expected completion: 15 minutes"
  }'::jsonb),
  ('workout_catalog_notice', 'workouts', '{
    "title": "Fresh Workouts Available",
    "notice": "New high-intensity resistance training routines added this week.",
    "badge": "Updated"
  }'::jsonb),
  ('announcement_banner', 'global', '{
    "active": true,
    "text": "FitFusion v8.0 Centralized Remote Admin is now live with real-time controls!",
    "action_label": "View Details",
    "action_url": "/admin"
  }'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 10C. App Releases
INSERT INTO public.app_releases (version, min_version, channel, title, mandatory, changelog, download_url, published, active)
VALUES
  (
    'v8.0.0',
    '1.0.0',
    'stable',
    'FitFusion 8.0 Super Admin & Remote Config Engine',
    false,
    ARRAY[
      'Super Admin Master Control System with RLS security policies',
      'Dynamic Remote Configuration for features, content, and releases',
      'Realtime announcement banner synchronized across all client devices',
      'Unified Supabase connection to project ojapqugvomkekvzfxzye'
    ],
    'https://github.com/crepychat45/fit-fusion-mobile/releases/latest',
    true,
    true
  )
ON CONFLICT DO NOTHING;

-- 10D. Global Announcements
INSERT INTO public.global_announcements (title, message, type, active, dismissible, action_label, action_url)
VALUES
  (
    'FitFusion 8.0 Centralized System Live',
    'Welcome to the new enterprise control engine. Features and releases are now remotely configurable.',
    'info',
    true,
    true,
    'Explore Features',
    '/admin'
  )
ON CONFLICT DO NOTHING;
