import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Package,
  Flag,
  Users,
  Radio,
  Activity,
  ArrowLeft,
  Shield,
  Sparkles,
  RefreshCw,
  Zap,
  Globe,
  CheckCircle2,
  FileText,
  Wrench,
  Database,
  Crown,
  Bot,
  ShieldAlert,
  Gauge,
  Trophy,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAdminSync } from "@/hooks/use-admin-sync";
import { useAdminRole } from "@/hooks/use-admin-role";
import { useRemoteConfig } from "@/hooks/useRemoteConfig";
import { supabase } from "@/integrations/supabase/client";
import { AdminUser, UserRole } from "@/types/admin";
import { getStoredAdminUsers, saveStoredAdminUsers } from "@/utils/admin-user-storage";

// Sub-modules
import { AdminOverview } from "@/components/admin/admin-overview";
import { ReleaseManager } from "@/components/admin/release-manager";
import { FeatureFlagManager } from "@/components/admin/feature-flag-manager";
import { UserManager } from "@/components/admin/user-manager";
import { AnnouncementManager } from "@/components/admin/announcement-manager";
import { SystemDiagnostics } from "@/components/admin/system-diagnostics";
import { ContentCmsManager } from "@/components/admin/content-cms-manager";
import { MaintenanceModeManager } from "@/components/admin/maintenance-mode-manager";
import { SqlMigrationHub } from "@/components/admin/sql-migration-hub";
import { AiIntelligenceManager } from "@/components/admin/ai-intelligence-manager";
import { FitFusionCopilotAdmin } from "@/components/admin/fitfusion-copilot-admin";
import { SecurityManager } from "@/components/admin/security-manager";
import { VitalsManager } from "@/components/admin/vitals-manager";
import { GamificationManager } from "@/components/admin/gamification-manager";
import { MonetizationManager } from "@/components/admin/monetization-manager";
import { toast } from "sonner";

