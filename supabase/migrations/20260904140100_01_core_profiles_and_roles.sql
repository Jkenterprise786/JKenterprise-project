-- ==============================================================================
-- Migration: 01_core_profiles_and_roles.sql
-- Description: User profiles, role hierarchy ('super_admin', 'admin', 'user'),
--              helper functions, and auth signup triggers.
-- ==============================================================================

-- 1. Create Profiles Table if not exists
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

-- 2. Ensure all columns exist idempotently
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

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'fitness_level') THEN
    ALTER TABLE public.profiles ADD COLUMN fitness_level TEXT DEFAULT 'beginner';
  END IF;
END $$;

-- 3. Ensure role check constraint includes 'super_admin'
DO $$
BEGIN
  ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('super_admin', 'admin', 'user'));
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

-- 4. Indexes for rapid lookups
CREATE INDEX IF NOT EXISTS profiles_role_idx ON public.profiles(role);
CREATE INDEX IF NOT EXISTS profiles_beta_tester_idx ON public.profiles(beta_tester);
CREATE INDEX IF NOT EXISTS profiles_is_suspended_idx ON public.profiles(is_suspended);
CREATE INDEX IF NOT EXISTS profiles_email_idx ON public.profiles(email);
CREATE INDEX IF NOT EXISTS profiles_user_id_idx ON public.profiles(user_id);

-- 5. Helper Security Functions (Super Admin & Admin Verification)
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
  _actual_role TEXT;
BEGIN
  SELECT role INTO _actual_role
  FROM public.profiles
  WHERE user_id = _user_id::text
  LIMIT 1;

  RETURN COALESCE(_actual_role = _role, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- 6. Trigger for automated profile generation on new Supabase auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  _initial_role TEXT := 'user';
BEGIN
  -- Grant super_admin automatically to project owner
  IF LOWER(NEW.email) = 'crepychat@gmail.com' THEN
    _initial_role := 'super_admin';
  END IF;

  INSERT INTO public.profiles (
    user_id,
    email,
    name,
    avatar_url,
    role,
    subscription_tier,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id::text,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    _initial_role,
    'free',
    now(),
    now()
  )
  ON CONFLICT (user_id) DO UPDATE
  SET
    email = EXCLUDED.email,
    name = COALESCE(public.profiles.name, EXCLUDED.name),
    avatar_url = COALESCE(public.profiles.avatar_url, EXCLUDED.avatar_url),
    role = CASE WHEN LOWER(EXCLUDED.email) = 'crepychat@gmail.com' THEN 'super_admin' ELSE public.profiles.role END,
    updated_at = now();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Attach trigger to auth.users if available
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
  END IF;
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;
