import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Database,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  Table,
  CheckCircle2,
  FileCode,
  Terminal,
  GitBranch,
  Play,
  Layers,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { checkAndBootstrapDatabase, triggerRemoteSync, DatabaseHealthStatus } from "@/integrations/supabase/bootstrap";

const MIGRATION_MODULES = [
  {
    file: "01_core_profiles_and_roles.sql",
    title: "Core Profiles & Role Hierarchy",
    desc: "Profiles table, super_admin/admin/user role checks, is_super_admin(), is_admin(), handle_new_user() auth triggers."
  },
  {
    file: "02_app_releases_and_channels.sql",
    title: "App Releases & Release Channels",
    desc: "Version tracking, stable/beta channel segmentation, mandatory update enforcement, changelog arrays."
  },
  {
    file: "03_feature_flags_and_remote_config.sql",
    title: "Feature Switches & Remote CMS",
    desc: "Live feature switches, site_content CMS table, global_announcements banner broadcasts, initial seed records."
  },
  {
    file: "04_chat_and_medical_records.sql",
    title: "Chat Threads & Medical Records",
    desc: "AI coach conversation threads, message histories, and clinical biomarker analysis persistence."
  },
  {
    file: "05_rls_and_security_policies.sql",
    title: "Row Level Security (RLS) & Realtime",
    desc: "RLS policies for authenticated and anon users, admin overrides, and Supabase Realtime publication setup."
  }
];

const MASTER_SQL_SCRIPT = `-- ==============================================================================
-- FitFusion Automated Schema & Migration Pipeline
-- Project Ref: ojapqugvomkekvzfxzye
-- Run via: npm run db:sync OR in Supabase SQL Editor
-- ==============================================================================

-- 1. Profiles Table & Roles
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

DO $$
BEGIN
  ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('super_admin', 'admin', 'user'));
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS profiles_role_idx ON public.profiles(role);
CREATE INDEX IF NOT EXISTS profiles_user_id_idx ON public.profiles(user_id);

-- 2. Helper Security Functions
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
DECLARE
  _role TEXT;
  _email TEXT;
BEGIN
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

-- 3. Dynamic Tables
CREATE TABLE IF NOT EXISTS public.app_releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,
  min_version TEXT NOT NULL DEFAULT '1.0.0',
  channel TEXT NOT NULL DEFAULT 'stable' CHECK (channel IN ('stable', 'beta')),
  title TEXT NOT NULL DEFAULT '',
  changelog JSONB NOT NULL DEFAULT '[]'::jsonb,
  mandatory BOOLEAN NOT NULL DEFAULT false,
  download_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.feature_switches (
  feature_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  min_app_version TEXT NOT NULL DEFAULT '1.0.0',
  allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['super_admin', 'admin', 'user'],
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.feature_flags (
  key TEXT PRIMARY KEY,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  description TEXT,
  allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['super_admin', 'admin', 'user'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_content (
  key TEXT PRIMARY KEY,
  section TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.global_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'critical')),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chat_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID,
  user_id TEXT,
  title TEXT NOT NULL DEFAULT 'New Chat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  sender TEXT NOT NULL DEFAULT 'user',
  content TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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

-- 4. RLS & Realtime
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_switches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;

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

-- Realtime Publication
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.app_releases; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.feature_switches; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.feature_flags; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.site_content; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.global_announcements; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;
`;

