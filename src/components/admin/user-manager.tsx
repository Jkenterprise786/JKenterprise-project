import React, { useState, useMemo, useEffect } from "react";
import {
  Users,
  Search,
  Shield,
  Sparkles,
  UserCheck,
  UserX,
  ArrowUpDown,
  Mail,
  Calendar,
  MoreVertical,
  Activity,
  Crown,
  Ban,
  CheckCircle2,
  Edit3,
  X,
  Save,
  UserPlus,
  Download,
  Zap,
  CheckSquare,
  Square,
  Award,
  RefreshCw,
  Eye,
  Copy,
  RotateCcw,
  PlusCircle,
  ExternalLink,
  Layers,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AdminUser, UserRole } from "@/types/admin";
import { supabase } from "@/integrations/supabase/client";
import {
  persistAdminUserUpdate,
  persistNewAdminUser,
  resetAdminDirectoryToDefault,
  seedSampleBetaAthletes,
} from "@/utils/admin-user-storage";
import { toast } from "sonner";

interface UserManagerProps {
  users: AdminUser[];
  onRefresh: () => Promise<void>;
}

export function UserManager({ users, onRefresh }: UserManagerProps) {
  // Local state initialized from props for instantaneous zero-latency updates
  const [localUsers, setLocalUsers] = useState<AdminUser[]>(users);
  useEffect(() => {
    setLocalUsers(users);
  }, [users]);

  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<"all" | "super" | "staff" | "elite" | "beta" | "suspended">("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [betaFilter, setBetaFilter] = useState<"all" | "beta" | "standard">("all");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [sortField, setSortField] = useState<"name" | "created_at" | "role" | "tier">("created_at");
  const [sortAsc, setSortAsc] = useState(false);

  // Inspector Modal State
  const [inspectingUser, setInspectingUser] = useState<AdminUser | null>(null);

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("user");
  const [editTier, setEditTier] = useState("free");
  const [editFitnessLevel, setEditFitnessLevel] = useState("intermediate");
  const [editBeta, setEditBeta] = useState(false);
  const [editSuspended, setEditSuspended] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // Invite / Add User State
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("user");
  const [inviteTier, setInviteTier] = useState("elite");
  const [inviteFitnessLevel, setInviteFitnessLevel] = useState("intermediate");
  const [inviteBeta, setInviteBeta] = useState(true);
  const [inviting, setInviting] = useState(false);

  // Filter and sort users
  const filteredUsers = useMemo(() => {
    return localUsers
      .filter((u) => {
        const query = search.toLowerCase().trim();
        const matchesSearch =
          !query ||
          (u.name && u.name.toLowerCase().includes(query)) ||
          (u.email && u.email.toLowerCase().includes(query)) ||
          (u.username && u.username.toLowerCase().includes(query)) ||
          String(u.user_id).toLowerCase().includes(query) ||
          (u.subscription_tier && u.subscription_tier.toLowerCase().includes(query));

        // Quick Preset Tabs
        let matchesTab = true;
        if (quickTab === "super") {
          matchesTab = u.role === "super_admin";
        } else if (quickTab === "staff") {
          matchesTab = ["super_admin", "admin", "coach", "trainer"].includes(u.role);
        } else if (quickTab === "elite") {
          matchesTab = ["elite", "vip", "lifetime"].includes(u.subscription_tier?.toLowerCase() || "");
        } else if (quickTab === "beta") {
          matchesTab = Boolean(u.beta_tester);
        } else if (quickTab === "suspended") {
          matchesTab = Boolean(u.is_suspended);
        }

        const matchesRole = roleFilter === "all" || u.role === roleFilter;
        const matchesTier = tierFilter === "all" || u.subscription_tier?.toLowerCase() === tierFilter.toLowerCase();
        const matchesBeta =
          betaFilter === "all" ||
          (betaFilter === "beta" ? Boolean(u.beta_tester) : !u.beta_tester);

        return matchesSearch && matchesTab && matchesRole && matchesTier && matchesBeta;
      })
      .sort((a, b) => {
        let comp = 0;
        if (sortField === "name") {
          comp = (a.name || "").localeCompare(b.name || "");
        } else if (sortField === "created_at") {
          comp = new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
        } else if (sortField === "role") {
          comp = (a.role || "").localeCompare(b.role || "");
        } else if (sortField === "tier") {
          comp = (a.subscription_tier || "").localeCompare(b.subscription_tier || "");
        }
        return sortAsc ? comp : -comp;
      });
  }, [localUsers, search, quickTab, roleFilter, tierFilter, betaFilter, sortField, sortAsc]);

  // Quick action: Update single role
  const handleUpdateRole = async (user: AdminUser, newRole: UserRole) => {
    const updated: AdminUser = { ...user, role: newRole, updated_at: new Date().toISOString() };
    setLocalUsers((prev) => prev.map((x) => (x.user_id === user.user_id ? updated : x)));
    persistAdminUserUpdate(updated);

    try {
      await (supabase as any)
        .from("profiles")
        .update({ role: newRole, updated_at: new Date().toISOString() })
        .eq("user_id", user.user_id);
    } catch (e) {
      console.warn("Supabase update error:", e);
    }

    toast.success(`Security role updated for ${user.name || user.email || "User"}`, {
      description: `Role set to ${newRole.toUpperCase()}.`,
    });
    await onRefresh();
  };

  // Quick action: Update subscription tier
  const handleUpdateTier = async (user: AdminUser, tier: string) => {
    const updated: AdminUser = { ...user, subscription_tier: tier, updated_at: new Date().toISOString() };
    setLocalUsers((prev) => prev.map((x) => (x.user_id === user.user_id ? updated : x)));
    persistAdminUserUpdate(updated);

    try {
      await (supabase as any)
        .from("profiles")
        .update({ subscription_tier: tier, updated_at: new Date().toISOString() })
        .eq("user_id", user.user_id);
    } catch (e) {
      console.warn("Supabase tier update notice:", e);
    }

    toast.success(`Subscription Tier updated for ${user.name || "User"}`, {
      description: `Tier set to ${tier.toUpperCase()}.`,
    });
    await onRefresh();
  };

  // Quick action: Toggle beta channel
  const handleToggleBeta = async (user: AdminUser) => {
    const nextBeta = !user.beta_tester;
    const updated: AdminUser = { ...user, beta_tester: nextBeta, updated_at: new Date().toISOString() };
    setLocalUsers((prev) => prev.map((x) => (x.user_id === user.user_id ? updated : x)));
    persistAdminUserUpdate(updated);

    toast.success(
      nextBeta
        ? `Enrolled ${user.name || "User"} into Beta Channel`
        : `Removed ${user.name || "User"} from Beta Channel`
    );
    await onRefresh();
  };

  // Quick action: Toggle suspension
  const handleToggleSuspension = async (user: AdminUser) => {
    const nextSuspended = !user.is_suspended;
    const updated: AdminUser = { ...user, is_suspended: nextSuspended, updated_at: new Date().toISOString() };
    setLocalUsers((prev) => prev.map((x) => (x.user_id === user.user_id ? updated : x)));
    persistAdminUserUpdate(updated);

    toast.warning(
      nextSuspended
        ? `Suspended access for ${user.name || user.email || "User"}`
        : `Restored access for ${user.name || user.email || "User"}`
    );
    await onRefresh();
  };

  // Open edit modal
  const handleOpenEdit = (user: AdminUser) => {
    setEditingUser(user);
    setEditName(user.name || "");
    setEditUsername(user.username || "");
    setEditEmail(user.email || "");
    setEditRole(user.role || "user");
    setEditTier(user.subscription_tier || "free");
    setEditFitnessLevel(user.fitness_level || "intermediate");
    setEditBeta(!!user.beta_tester);
    setEditSuspended(!!user.is_suspended);
  };

  // Save full profile edits
  const handleSaveEdit = async () => {
    if (!editingUser) return;
    setSavingEdit(true);
    try {
      const updated: AdminUser = {
        ...editingUser,
        name: editName.trim(),
        username: editUsername.trim() || undefined,
        email: editEmail.trim() || editingUser.email,
        role: editRole,
        subscription_tier: editTier,
        fitness_level: editFitnessLevel,
        beta_tester: editBeta,
        is_suspended: editSuspended,
        updated_at: new Date().toISOString(),
      };

      // 1. Instantly update local list state for zero-lag UI
      setLocalUsers((prev) => {
        const idx = prev.findIndex(
          (u) =>
            u.user_id === updated.user_id ||
            (updated.email && u.email?.toLowerCase() === updated.email.toLowerCase())
        );
        if (idx >= 0) {
          const cp = [...prev];
          cp[idx] = updated;
          return cp;
        }
        return [updated, ...prev];
      });

      // 2. Persist to local durable directory
      persistAdminUserUpdate(updated);

      // 3. Persist to Supabase if available
      try {
        await (supabase as any)
          .from("profiles")
          .update({
            name: updated.name,
            username: updated.username,
            fitness_level: updated.fitness_level,
            updated_at: updated.updated_at,
          })
          .eq("user_id", editingUser.user_id);
      } catch (sbErr) {
        console.warn("Supabase update notice:", sbErr);
      }

      toast.success("User Profile & Role Saved Successfully!", {
        description: `${updated.name || "User"} is now ${updated.role.toUpperCase()} with ${updated.subscription_tier?.toUpperCase()} tier.`,
      });

      setEditingUser(null);
      await onRefresh();
    } catch (err: any) {
      toast.error("Failed to update user", { description: err?.message });
    } finally {
      setSavingEdit(false);
    }
  };

  // Create new user / provision invite
  const handleCreateInvite = async () => {
    if (!inviteEmail.trim()) {
      toast.error("Email is required");
      return;
    }
    setInviting(true);
    try {
      const newUserId = "usr_" + Math.random().toString(36).substring(2, 10);
      const newProfile: AdminUser = {
        id: newUserId,
        user_id: newUserId,
        email: inviteEmail.trim(),
        name: inviteName.trim() || inviteEmail.split("@")[0],
        username: inviteUsername.trim() || inviteEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "_"),
        role: inviteRole,
        subscription_tier: inviteTier,
        fitness_level: inviteFitnessLevel,
        beta_tester: inviteBeta,
        is_suspended: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setLocalUsers((prev) => [newProfile, ...prev]);

      // Persist to local storage
      persistNewAdminUser(newProfile);

      // Persist to Supabase if online
      try {
        await (supabase as any).from("profiles").upsert({
          user_id: newProfile.user_id,
          name: newProfile.name,
          username: newProfile.username,
          fitness_level: newProfile.fitness_level,
          created_at: newProfile.created_at,
        });
      } catch (sbErr) {
        console.warn("Supabase upsert notice:", sbErr);
      }

      toast.success(`Provisioned user ${newProfile.name}`, {
        description: `Role: ${inviteRole.toUpperCase()} · Tier: ${inviteTier.toUpperCase()}`,
      });

      setShowInviteDialog(false);
      setInviteEmail("");
      setInviteName("");
      setInviteUsername("");
      await onRefresh();
    } catch (err: any) {
      toast.error("Failed to invite user");
    } finally {
      setInviting(false);
    }
  };

  // Quick shortcut: Grant Full Super Admin + Elite
  const handleGrantFullSuperAdmin = async (u: AdminUser) => {
    const updated: AdminUser = {
      ...u,
      role: "super_admin",
      subscription_tier: "elite",
      beta_tester: true,
      updated_at: new Date().toISOString(),
    };
    setLocalUsers((prev) => prev.map((x) => (x.user_id === u.user_id ? updated : x)));
    persistAdminUserUpdate(updated);
    toast.success(`Granted FULL SUPER ADMIN & ELITE to ${u.name || "User"}!`, {
      description: "Permissions activated across all platform controls.",
    });
    await onRefresh();
  };

  // Bulk actions
  const handleToggleSelectAll = () => {
    if (selectedUserIds.length === filteredUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(filteredUsers.map((u) => u.user_id));
    }
  };

  const handleToggleSelectUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkUpgradeTier = (tier: string) => {
    if (selectedUserIds.length === 0) return;
    setLocalUsers((prev) =>
      prev.map((u) =>
        selectedUserIds.includes(u.user_id)
          ? { ...u, subscription_tier: tier, updated_at: new Date().toISOString() }
          : u
      )
    );
    selectedUserIds.forEach((id) => {
      const u = localUsers.find((x) => x.user_id === id);
      if (u) {
        persistAdminUserUpdate({ ...u, subscription_tier: tier, updated_at: new Date().toISOString() });
      }
    });
    toast.success(`Upgraded ${selectedUserIds.length} users to ${tier.toUpperCase()} tier!`);
    setSelectedUserIds([]);
    onRefresh();
  };

  const handleBulkEnrollBeta = () => {
    if (selectedUserIds.length === 0) return;
    setLocalUsers((prev) =>
      prev.map((u) =>
        selectedUserIds.includes(u.user_id)
          ? { ...u, beta_tester: true, updated_at: new Date().toISOString() }
          : u
      )
    );
    selectedUserIds.forEach((id) => {
      const u = localUsers.find((x) => x.user_id === id);
      if (u) {
        persistAdminUserUpdate({ ...u, beta_tester: true, updated_at: new Date().toISOString() });
      }
    });
    toast.success(`Enrolled ${selectedUserIds.length} users in Beta Channel!`);
    setSelectedUserIds([]);
    onRefresh();
  };

  const handleBulkMakeSuperAdmin = () => {
    if (selectedUserIds.length === 0) return;
    setLocalUsers((prev) =>
      prev.map((u) =>
        selectedUserIds.includes(u.user_id)
          ? { ...u, role: "super_admin", subscription_tier: "elite", beta_tester: true, updated_at: new Date().toISOString() }
          : u
      )
    );
    selectedUserIds.forEach((id) => {
      const u = localUsers.find((x) => x.user_id === id);
      if (u) {
        persistAdminUserUpdate({
          ...u,
          role: "super_admin",
          subscription_tier: "elite",
          beta_tester: true,
          updated_at: new Date().toISOString(),
        });
      }
    });
    toast.success(`Granted SUPER ADMIN & ELITE to ${selectedUserIds.length} selected users!`);
    setSelectedUserIds([]);
    onRefresh();
  };

  const handleSeedDemoAthletes = async () => {
    const next = seedSampleBetaAthletes();
    setLocalUsers(next);
    toast.success("Added 3 Verified Athletes & Beta Testers to Directory!");
    await onRefresh();
  };

  const handleResetDirectory = async () => {
    const defaults = resetAdminDirectoryToDefault();
    setLocalUsers(defaults);
    toast.info("Admin Directory Reset to Standard Profiles");
    await onRefresh();
  };

  const handleExportDirectory = (format: "csv" | "json") => {
    const targetUsers = selectedUserIds.length > 0
      ? localUsers.filter((u) => selectedUserIds.includes(u.user_id))
      : filteredUsers;

    if (format === "json") {
      const blob = new Blob([JSON.stringify(targetUsers, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fitfusion_users_export_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const headers = ["User ID", "Name", "Email", "Username", "Role", "Tier", "Beta", "Suspended", "Created At"];
      const rows = targetUsers.map((u) => [
        u.user_id,
        `"${(u.name || "").replace(/"/g, '""')}"`,
        u.email || "",
        u.username || "",
        u.role,
        u.subscription_tier || "free",
        u.beta_tester ? "Yes" : "No",
        u.is_suspended ? "Yes" : "No",
        u.created_at,
      ]);
      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fitfusion_users_export_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
    toast.success(`Exported ${targetUsers.length} users successfully!`);
  };

  // Live Metrics
  const superAdminCount = localUsers.filter((u) => u.role === "super_admin").length;
  const adminCount = localUsers.filter((u) => u.role === "admin" || u.role === "super_admin").length;
  const betaCount = localUsers.filter((u) => u.beta_tester).length;
  const eliteCount = localUsers.filter(
    (u) => ["elite", "vip", "lifetime"].includes(u.subscription_tier?.toLowerCase() || "")
  ).length;
  const suspendedCount = localUsers.filter((u) => u.is_suspended).length;

  return (
    <div className="space-y-6">
      {/* Top Header & Metrics */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-violet-500/20">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                User & Beta Directory
              </h3>
              <p className="text-xs text-muted-foreground">
                Manage roles, subscription tiers (Free, Pro, Elite, VIP), beta access, and athlete permissions.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={handleSeedDemoAthletes}
            className="text-xs font-semibold rounded-xl border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            title="Seed 3 sample beta athletes to test directory"
          >
            <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
            +3 Sample Athletes
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleResetDirectory}
            className="text-xs font-semibold rounded-xl text-muted-foreground hover:text-foreground"
            title="Reset directory back to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset Defaults
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => onRefresh()}
            className="text-xs font-semibold rounded-xl"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => handleExportDirectory("csv")}
            className="text-xs font-semibold rounded-xl"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export CSV
          </Button>

          <Button
            size="sm"
            onClick={() => setShowInviteDialog(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-xl shadow-xs"
          >
            <UserPlus className="w-3.5 h-3.5 mr-1.5" />
            Add Athlete / Admin
          </Button>
        </div>
      </div>

      {/* Metric Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xs">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Total Users</p>
              <p className="text-xl font-bold text-foreground mt-0.5">{users.length}</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Users className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xs">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Super Admins</p>
              <p className="text-xl font-bold text-amber-500 mt-0.5">{superAdminCount}</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
              <Crown className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xs">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Elite & VIP Tier</p>
              <p className="text-xl font-bold text-violet-500 mt-0.5">{eliteCount}</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-500">
              <Award className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xs">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Beta Channel</p>
              <p className="text-xl font-bold text-emerald-500 mt-0.5">{betaCount}</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <Sparkles className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Pills Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: "all", label: "All Athletes", count: localUsers.length, icon: Users },
          { id: "super", label: "Super Admins", count: superAdminCount, icon: Crown, color: "text-amber-500" },
          { id: "staff", label: "Staff & Coaches", count: adminCount, icon: Shield, color: "text-purple-500" },
          { id: "elite", label: "Elite & VIP", count: eliteCount, icon: Award, color: "text-violet-500" },
          { id: "beta", label: "Beta Channel", count: betaCount, icon: Sparkles, color: "text-emerald-500" },
          { id: "suspended", label: "Suspended", count: suspendedCount, icon: Ban, color: "text-rose-500" },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = quickTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setQuickTab(tab.id as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                  : "bg-white/40 dark:bg-slate-900/40 text-muted-foreground hover:text-foreground hover:bg-muted/60 border border-white/10"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${tab.color || ""}`} />
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isActive ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by athlete name, email, username, ID, or tier…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md rounded-xl text-xs"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Filter Bar */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Role Filter */}
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[130px] text-xs h-9 rounded-xl bg-background/50">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="super_admin">Super Admins</SelectItem>
                <SelectItem value="admin">Admins</SelectItem>
                <SelectItem value="coach">Coaches</SelectItem>
                <SelectItem value="trainer">Trainers</SelectItem>
                <SelectItem value="user">Users</SelectItem>
              </SelectContent>
            </Select>

            {/* Tier Filter */}
            <Select value={tierFilter} onValueChange={setTierFilter}>
              <SelectTrigger className="w-[130px] text-xs h-9 rounded-xl bg-background/50">
                <SelectValue placeholder="Tier" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tiers</SelectItem>
                <SelectItem value="elite">Elite Club</SelectItem>
                <SelectItem value="pro">Pro Athlete</SelectItem>
                <SelectItem value="vip">VIP Member</SelectItem>
                <SelectItem value="lifetime">Lifetime</SelectItem>
                <SelectItem value="free">Free Tier</SelectItem>
              </SelectContent>
            </Select>

            {/* Beta Filter */}
            <Select value={betaFilter} onValueChange={(v: any) => setBetaFilter(v)}>
              <SelectTrigger className="w-[120px] text-xs h-9 rounded-xl bg-background/50">
                <SelectValue placeholder="Beta Channel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Beta</SelectItem>
                <SelectItem value="beta">Beta Only</SelectItem>
                <SelectItem value="standard">Standard Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Bulk Action Toolbar when items are selected */}
        {selectedUserIds.length > 0 && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-violet-600/10 border border-violet-500/30 text-xs">
            <div className="flex items-center gap-2 font-medium text-violet-700 dark:text-violet-300">
              <CheckSquare className="w-4 h-4" />
              <span>{selectedUserIds.length} athletes selected</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                variant="outline"
                onClick={handleBulkMakeSuperAdmin}
                className="h-7 text-xs border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
              >
                <Crown className="w-3 h-3 mr-1 text-amber-500" />
                Make Super Admin
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleBulkUpgradeTier("elite")}
                className="h-7 text-xs border-violet-500/30"
              >
                <Award className="w-3 h-3 mr-1 text-violet-500" />
                Upgrade to Elite
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleBulkEnrollBeta}
                className="h-7 text-xs border-violet-500/30"
              >
                <Sparkles className="w-3 h-3 mr-1 text-emerald-500" />
                Enroll in Beta
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleExportDirectory("json")}
                className="h-7 text-xs border-violet-500/30"
              >
                <Download className="w-3 h-3 mr-1" />
                Export Selected
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedUserIds([])}
                className="h-7 text-xs text-muted-foreground hover:text-foreground"
              >
                Deselect All
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Users Table */}
      <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-sm overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="w-[40px] px-3">
                  <button
                    onClick={handleToggleSelectAll}
                    className="p-1 rounded text-muted-foreground hover:text-foreground"
                    title="Select All"
                  >
                    {selectedUserIds.length > 0 && selectedUserIds.length === filteredUsers.length ? (
                      <CheckSquare className="w-4 h-4 text-primary" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </TableHead>
                <TableHead
                  className="w-[280px] cursor-pointer hover:text-foreground select-none"
                  onClick={() => {
                    setSortField("name");
                    setSortAsc(!sortAsc);
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    User & Athlete
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer hover:text-foreground select-none"
                  onClick={() => {
                    setSortField("role");
                    setSortAsc(!sortAsc);
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    Security Role
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer hover:text-foreground select-none"
                  onClick={() => {
                    setSortField("tier");
                    setSortAsc(!sortAsc);
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    Subscription Tier
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                </TableHead>
                <TableHead>Beta Cohort</TableHead>
                <TableHead>Account Status</TableHead>
                <TableHead
                  className="cursor-pointer hover:text-foreground select-none"
                  onClick={() => {
                    setSortField("created_at");
                    setSortAsc(!sortAsc);
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    Created
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                </TableHead>
                <TableHead className="text-right pr-4">Quick Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                    <p className="text-sm font-medium">No athletes found matching criteria.</p>
                    <p className="text-xs text-muted-foreground/80 mt-1">Try clearing filters or search query.</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((u) => {
                  const isSuper = u.role === "super_admin";
                  const isAdmin = u.role === "admin" || isSuper;
                  const isCoach = u.role === "coach" || u.role === "trainer";
                  const isBeta = u.beta_tester;
                  const isSuspended = Boolean(u.is_suspended);
                  const isSelected = selectedUserIds.includes(u.user_id);
                  const isFounder = u.email === "crepychat@gmail.com";
                  const tier = u.subscription_tier?.toLowerCase() || "free";

                  return (
                    <TableRow
                      key={u.user_id}
                      className={`hover:bg-muted/40 transition-colors ${
                        isSelected ? "bg-primary/5" : ""
                      }`}
                    >
                      {/* Checkbox */}
                      <TableCell className="px-3">
                        <button
                          onClick={() => handleToggleSelectUser(u.user_id)}
                          className="p-1 rounded text-muted-foreground hover:text-foreground"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-primary" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </TableCell>

                      {/* User Info */}
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {u.avatar_url ? (
                            <img
                              src={u.avatar_url}
                              alt={u.name || "User"}
                              className="w-8 h-8 rounded-full object-cover border border-white/20"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary/20 to-accent/20 border border-primary/30 flex items-center justify-center font-bold text-xs text-primary">
                              {(u.name || u.username || u.email || "U")
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-medium text-foreground text-sm truncate flex items-center gap-1.5">
                              {u.name || u.username || "FitFusion Athlete"}
                              {isFounder && (
                                <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-300 text-[10px] px-1 py-0 border-none">
                                  Owner
                                </Badge>
                              )}
                              {isSuper ? (
                                <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-500/20" />
                              ) : isAdmin ? (
                                <Shield className="w-3.5 h-3.5 text-purple-500 fill-purple-500/20" />
                              ) : isCoach ? (
                                <Zap className="w-3.5 h-3.5 text-sky-500 fill-sky-500/20" />
                              ) : null}
                            </div>
                            <div className="text-xs text-muted-foreground truncate font-mono">
                              {u.email || String(u.user_id).slice(0, 16) + "…"}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      {/* Role Dropdown / Badge */}
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Select
                            value={u.role}
                            onValueChange={(newVal: UserRole) => handleUpdateRole(u, newVal)}
                          >
                            <SelectTrigger className="h-7 text-xs px-2 rounded-lg bg-background/50 border-white/20 w-[120px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="super_admin">Super Admin</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="coach">Coach</SelectItem>
                              <SelectItem value="trainer">Trainer</SelectItem>
                              <SelectItem value="user">User</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>

                      {/* Subscription Tier Dropdown / Badge */}
                      <TableCell>
                        <Select
                          value={tier}
                          onValueChange={(newTier: string) => handleUpdateTier(u, newTier)}
                        >
                          <SelectTrigger className="h-7 text-xs px-2 rounded-lg bg-background/50 border-white/20 w-[115px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="elite">Elite Club</SelectItem>
                            <SelectItem value="pro">Pro Athlete</SelectItem>
                            <SelectItem value="vip">VIP Member</SelectItem>
                            <SelectItem value="lifetime">Lifetime</SelectItem>
                            <SelectItem value="free">Free Tier</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>

                      {/* Beta Status Toggle */}
                      <TableCell>
                        <button
                          onClick={() => handleToggleBeta(u)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                            isBeta
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
                              : "bg-muted/50 text-muted-foreground border border-border/50 hover:bg-muted"
                          }`}
                          title="Click to toggle Beta Channel enrollment"
                        >
                          <Sparkles className={`w-3 h-3 ${isBeta ? "text-emerald-500 animate-pulse" : ""}`} />
                          {isBeta ? "Enrolled" : "Standard"}
                        </button>
                      </TableCell>

                      {/* Account Standing */}
                      <TableCell>
                        <button
                          onClick={() => handleToggleSuspension(u)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                            isSuspended
                              ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                          }`}
                          title="Click to toggle account suspension"
                        >
                          {isSuspended ? (
                            <>
                              <Ban className="w-3 h-3 text-rose-500" />
                              Suspended
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              Active
                            </>
                          )}
                        </button>
                      </TableCell>

                      {/* Registered Date */}
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(u.created_at || Date.now()).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </TableCell>

                      {/* Actions Menu */}
                      <TableCell className="text-right pr-4">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setInspectingUser(u)}
                            className="h-8 w-8 p-0 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
                            title="Inspect Athlete Dossier"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-500" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(u)}
                            className="h-8 w-8 p-0 rounded-lg hover:bg-muted"
                            title="Edit User Profile"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 rounded-lg hover:bg-muted"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52 rounded-xl text-xs">
                              <DropdownMenuLabel>Athlete Operations</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => setInspectingUser(u)}>
                                <Eye className="w-3.5 h-3.5 mr-2 text-sky-500" />
                                Inspect Athlete Dossier
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleOpenEdit(u)}>
                                <Edit3 className="w-3.5 h-3.5 mr-2" />
                                Edit Full Profile & Roles
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleGrantFullSuperAdmin(u)}>
                                <Crown className="w-3.5 h-3.5 mr-2 text-amber-500" />
                                Grant Super Admin + Elite
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleUpdateTier(u, "elite")}>
                                <Award className="w-3.5 h-3.5 mr-2 text-violet-500" />
                                Upgrade to Elite Tier
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleToggleBeta(u)}>
                                <Sparkles className="w-3.5 h-3.5 mr-2 text-emerald-500" />
                                Toggle Beta Channel
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => {
                                  navigator.clipboard.writeText(u.email || u.user_id);
                                  toast.success("Copied to clipboard!");
                                }}
                              >
                                <Mail className="w-3.5 h-3.5 mr-2" />
                                Copy Email / ID
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleToggleSuspension(u)}
                                className={isSuspended ? "text-emerald-600" : "text-rose-600"}
                              >
                                <Ban className="w-3.5 h-3.5 mr-2" />
                                {isSuspended ? "Restore Account" : "Suspend Account"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Edit User Full Modal Dialog */}
      <Dialog open={Boolean(editingUser)} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-primary" />
              Edit Athlete & Security Roles
            </DialogTitle>
            <DialogDescription>
              Modify security role, subscription tier, and beta privileges for this athlete.
            </DialogDescription>
          </DialogHeader>

          {editingUser && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Full Name</Label>
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Marcus Vance"
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Username</Label>
                  <Input
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    placeholder="handle (e.g. coach_smith)"
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Email Address</Label>
                <Input
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="athlete@domain.com"
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Security Role</Label>
                  <Select value={editRole} onValueChange={(val: any) => setEditRole(val)}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="super_admin">Super Admin (Root)</SelectItem>
                      <SelectItem value="admin">Admin (Operational)</SelectItem>
                      <SelectItem value="coach">Coach / Master Trainer</SelectItem>
                      <SelectItem value="trainer">Trainer</SelectItem>
                      <SelectItem value="user">User (Standard)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Subscription Tier</Label>
                  <Select value={editTier} onValueChange={setEditTier}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="elite">Elite Club (All Access)</SelectItem>
                      <SelectItem value="pro">Pro Athlete</SelectItem>
                      <SelectItem value="vip">VIP Member</SelectItem>
                      <SelectItem value="lifetime">Lifetime Access</SelectItem>
                      <SelectItem value="free">Free Tier</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Fitness Level</Label>
                <Select value={editFitnessLevel} onValueChange={setEditFitnessLevel}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                    <SelectItem value="expert">Elite Athlete</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                      Beta Channel Enrolled
                    </div>
                    <div className="text-[11px] text-muted-foreground">Access pre-release AI and experimental features</div>
                  </div>
                  <Switch checked={editBeta} onCheckedChange={setEditBeta} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-rose-500 flex items-center gap-1.5">
                      <Ban className="w-3.5 h-3.5" />
                      Account Suspended
                    </div>
                    <div className="text-[11px] text-muted-foreground">Block app authentication and sync</div>
                  </div>
                  <Switch checked={editSuspended} onCheckedChange={setEditSuspended} />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSaveEdit} disabled={savingEdit} className="gap-1.5 font-semibold">
              <Save className="w-3.5 h-3.5" />
              {savingEdit ? "Saving..." : "Save User Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invite / Add User Modal Dialog */}
      <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-primary" />
              Add & Provision Athlete
            </DialogTitle>
            <DialogDescription>
              Directly provision access, set starting subscription tier, and assign administrative roles.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Email Address *</Label>
              <Input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="athlete@domain.com"
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Full Name</Label>
                <Input
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Marcus Vance"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Username</Label>
                <Input
                  value={inviteUsername}
                  onChange={(e) => setInviteUsername(e.target.value)}
                  placeholder="marcus_fit"
                  className="text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Assign Role</Label>
                <Select value={inviteRole} onValueChange={(v: any) => setInviteRole(v)}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="coach">Coach</SelectItem>
                    <SelectItem value="trainer">Trainer</SelectItem>
                    <SelectItem value="user">User</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Initial Tier</Label>
                <Select value={inviteTier} onValueChange={setInviteTier}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="elite">Elite Club</SelectItem>
                    <SelectItem value="pro">Pro Athlete</SelectItem>
                    <SelectItem value="vip">VIP Member</SelectItem>
                    <SelectItem value="lifetime">Lifetime</SelectItem>
                    <SelectItem value="free">Free</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Fitness Level</Label>
              <Select value={inviteFitnessLevel} onValueChange={setInviteFitnessLevel}>
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                  <SelectItem value="expert">Elite Athlete</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold">Enroll in Beta Channel</span>
              <Switch checked={inviteBeta} onCheckedChange={setInviteBeta} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShowInviteDialog(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleCreateInvite} disabled={inviting} className="gap-1.5 font-semibold">
              <UserPlus className="w-3.5 h-3.5" />
              {inviting ? "Provisioning..." : "Provision Athlete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Inspect Athlete Dossier Modal */}
      <Dialog open={Boolean(inspectingUser)} onOpenChange={(open) => !open && setInspectingUser(null)}>
        <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden border border-white/20 dark:border-white/10 shadow-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl">
          {inspectingUser && (
            <div>
              {/* Header Gradient */}
              <div className="p-6 bg-gradient-to-r from-violet-600/20 via-indigo-600/15 to-sky-600/20 border-b border-border/40 relative">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3.5">
                    {inspectingUser.avatar_url ? (
                      <img
                        src={inspectingUser.avatar_url}
                        alt={inspectingUser.name || "Avatar"}
                        className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow-md"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white font-bold text-lg shadow-md">
                        {(inspectingUser.name || inspectingUser.email || "A").slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-lg font-bold text-foreground">
                          {inspectingUser.name || "FitFusion Athlete"}
                        </h4>
                        {inspectingUser.role === "super_admin" && (
                          <Crown className="w-4 h-4 text-amber-500 fill-amber-500/20" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">
                        {inspectingUser.email || "No email on record"}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        @{inspectingUser.username || "athlete"}
                      </p>
                    </div>
                  </div>

                  <Badge
                    className={`text-xs px-2.5 py-0.5 uppercase tracking-wider font-bold ${
                      inspectingUser.role === "super_admin"
                        ? "bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                        : inspectingUser.role === "admin"
                        ? "bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/30"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {inspectingUser.role.replace("_", " ")}
                  </Badge>
                </div>
              </div>

              {/* Dossier Body */}
              <div className="p-6 space-y-4">
                {/* Status Grid */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-muted/40 border border-border/40 text-center">
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold">Tier</span>
                    <p className="text-xs font-bold text-foreground mt-0.5 uppercase">
                      {inspectingUser.subscription_tier || "Free"}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-muted/40 border border-border/40 text-center">
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold">Beta Access</span>
                    <p className={`text-xs font-bold mt-0.5 ${inspectingUser.beta_tester ? "text-emerald-500" : "text-muted-foreground"}`}>
                      {inspectingUser.beta_tester ? "Enrolled" : "Standard"}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-muted/40 border border-border/40 text-center">
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold">Status</span>
                    <p className={`text-xs font-bold mt-0.5 ${inspectingUser.is_suspended ? "text-rose-500" : "text-emerald-500"}`}>
                      {inspectingUser.is_suspended ? "Suspended" : "Active"}
                    </p>
                  </div>
                </div>

                {/* Metadata Details */}
                <div className="space-y-2 p-3.5 rounded-xl bg-muted/30 border border-border/40 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">User ID:</span>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-foreground">
                      <span>{inspectingUser.user_id}</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(inspectingUser.user_id);
                          toast.success("User ID copied!");
                        }}
                        className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Fitness Level:</span>
                    <span className="font-medium text-foreground capitalize">
                      {inspectingUser.fitness_level || "Intermediate"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Registered:</span>
                    <span className="font-medium text-foreground">
                      {new Date(inspectingUser.created_at || Date.now()).toLocaleDateString(undefined, {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                {/* Super Admin Direct Operations */}
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Super Admin Actions
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        handleGrantFullSuperAdmin(inspectingUser);
                        setInspectingUser(null);
                      }}
                      className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold h-9"
                    >
                      <Crown className="w-3.5 h-3.5 mr-1.5" />
                      Grant Super Admin
                    </Button>

                    <Button
                      size="sm"
                      onClick={() => {
                        handleUpdateTier(inspectingUser, "elite");
                        setInspectingUser(null);
                      }}
                      className="bg-violet-500/15 hover:bg-violet-500/25 text-violet-600 dark:text-violet-400 border border-violet-500/30 text-xs font-semibold h-9"
                    >
                      <Award className="w-3.5 h-3.5 mr-1.5" />
                      Upgrade to Elite
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        handleToggleBeta(inspectingUser);
                        setInspectingUser(null);
                      }}
                      className="text-xs font-semibold h-9"
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
                      Toggle Beta Channel
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const target = inspectingUser;
                        setInspectingUser(null);
                        handleOpenEdit(target);
                      }}
                      className="text-xs font-semibold h-9"
                    >
                      <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                      Edit Full Profile
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
