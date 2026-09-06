-- ==============================================================================
-- Migration: 05_rls_and_security_policies.sql
-- Description: Complete Row Level Security policies securing admin controls
--              while keeping public data readable and user data private.
-- ==============================================================================

-- 1. Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_switches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;

-- 2. Grants
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT SELECT ON public.app_releases TO anon, authenticated;
GRANT SELECT ON public.feature_switches TO anon, authenticated;
GRANT SELECT ON public.feature_flags TO anon, authenticated;
GRANT SELECT ON public.site_content TO anon, authenticated;
GRANT SELECT ON public.global_announcements TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_threads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.medical_records TO authenticated;

-- ==============================================================================
-- 3. PROFILES POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can read their own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid()::text = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid()::text = user_id OR public.is_admin())
  WITH CHECK (
    -- Normal users cannot promote themselves to admin/super_admin or alter suspension
    (auth.uid()::text = user_id AND role = (SELECT p.role FROM public.profiles p WHERE p.user_id = auth.uid()::text) AND is_suspended = false)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;
CREATE POLICY "Admins can manage all profiles"
  ON public.profiles FOR ALL
  USING (public.is_admin());

-- ==============================================================================
-- 4. APP RELEASES POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Public can view app releases" ON public.app_releases;
CREATE POLICY "Public can view app releases"
  ON public.app_releases FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can insert app releases" ON public.app_releases;
CREATE POLICY "Admins can insert app releases"
  ON public.app_releases FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update app releases" ON public.app_releases;
CREATE POLICY "Admins can update app releases"
  ON public.app_releases FOR UPDATE
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete app releases" ON public.app_releases;
CREATE POLICY "Admins can delete app releases"
  ON public.app_releases FOR DELETE
  USING (public.is_admin());

-- ==============================================================================
-- 5. FEATURE SWITCHES & FEATURE FLAGS POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Public can view feature switches" ON public.feature_switches;
CREATE POLICY "Public can view feature switches"
  ON public.feature_switches FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage feature switches" ON public.feature_switches;
CREATE POLICY "Admins can manage feature switches"
  ON public.feature_switches FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view feature flags" ON public.feature_flags;
CREATE POLICY "Public can view feature flags"
  ON public.feature_flags FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage feature flags" ON public.feature_flags;
CREATE POLICY "Admins can manage feature flags"
  ON public.feature_flags FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 6. SITE CONTENT POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Public can view site content" ON public.site_content;
CREATE POLICY "Public can view site content"
  ON public.site_content FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage site content" ON public.site_content;
CREATE POLICY "Admins can manage site content"
  ON public.site_content FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 7. GLOBAL ANNOUNCEMENTS POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Public can view active announcements" ON public.global_announcements;
CREATE POLICY "Public can view active announcements"
  ON public.global_announcements FOR SELECT
  USING (active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage announcements" ON public.global_announcements;
CREATE POLICY "Admins can manage announcements"
  ON public.global_announcements FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 8. CHAT THREADS & MESSAGES POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view their chat threads" ON public.chat_threads;
CREATE POLICY "Users can view their chat threads"
  ON public.chat_threads FOR SELECT
  USING (auth.uid() = owner_id OR auth.uid()::text = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can create their chat threads" ON public.chat_threads;
CREATE POLICY "Users can create their chat threads"
  ON public.chat_threads FOR INSERT
  WITH CHECK (auth.uid() = owner_id OR auth.uid()::text = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update their chat threads" ON public.chat_threads;
CREATE POLICY "Users can update their chat threads"
  ON public.chat_threads FOR UPDATE
  USING (auth.uid() = owner_id OR auth.uid()::text = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can delete their chat threads" ON public.chat_threads;
CREATE POLICY "Users can delete their chat threads"
  ON public.chat_threads FOR DELETE
  USING (auth.uid() = owner_id OR auth.uid()::text = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can view messages in their threads" ON public.chat_messages;
CREATE POLICY "Users can view messages in their threads"
  ON public.chat_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.chat_threads t
      WHERE t.id = chat_messages.thread_id
        AND (t.owner_id = auth.uid() OR t.user_id = auth.uid()::text OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Users can create messages in their threads" ON public.chat_messages;
CREATE POLICY "Users can create messages in their threads"
  ON public.chat_messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.chat_threads t
      WHERE t.id = chat_messages.thread_id
        AND (t.owner_id = auth.uid() OR t.user_id = auth.uid()::text OR public.is_admin())
    )
  );

-- ==============================================================================
-- 9. MEDICAL RECORDS POLICIES
-- ==============================================================================
DROP POLICY IF EXISTS "Users can view own medical records" ON public.medical_records;
CREATE POLICY "Users can view own medical records"
  ON public.medical_records FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert own medical records" ON public.medical_records;
CREATE POLICY "Users can insert own medical records"
  ON public.medical_records FOR INSERT
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own medical records" ON public.medical_records;
CREATE POLICY "Users can update own medical records"
  ON public.medical_records FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can delete own medical records" ON public.medical_records;
CREATE POLICY "Users can delete own medical records"
  ON public.medical_records FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- ==============================================================================
-- 10. REALTIME PUBLICATION SETUP
-- ==============================================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;

  -- Add tables idempotently to publication
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_releases;
  EXCEPTION WHEN duplicate_object THEN NULL; END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.feature_switches;
  EXCEPTION WHEN duplicate_object THEN NULL; END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.feature_flags;
  EXCEPTION WHEN duplicate_object THEN NULL; END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.site_content;
  EXCEPTION WHEN duplicate_object THEN NULL; END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.global_announcements;
  EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;