export function SqlMigrationHub() {
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [healthStatus, setHealthStatus] = useState<DatabaseHealthStatus | null>(null);

  const runDiagnostics = async () => {
    setChecking(true);
    try {
      const status = await checkAndBootstrapDatabase();
      setHealthStatus(status);
      if (status.healthy) {
        toast.success("Database Health: 100% Operational", {
          description: "All core Supabase tables and schemas are verified online."
        });
      } else {
        toast.warning("Pending Tables Detected", {
          description: `Missing: ${status.missingTables.join(", ")}. Run migration script.`
        });
      }
    } catch (err: any) {
      toast.error("Diagnostics check failed", { description: err?.message });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    runDiagnostics();
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(MASTER_SQL_SCRIPT);
    setCopied(true);
    toast.success("SQL Migration Script Copied!", {
      description: "Paste and execute in the Supabase SQL Editor."
    });
    setTimeout(() => setCopied(false), 3000);
  };

  const handleTriggerSync = async () => {
    setSyncing(true);
    try {
      const res = await triggerRemoteSync();
      if (res.success) {
        toast.success("Sync Triggered", { description: res.message });
      } else {
        toast.info("CLI / Script Sync Recommended", {
          description: "Run 'npm run db:sync' or paste into the Supabase SQL Editor."
        });
      }
      await runDiagnostics();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight">Supabase Auto-Migration & Schema Sync Pipeline</h2>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 font-mono text-xs">
              ojapqugvomkekvzfxzye
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Automated schema deployments, GitHub Actions CI/CD pipeline, and client-side bootstrap diagnostics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={runDiagnostics}
            disabled={checking}
            className="gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} />
            Run Diagnostics
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleTriggerSync}
            disabled={syncing}
            className="gap-1.5 border-primary/30"
          >
            <Play className={`w-3.5 h-3.5 text-primary ${syncing ? "animate-pulse" : ""}`} />
            Sync Schema
          </Button>

          <Button
            size="sm"
            onClick={() => window.open("https://supabase.com/dashboard/project/ojapqugvomkekvzfxzye/sql/new", "_blank")}
            className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Supabase SQL Editor
          </Button>
        </div>
      </div>

      {/* Live Table Health Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {[
          { name: "profiles", label: "User Profiles & Roles" },
          { name: "app_releases", label: "App Releases" },
          { name: "feature_switches", label: "Feature Switches" },
          { name: "site_content", label: "Dynamic CMS" },
          { name: "global_announcements", label: "Announcements" },
        ].map((item) => {
          const detail = healthStatus?.tableDetails[item.name];
          const isOnline = detail?.exists ?? false;

          return (
            <div
              key={item.name}
              className={`p-3.5 rounded-xl border backdrop-blur-md flex flex-col justify-between space-y-2 transition-all ${
                isOnline
                  ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <Table className="w-4 h-4 opacity-70" />
                {isOnline ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                )}
              </div>
              <div>
                <div className="text-xs font-semibold">{item.label}</div>
                <div className="text-[10px] font-mono opacity-80">{item.name}</div>
              </div>
              <div className="text-[11px] font-medium pt-1 border-t border-border/40">
                {isOnline ? `Online (${detail?.rowCount ?? 0} rows)` : "Requires Migration"}
              </div>
            </div>
          );
        })}
      </div>

      {/* Migration Modules List */}
      <Card className="border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            Declarative Migration Modules (`supabase/migrations/`)
          </CardTitle>
          <CardDescription className="text-xs">
            Modular, idempotent migration scripts executed via CLI, GitHub Actions, and Node.js sync runner.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {MIGRATION_MODULES.map((mod, idx) => (
            <div
              key={mod.file}
              className="p-3 rounded-lg border border-border/40 bg-card/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    0{idx + 1}. {mod.title}
                  </span>
                  <code className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-primary">
                    {mod.file}
                  </code>
                </div>
                <p className="text-[11px] text-muted-foreground">{mod.desc}</p>
              </div>
              <Badge variant="outline" className="text-[10px] self-start sm:self-auto border-emerald-500/40 text-emerald-600 bg-emerald-500/5">
                Idempotent
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Automation Pipeline Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-primary" />
              GitHub Actions Auto-Sync (.github/workflows/db-sync.yml)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <p>Triggers automatically on every git push affecting <code className="text-foreground font-mono">supabase/migrations/**</code>.</p>
            <p>Uses <code className="text-foreground font-mono">supabase/setup-cli@v1</code> and executes <code className="text-foreground font-mono">supabase db push</code> against project reference <code className="text-foreground font-mono">ojapqugvomkekvzfxzye</code>.</p>
            <div className="p-2.5 rounded-lg bg-slate-950 font-mono text-[11px] text-slate-300">
              git push origin main → GitHub Action deploys schema diffs instantly
            </div>
          </CardContent>
        </Card>

        <Card className="border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Terminal className="w-4 h-4 text-primary" />
              1-Command Developer Sync (`npm run db:sync`)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <p>Run locally or in CI environments to provision missing tables and sync schema:</p>
            <div className="p-2.5 rounded-lg bg-slate-950 font-mono text-[11px] text-emerald-400">
              npm run db:sync
            </div>
            <p className="text-[11px]">Automatically reads all migrations, verifies table health, and connects via service role or direct Postgres connection.</p>
          </CardContent>
        </Card>
      </div>

      {/* SQL Script Viewer */}
      <Card className="border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xl">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <FileCode className="w-4 h-4 text-primary" />
              Consolidated Migration Script
            </CardTitle>
            <CardDescription className="text-xs">
              Complete consolidated idempotent script for manual execution in the Supabase SQL editor if needed.
            </CardDescription>
          </div>

          <Button
            size="sm"
            onClick={handleCopy}
            className="gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied!" : "Copy SQL Script"}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 p-4">
            <pre className="text-[11px] font-mono text-emerald-400 overflow-x-auto max-h-[360px] leading-relaxed select-all">
              {MASTER_SQL_SCRIPT}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