// Initial fallback users if DB query returns empty
const FALLBACK_USERS: AdminUser[] = [
  {
    id: 1,
    user_id: "usr_admin_01",
    email: "crepychat@gmail.com",
    name: "FitFusion Founder",
    username: "fitfusion_admin",
    role: "super_admin",
    beta_tester: true,
    subscription_tier: "elite",
    fitness_level: "advanced",
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 2,
    user_id: "usr_beta_02",
    email: "sarah.crossfit@gmail.com",
    name: "Sarah Jenkins",
    username: "sarah_lifts",
    role: "user",
    beta_tester: true,
    subscription_tier: "pro",
    fitness_level: "advanced",
    created_at: new Date(Date.now() - 45 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 3,
    user_id: "usr_user_03",
    email: "alex.marathon@gmail.com",
    name: "Alex Rivera",
    username: "arivera_run",
    role: "user",
    beta_tester: false,
    subscription_tier: "free",
    fitness_level: "intermediate",
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 4,
    user_id: "usr_user_04",
    email: "david.powerlift@gmail.com",
    name: "David Chen",
    username: "dchen_weights",
    role: "user",
    beta_tester: false,
    subscription_tier: "pro",
    fitness_level: "beginner",
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const { releases, flags, announcements, realtimeConnected, refetch } = useAdminSync();
  const { siteContent, maintenanceSettings, isMaintenanceMode, refresh: refreshRemoteConfig } = useRemoteConfig();
  const { user, profile, isSuperAdmin } = useAdminRole();

  const [users, setUsers] = useState<AdminUser[]>(() => getStoredAdminUsers());
  const [refreshing, setRefreshing] = useState(false);

  const fetchUsers = useCallback(async () => {
    // 1. Get stored users (which includes defaults + any manual edits)
    const stored = getStoredAdminUsers();

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        // Map stored users by multiple keys (user_id, id, email) for reliable matching
        const storedByEmail = new Map<string, AdminUser>();
        const storedById = new Map<string, AdminUser>();
        
        stored.forEach((u) => {
          if (u.email) storedByEmail.set(u.email.toLowerCase(), u);
          if (u.user_id) storedById.set(String(u.user_id), u);
          if (u.id) storedById.set(String(u.id), u);
        });

        // Track merged profiles
        const mergedMap = new Map<string, AdminUser>();
        // Pre-populate with stored users to ensure no directory members disappear
        stored.forEach((u) => mergedMap.set(String(u.user_id), u));

        data.forEach((p: any) => {
          const pUserId = String(p.user_id || p.id);
          const pEmail = p.email ? String(p.email).toLowerCase() : (pUserId === user?.id ? user?.email?.toLowerCase() : null);

          // Locate any existing stored record for this profile
          const existing =
            (pEmail ? storedByEmail.get(pEmail) : null) ||
            storedById.get(pUserId) ||
            ({} as Partial<AdminUser>);

          // Role determination: priority to existing manually configured role if not set in DB
          let assignedRole: UserRole = "user";
          if (existing.role) {
            assignedRole = existing.role;
          } else if (p.role) {
            assignedRole = p.role === "super_admin" ? "super_admin" : p.role === "admin" ? "admin" : p.role === "coach" ? "coach" : p.role === "trainer" ? "trainer" : "user";
          }

          // Tier determination: priority to existing manually configured tier
          const assignedTier = existing.subscription_tier || p.subscription_tier || "free";
          const assignedBeta = existing.beta_tester !== undefined ? existing.beta_tester : Boolean(p.beta_tester);
          const assignedSuspended = existing.is_suspended !== undefined ? existing.is_suspended : Boolean(p.is_suspended);

          const compiledUser: AdminUser = {
            id: p.id || existing.id || pUserId,
            user_id: pUserId,
            email: pEmail || existing.email || null,
            name: p.name || p.username || existing.name || "FitFusion Athlete",
            username: p.username || existing.username || (pEmail ? pEmail.split("@")[0] : `user_${pUserId.slice(0, 5)}`),
            avatar_url: p.avatar_url || existing.avatar_url,
            role: assignedRole,
            beta_tester: assignedBeta,
            is_suspended: assignedSuspended,
            subscription_tier: assignedTier,
            fitness_level: p.fitness_level || existing.fitness_level || "intermediate",
            created_at: p.created_at || existing.created_at || new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          mergedMap.set(pUserId, compiledUser);
        });

        const merged = Array.from(mergedMap.values());

        // Guarantee Super Admin privileges for current user if email matches or dev override is set
        const currentEmail = user?.email?.toLowerCase();
        if (currentEmail) {
          const owner = merged.find((u) => u.email?.toLowerCase() === currentEmail || u.user_id === user?.id);
          if (owner) {
            if (currentEmail === "crepychat@gmail.com") {
              owner.role = "super_admin";
              owner.subscription_tier = "elite";
              owner.beta_tester = true;
            }
          }
        }

        saveStoredAdminUsers(merged);
        setUsers(merged);
        return;
      }
    } catch (err) {
      console.warn("Could not query profiles for admin user list:", err);
    }

    // Fallback to stored users (includes all previous edits)
    setUsers(stored);
  }, [user]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleGlobalRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetch(), refreshRemoteConfig(), fetchUsers()]);
      toast.success("Super Admin State Synchronized with Supabase");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen pb-16 bg-gradient-to-br from-background via-background/95 to-muted/20 text-foreground transition-colors duration-300">
      {/* Liquid Glassmorphic Admin Header */}
      <header className="sticky top-0 z-30 border-b border-white/20 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl transition-all shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full h-9 w-9 text-muted-foreground hover:text-foreground"
                aria-label="Back to App"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>

            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-primary-foreground shadow-sm">
                <Crown className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-bold text-base tracking-tight text-foreground">
                    FitFusion Super Admin
                  </h1>
                  <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0 border-primary/30 text-primary">
                    v8.0 Master Control
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground hidden sm:block">
                  Centralized Remote Configuration & Governance Engine
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Maintenance Mode Pill */}
            {isMaintenanceMode && (
              <Badge variant="destructive" className="animate-pulse gap-1 py-1 text-xs">
                <Wrench className="w-3 h-3" />
                Maintenance Active
              </Badge>
            )}

            {/* Realtime Pill Indicator */}
            <Badge
              variant="outline"
              className={`text-xs gap-1.5 py-1 hidden sm:flex ${
                realtimeConnected
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                  : "bg-primary/10 text-primary border-primary/25"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  realtimeConnected ? "bg-emerald-500 animate-ping" : "bg-primary"
                }`}
              />
              {realtimeConnected ? "Realtime Live" : "Sync Polling"}
            </Badge>

            <Button
              variant="outline"
              size="sm"
              onClick={handleGlobalRefresh}
              disabled={refreshing}
              className="h-8 text-xs gap-1.5 bg-background/50 backdrop-blur-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            {/* Admin identity */}
            <div className="flex items-center gap-2 pl-2 border-l border-border/60">
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500/20 to-primary/20 text-primary flex items-center justify-center font-bold text-xs border border-primary/30">
                {(user?.email || "A").slice(0, 1).toUpperCase()}
              </div>
              <span className="text-xs font-medium text-muted-foreground hidden md:inline truncate max-w-[140px]">
                {user?.email || "Super Admin"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          {/* Liquid Glass Navigation Tabs */}
          <div className="overflow-x-auto pb-1">
            <TabsList className="bg-white/40 dark:bg-slate-900/40 border border-white/20 dark:border-white/10 backdrop-blur-xl p-1 rounded-2xl h-auto gap-1">
              <TabsTrigger
                value="overview"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Overview
              </TabsTrigger>

              <TabsTrigger
                value="releases"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <Package className="w-3.5 h-3.5" />
                Release Center ({releases.length})
              </TabsTrigger>

              <TabsTrigger
                value="flags"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <Flag className="w-3.5 h-3.5" />
                Feature Control Hub ({flags.length})
              </TabsTrigger>

              <TabsTrigger
                value="content"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <FileText className="w-3.5 h-3.5" />
                Content & CMS
              </TabsTrigger>

              <TabsTrigger
                value="users"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <Users className="w-3.5 h-3.5" />
                User & Beta Directory ({users.length})
              </TabsTrigger>

              <TabsTrigger
                value="maintenance"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <Wrench className="w-3.5 h-3.5" />
                Maintenance Mode
              </TabsTrigger>

              <TabsTrigger
                value="sql"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <Database className="w-3.5 h-3.5" />
                SQL Engine Hub
              </TabsTrigger>

              <TabsTrigger
                value="announcements"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <Radio className="w-3.5 h-3.5" />
                Broadcasts ({announcements.length})
              </TabsTrigger>

              <TabsTrigger
                value="diagnostics"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <Activity className="w-3.5 h-3.5" />
                Diagnostics
              </TabsTrigger>

              <TabsTrigger
                value="security"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20 data-[state=active]:bg-rose-600 data-[state=active]:text-white transition-all shadow-xs"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Security & Audit
              </TabsTrigger>

              <TabsTrigger
                value="vitals"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 data-[state=active]:bg-cyan-600 data-[state=active]:text-white transition-all shadow-xs"
              >
                <Gauge className="w-3.5 h-3.5" />
                Telemetry & Vitals
              </TabsTrigger>

              <TabsTrigger
                value="gamification"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 data-[state=active]:bg-amber-600 data-[state=active]:text-white transition-all shadow-xs"
              >
                <Trophy className="w-3.5 h-3.5" />
                Gamification & XP
              </TabsTrigger>

              <TabsTrigger
                value="monetization"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 data-[state=active]:bg-emerald-600 data-[state=active]:text-white transition-all shadow-xs"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Monetization & Plans
              </TabsTrigger>

              <TabsTrigger
                value="ai"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 text-primary border border-primary/20 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                Intelligence AI
              </TabsTrigger>

              <TabsTrigger
                value="copilot"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold gap-2 bg-gradient-to-r from-violet-600/15 via-pink-500/15 to-violet-600/15 text-violet-700 dark:text-violet-300 border border-violet-500/30 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-pink-600 data-[state=active]:text-white transition-all shadow-xs"
              >
                <Bot className="w-3.5 h-3.5 text-violet-500 data-[state=active]:text-white animate-pulse" />
                FitFusion AI Copilot
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Sub Tab Views */}
          <TabsContent value="overview" className="mt-0 outline-none">
            <AdminOverview
              releases={releases}
              flags={flags}
              announcements={announcements}
              users={users}
              onNavigateTab={setActiveTab}
              realtimeConnected={realtimeConnected}
            />
          </TabsContent>

          <TabsContent value="copilot" className="mt-0 outline-none">
            <FitFusionCopilotAdmin />
          </TabsContent>

          <TabsContent value="ai" className="mt-0 outline-none">
            <AiIntelligenceManager />
          </TabsContent>

          <TabsContent value="releases" className="mt-0 outline-none">
            <ReleaseManager releases={releases} onRefresh={refetch} />
          </TabsContent>

          <TabsContent value="flags" className="mt-0 outline-none">
            <FeatureFlagManager flags={flags} onRefresh={refetch} />
          </TabsContent>

          <TabsContent value="content" className="mt-0 outline-none">
            <ContentCmsManager siteContent={siteContent} onRefresh={refreshRemoteConfig} />
          </TabsContent>

          <TabsContent value="users" className="mt-0 outline-none">
            <UserManager users={users} onRefresh={fetchUsers} />
          </TabsContent>

          <TabsContent value="maintenance" className="mt-0 outline-none">
            <MaintenanceModeManager currentSettings={maintenanceSettings} onRefresh={refreshRemoteConfig} />
          </TabsContent>

          <TabsContent value="sql" className="mt-0 outline-none">
            <SqlMigrationHub />
          </TabsContent>

          <TabsContent value="announcements" className="mt-0 outline-none">
            <AnnouncementManager announcements={announcements} onRefresh={refetch} />
          </TabsContent>

          <TabsContent value="security" className="mt-0 outline-none">
            <SecurityManager />
          </TabsContent>

          <TabsContent value="vitals" className="mt-0 outline-none">
            <VitalsManager />
          </TabsContent>

          <TabsContent value="gamification" className="mt-0 outline-none">
            <GamificationManager />
          </TabsContent>

          <TabsContent value="monetization" className="mt-0 outline-none">
            <MonetizationManager />
          </TabsContent>

          <TabsContent value="diagnostics" className="mt-0 outline-none">
            <SystemDiagnostics
              realtimeConnected={realtimeConnected}
              releasesCount={releases.length}
              flagsCount={flags.length}
              announcementsCount={announcements.length}
              usersCount={users.length}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
