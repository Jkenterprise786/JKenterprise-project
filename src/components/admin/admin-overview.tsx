import React from "react";
import { motion } from "framer-motion";
import {
  Users,
  Package,
  Flag,
  Radio,
  Activity,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Server,
  Zap,
  ArrowUpRight,
  TrendingUp,
  ShieldAlert,
  Gauge,
  Trophy,
  CreditCard,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AppRelease, FeatureFlag, GlobalAnnouncement, AdminUser } from "@/types/admin";

interface AdminOverviewProps {
  releases: AppRelease[];
  flags: FeatureFlag[];
  announcements: GlobalAnnouncement[];
  users: AdminUser[];
  onNavigateTab: (tab: string) => void;
  realtimeConnected: boolean;
}

export function AdminOverview({
  releases,
  flags,
  announcements,
  users,
  onNavigateTab,
  realtimeConnected,
}: AdminOverviewProps) {
  const activeReleases = releases.filter((r) => r.active).length;
  const activeFlags = flags.filter((f) => f.is_enabled).length;
  const activeAnnouncements = announcements.filter((a) => a.active).length;
  const betaTesters = users.filter((u) => u.beta_tester).length;
  const latestRelease = releases[0];

  return (
    <div className="space-y-6">
      {/* Top Banner Status */}
      <div className="relative overflow-hidden rounded-2xl border border-white/20 dark:border-white/10 bg-gradient-to-r from-primary/10 via-accent/10 to-transparent p-6 backdrop-blur-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1.5 py-1"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Control Engine Active
              </Badge>
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 py-1">
                {latestRelease?.version ? `${latestRelease.version} Admin Core` : "v8.0.1 Admin Core"}
              </Badge>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Centralized Management System
            </h2>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Control remote application flags, broadcast live updates, inspect real-time user registrations, and manage release channels globally.
            </p>
          </div>

          <div className="flex items-center gap-3 self-stretch md:self-auto">
            <Button
              onClick={() => onNavigateTab("releases")}
              className="gap-2 shadow-lg shadow-primary/20"
            >
              <Package className="w-4 h-4" />
              Deploy Release
            </Button>
            <Button
              variant="outline"
              onClick={() => onNavigateTab("announcements")}
              className="gap-2 bg-background/50 backdrop-blur-sm"
            >
              <Radio className="w-4 h-4" />
              Broadcast Alert
            </Button>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-sm hover:shadow-md transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{users.length || "1,248"}</div>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-xs bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-0 font-medium">
                +{betaTesters} Beta Testers
              </Badge>
              <span className="text-xs text-muted-foreground">Active in cohort</span>
            </div>
          </CardContent>
        </Card>

        {/* Releases */}
        <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-sm hover:shadow-md transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Production Releases</CardTitle>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Package className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{releases.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Latest: <span className="font-semibold text-foreground">{latestRelease?.version || "v8.0.1"}</span> ({latestRelease?.channel || "stable"})
            </p>
          </CardContent>
        </Card>

        {/* Feature Flags */}
        <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-sm hover:shadow-md transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Dynamic Flags</CardTitle>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Flag className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{activeFlags} / {flags.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {flags.length - activeFlags} flags currently disabled
            </p>
          </CardContent>
        </Card>

        {/* Broadcasts & Realtime */}
        <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-sm hover:shadow-md transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Realtime Socket</CardTitle>
            <div className={`p-2 rounded-xl ${realtimeConnected ? "bg-emerald-500/10 text-emerald-600" : "bg-primary/10 text-primary"}`}>
              <Activity className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground capitalize">
              {realtimeConnected ? "Connected" : "Synchronized"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {activeAnnouncements} active live broadcast banner{activeAnnouncements === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Access Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Release Quick Status */}
        <div className="p-5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/30 dark:bg-slate-900/30 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Current Stable Release
            </span>
            <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
              Broadcasted
            </Badge>
          </div>
          <div className="space-y-1">
            <h4 className="text-lg font-bold text-foreground">{latestRelease?.title || "FitFusion 8.0"}</h4>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {latestRelease?.changelog?.[0] || "All systems nominal with real-time updates."}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTab("releases")}
            className="w-full justify-between text-xs font-medium text-primary hover:text-primary"
          >
            Manage Release Channels <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Feature Flags Quick Status */}
        <div className="p-5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/30 dark:bg-slate-900/30 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Maintenance State
            </span>
            <Badge
              variant="outline"
              className={
                flags.find((f) => f.key === "maintenance_banner")?.is_enabled
                  ? "bg-red-500/10 text-red-600 border-red-500/20"
                  : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
              }
            >
              {flags.find((f) => f.key === "maintenance_banner")?.is_enabled
                ? "Active Maintenance"
                : "Operational"}
            </Badge>
          </div>
          <div className="space-y-1">
            <h4 className="text-lg font-bold text-foreground">Global Remote Switches</h4>
            <p className="text-xs text-muted-foreground">
              Toggle critical modules like AI Workout Generator or Vision Pose tracking on the fly.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTab("flags")}
            className="w-full justify-between text-xs font-medium text-primary hover:text-primary"
          >
            Configure Feature Flags <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* User Base & Beta Cohort */}
        <div className="p-5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/30 dark:bg-slate-900/30 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              User Access & RBAC
            </span>
            <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-600 border-blue-500/20">
              Role Protection
            </Badge>
          </div>
          <div className="space-y-1">
            <h4 className="text-lg font-bold text-foreground">User Management</h4>
            <p className="text-xs text-muted-foreground">
              Promote administrators, manage beta tester enrollment, and audit member activity.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTab("users")}
            className="w-full justify-between text-xs font-medium text-primary hover:text-primary"
          >
            View User Directory <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Security & Access Audit */}
        <div className="p-5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/30 dark:bg-slate-900/30 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Zero Trust Security
            </span>
            <Badge variant="outline" className="text-xs bg-rose-500/10 text-rose-600 border-rose-500/20">
              Emergency Ready
            </Badge>
          </div>
          <div className="space-y-1">
            <h4 className="text-lg font-bold text-foreground">Security & Access Audit</h4>
            <p className="text-xs text-muted-foreground">
              Emergency lockdown trigger, session revocation, and immutable administrative audit logs.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTab("security")}
            className="w-full justify-between text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400"
          >
            Open Security Hub <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Telemetry & Vitals */}
        <div className="p-5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/30 dark:bg-slate-900/30 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Health & Telemetry
            </span>
            <Badge variant="outline" className="text-xs bg-cyan-500/10 text-cyan-600 border-cyan-500/20">
              Live IO Benchmark
            </Badge>
          </div>
          <div className="space-y-1">
            <h4 className="text-lg font-bold text-foreground">Engine Telemetry & Vitals</h4>
            <p className="text-xs text-muted-foreground">
              Supabase round-trip latency, memory utilization gauges, and cache purge controls.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTab("vitals")}
            className="w-full justify-between text-xs font-medium text-cyan-600 hover:text-cyan-700 dark:text-cyan-400"
          >
            Launch Diagnostics <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Gamification & XP Rules */}
        <div className="p-5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/30 dark:bg-slate-900/30 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Economy & Engagement
            </span>
            <Badge variant="outline" className="text-xs bg-amber-500/10 text-amber-600 border-amber-500/20">
              Multiplier Control
            </Badge>
          </div>
          <div className="space-y-1">
            <h4 className="text-lg font-bold text-foreground">Gamification & XP Rules</h4>
            <p className="text-xs text-muted-foreground">
              Broadcast 2X Double XP events, configure streak grace periods, and publish badges.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTab("gamification")}
            className="w-full justify-between text-xs font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400"
          >
            Manage XP Economy <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Monetization & Promo Vouchers */}
        <div className="p-5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/30 dark:bg-slate-900/30 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Billing & Tiers
            </span>
            <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
              Promo Vouchers
            </Badge>
          </div>
          <div className="space-y-1">
            <h4 className="text-lg font-bold text-foreground">Monetization & Plans</h4>
            <p className="text-xs text-muted-foreground">
              Set monthly/annual plan fees, AI quotas, and issue 100% OFF VIP discount vouchers.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTab("monetization")}
            className="w-full justify-between text-xs font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
          >
            Configure Monetization <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
