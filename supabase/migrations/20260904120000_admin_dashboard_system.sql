-- ==============================================================================
-- FitFusion Admin Dashboard & Centralized Management System Migration
-- Migration: 20260904120000_admin_dashboard_system.sql
-- ==============================================================================

-- 1. Profiles Table Enhancement (Role & Beta Tester Management)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN role TEXT NOT NULL DEFAULT 'user';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'beta_tester'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN beta_tester BOOLEAN NOT NULL DEFAULT false;
  END IF;
END $$;

-- Ensure constraint on role
DO $$
BEGIN
  ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('user', 'admin'));
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS profiles_role_idx ON public.profiles(role);
CREATE INDEX IF NOT EXISTS profiles_beta_tester_idx ON public.profiles(beta_tester);

-- 2. Helper Functions for Role Checking
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  _role TEXT;
  _email TEXT;
BEGIN
  -- Check user email fallback for app administrator
  _email := NULLIF(current_setting('request.jwt.claims', true)::jsonb->>'email', '');
  IF _email = 'crepychat@gmail.com' THEN
    RETURN true;
  END IF;

  SELECT role INTO _role
  FROM public.profiles
  WHERE user_id = auth.uid()::text
  LIMIT 1;

  RETURN COALESCE(_role = 'admin', false);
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
  IF _role = 'admin' AND _email = 'crepychat@gmail.com' THEN
    RETURN true;
  END IF;

  SELECT role INTO _user_role
  FROM public.profiles
  WHERE user_id = _user_id::text
  LIMIT 1;

  RETURN COALESCE(_user_role = _role, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- 3. Required Admin Tables

-- 3A. app_releases
CREATE TABLE IF NOT EXISTS public.app_releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,
  min_version TEXT NOT NULL DEFAULT '1.0.0',
  channel TEXT NOT NULL DEFAULT 'stable' CHECK (channel IN ('stable', 'beta')),
  title TEXT NOT NULL,
  changelog JSONB NOT NULL DEFAULT '[]'::jsonb,
  mandatory BOOLEAN NOT NULL DEFAULT false,
  download_url TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3B. feature_flags
CREATE TABLE IF NOT EXISTS public.feature_flags (
  key TEXT PRIMARY KEY,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  description TEXT,
  allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['user', 'admin'],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3C. global_announcements
CREATE TABLE IF NOT EXISTS public.global_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'critical')),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ
);

-- 4. Grants & Permissions
GRANT SELECT ON public.app_releases TO anon, authenticated;
GRANT ALL ON public.app_releases TO authenticated, service_role;

GRANT SELECT ON public.feature_flags TO anon, authenticated;
GRANT ALL ON public.feature_flags TO authenticated, service_role;

GRANT SELECT ON public.global_announcements TO anon, authenticated;
GRANT ALL ON public.global_announcements TO authenticated, service_role;

-- 5. Row Level Security (RLS)

-- 5A. app_releases RLS
ALTER TABLE public.app_releases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active releases" ON public.app_releases;
CREATE POLICY "Public can view active releases"
ON public.app_releases FOR SELECT
USING (active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert releases" ON public.app_releases;
CREATE POLICY "Admins can insert releases"
ON public.app_releases FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update releases" ON public.app_releases;
CREATE POLICY "Admins can update releases"
ON public.app_releases FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete releases" ON public.app_releases;
CREATE POLICY "Admins can delete releases"
ON public.app_releases FOR DELETE TO authenticated
USING (public.is_admin());

-- 5B. feature_flags RLS
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view feature flags" ON public.feature_flags;
CREATE POLICY "Anyone can view feature flags"
ON public.feature_flags FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Admins can insert feature flags" ON public.feature_flags;
CREATE POLICY "Admins can insert feature flags"
ON public.feature_flags FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update feature flags" ON public.feature_flags;
CREATE POLICY "Admins can update feature flags"
ON public.feature_flags FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete feature flags" ON public.feature_flags;
CREATE POLICY "Admins can delete feature flags"
ON public.feature_flags FOR DELETE TO authenticated
USING (public.is_admin());

-- 5C. global_announcements RLS
ALTER TABLE public.global_announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view active announcements" ON public.global_announcements;
CREATE POLICY "Anyone can view active announcements"
ON public.global_announcements FOR SELECT
USING (active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert announcements" ON public.global_announcements;
CREATE POLICY "Admins can insert announcements"
ON public.global_announcements FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update announcements" ON public.global_announcements;
CREATE POLICY "Admins can update announcements"
ON public.global_announcements FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete announcements" ON public.global_announcements;
CREATE POLICY "Admins can delete announcements"
ON public.global_announcements FOR DELETE TO authenticated
USING (public.is_admin());

-- 6. Trigger for updated_at
CREATE OR REPLACE FUNCTION public.set_admin_table_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_app_releases_updated_at ON public.app_releases;
CREATE TRIGGER trg_app_releases_updated_at
BEFORE UPDATE ON public.app_releases
FOR EACH ROW EXECUTE FUNCTION public.set_admin_table_updated_at();

DROP TRIGGER IF EXISTS trg_feature_flags_updated_at ON public.feature_flags;
CREATE TRIGGER trg_feature_flags_updated_at
BEFORE UPDATE ON public.feature_flags
FOR EACH ROW EXECUTE FUNCTION public.set_admin_table_updated_at();

-- 7. Realtime Enablement
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_releases;
  EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.feature_flags;
  EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.global_announcements;
  EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL;
  END;
END $$;

-- 8. Seed Initial Default Data
INSERT INTO public.feature_flags (key, is_enabled, description, allowed_roles)
VALUES
  ('maintenance_banner', false, 'Emergency system maintenance banner shown at top of app', ARRAY['admin']),
  ('ai_workout_generator', true, 'Gemini-powered personalized workout generator module', ARRAY['user', 'admin']),
  ('ocr_scanner', true, 'Camera-assisted nutrition and equipment label OCR scanner', ARRAY['user', 'admin']),
  ('realtime_pose_detection', true, 'MediaPipe vision pose correction during workout sessions', ARRAY['user', 'admin']),
  ('beta_channel_access', true, 'Enables users to opt-in to early preview channels and bleeding-edge builds', ARRAY['user', 'admin']),
  ('offline_sync_engine', true, 'IndexedDB client-side workout offline caching and synchronization', ARRAY['user', 'admin'])
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.app_releases (version, min_version, channel, title, changelog, mandatory, download_url, active)
VALUES
  (
    'v8.0.0',
    '1.0.0',
    'stable',
    'FitFusion 8.0 Major Production Release',
    '["Full-stack Admin Dashboard and Centralized Control System", "Realtime Supabase broadcast synchronization for instant updates", "Enhanced light & dark liquid glassmorphic theme styling", "Performance optimizations and sub-second cold starts"]'::jsonb,
    false,
    'https://github.com/crepychat45/fit-fusion-mobile/releases/latest',
    true
  )
ON CONFLICT DO NOTHING;

INSERT INTO public.global_announcements (title, message, type, active)
VALUES
  (
    'Welcome to FitFusion 8.0!',
    'Our centralized management engine is now live. Enjoy real-time updates and lightning-fast workout generation.',
    'info',
    true
  )
ON CONFLICT DO NOTHING;
