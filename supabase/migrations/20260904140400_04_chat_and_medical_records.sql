-- ==============================================================================
-- Migration: 04_chat_and_medical_records.sql
-- Description: Schema for chat threads, AI coaching messages, and analyzed
--              medical lab biomarkers.
-- ==============================================================================

-- 1. Chat Threads Table
CREATE TABLE IF NOT EXISTS public.chat_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID,
  user_id TEXT,
  title TEXT NOT NULL DEFAULT 'New Chat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure columns exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'chat_threads' AND column_name = 'owner_id') THEN
    ALTER TABLE public.chat_threads ADD COLUMN owner_id UUID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'chat_threads' AND column_name = 'user_id') THEN
    ALTER TABLE public.chat_threads ADD COLUMN user_id TEXT;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS chat_threads_owner_id_idx ON public.chat_threads(owner_id);
CREATE INDEX IF NOT EXISTS chat_threads_user_id_idx ON public.chat_threads(user_id);
CREATE INDEX IF NOT EXISTS chat_threads_updated_at_idx ON public.chat_threads(updated_at DESC);

-- 2. Chat Messages Table
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  sender TEXT NOT NULL DEFAULT 'user',
  content TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_messages_thread_id_idx ON public.chat_messages(thread_id);
CREATE INDEX IF NOT EXISTS chat_messages_created_at_idx ON public.chat_messages(created_at ASC);

-- 3. Medical Records & Lab Biomarkers Table
CREATE TABLE IF NOT EXISTS public.medical_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  file_name TEXT NOT NULL,
  summary TEXT,
  biomarkers JSONB NOT NULL DEFAULT '[]'::jsonb,
  actionable_advice JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS medical_records_user_id_idx ON public.medical_records(user_id);
CREATE INDEX IF NOT EXISTS medical_records_created_at_idx ON public.medical_records(created_at DESC);
