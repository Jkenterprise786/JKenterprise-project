import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flag,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  Sliders,
  RefreshCw,
  Cpu,
  Eye,
  Camera,
  Layers,
  Search,
  Edit3,
  Save,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { FeatureFlag } from "@/types/admin";
import { toast } from "sonner";
import {
  toggleFeatureFlag,
  addFeatureFlag,
  deleteFeatureFlag,
  getLocalFeatureFlags,
} from "@/lib/admin-remote-store";

interface FeatureFlagManagerProps {
  flags: FeatureFlag[];
  onRefresh: () => Promise<void>;
}

export function FeatureFlagManager({ flags: initialFlags, onRefresh }: FeatureFlagManagerProps) {
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localFlags, setLocalFlags] = useState<FeatureFlag[]>(() => {
    return initialFlags?.length ? initialFlags : getLocalFeatureFlags();
  });

  // Form State
  const [newKey, setNewKey] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newEnabled, setNewEnabled] = useState(true);
  const [newRoles, setNewRoles] = useState<string>("user, admin");

  // Keep localFlags synchronized if parent props update
  React.useEffect(() => {
    if (initialFlags?.length) {
      setLocalFlags(initialFlags);
    }
  }, [initialFlags]);

  const activeFlags = localFlags.length > 0 ? localFlags : getLocalFeatureFlags();

  const filteredFlags = activeFlags.filter(
    (f) =>
      f.key.toLowerCase().includes(search.toLowerCase()) ||
      (f.description && f.description.toLowerCase().includes(search.toLowerCase()))
  );

  const handleToggleFlag = async (key: string, currentEnabled: boolean) => {
    const nextState = !currentEnabled;
    // Optimistic UI update
    setLocalFlags((prev) =>
      prev.map((f) => (f.key === key ? { ...f, is_enabled: nextState } : f))
    );

    try {
      // Infallibly update in unified store, sync aliases & switches, broadcast to all clients
      const result = await toggleFeatureFlag(key, nextState);
      if (result?.flags) {
        setLocalFlags(result.flags);
      }

      toast.success(`Flag '${key}' set to ${nextState ? "ENABLED" : "DISABLED"}`, {
        description: "All client instances will reflect this change immediately.",
      });

      await onRefresh();
    } catch (err: any) {
      toast.error(`Failed to toggle flag ${key}`, { description: err?.message });
      await onRefresh();
    }
  };

  const handleAddFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = newKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
    if (!cleanKey) {
      toast.error("Please enter a valid flag key");
      return;
    }

    setSubmitting(true);
    const rolesArray = newRoles
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);

    const newFlag: FeatureFlag = {
      key: cleanKey,
      is_enabled: newEnabled,
      description: newDesc.trim() || `Dynamic configuration flag for ${cleanKey}`,
      allowed_roles: rolesArray.length ? rolesArray : ["user", "admin"],
      updated_at: new Date().toISOString(),
    };

    try {
      const result = await addFeatureFlag(newFlag);
      if (result?.flags) {
        setLocalFlags(result.flags);
      }

      toast.success(`Feature flag '${cleanKey}' created!`, {
        description: "Available immediately across the app.",
      });
      setNewKey("");
      setNewDesc("");
      setShowAddForm(false);
      await onRefresh();
    } catch (err: any) {
      toast.error("Failed to add feature flag", { description: err?.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFlag = async (key: string) => {
    if (!confirm(`Are you sure you want to delete flag '${key}'?`)) return;

    try {
      const result = await deleteFeatureFlag(key);
      if (result?.flags) {
        setLocalFlags(result.flags);
      }
      toast.success(`Flag '${key}' removed`);
      await onRefresh();
    } catch (err) {
      toast.error("Failed to delete flag");
    }
  };

  // Edit Flag State
  const [editingFlag, setEditingFlag] = useState<FeatureFlag | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editEnabled, setEditEnabled] = useState(true);
  const [editRoles, setEditRoles] = useState("user, admin");
  const [savingEdit, setSavingEdit] = useState(false);

  const handleOpenEdit = (flag: FeatureFlag) => {
    setEditingFlag(flag);
    setEditDesc(flag.description || "");
    setEditEnabled(flag.is_enabled);
    setEditRoles(flag.allowed_roles?.join(", ") || "user, admin");
  };

  const handleSaveEdit = async () => {
    if (!editingFlag) return;
    setSavingEdit(true);
    try {
      const rolesArray = editRoles
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean);

      const updatedFlag: FeatureFlag = {
        ...editingFlag,
        description: editDesc.trim(),
        is_enabled: editEnabled,
        allowed_roles: rolesArray.length ? rolesArray : ["user", "admin"],
        updated_at: new Date().toISOString(),
      };

      const result = await addFeatureFlag(updatedFlag);
      if (result?.flags) {
        setLocalFlags(result.flags);
      }
      toast.success(`Feature flag '${editingFlag.key}' Updated Successfully!`);
      setEditingFlag(null);
      await onRefresh();
    } catch (err: any) {
      toast.error("Failed to update feature flag");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Flag className="w-5 h-5 text-primary" />
            Dynamic Feature Flags & Maintenance
          </h3>
          <p className="text-sm text-muted-foreground">
            Instantly toggle application capabilities, activate maintenance banners, or restrict access without rebuilding.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            onClick={() => setShowAddForm((prev) => !prev)}
            variant={showAddForm ? "outline" : "default"}
            className="gap-2 w-full sm:w-auto shadow-sm"
          >
            {showAddForm ? "Cancel" : <><Plus className="w-4 h-4" /> Add New Flag</>}
          </Button>
        </div>
      </div>

      {/* Emergency Maintenance Mode Banner Card */}
      {(() => {
        const maintFlag = activeFlags.find((f) => f.key === "maintenance_banner" || f.key === "maintenance_mode");
        const isMaint = maintFlag?.is_enabled ?? false;

        return (
          <div
            className={`p-5 rounded-2xl border transition-all backdrop-blur-xl ${
              isMaint
                ? "bg-red-500/15 border-red-500/30 text-red-800 dark:text-red-200"
                : "bg-white/30 dark:bg-slate-900/30 border-white/20 dark:border-white/10"
            }`}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    isMaint ? "bg-red-500/20 text-red-500" : "bg-primary/10 text-primary"
                  }`}
                >
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base">Emergency Maintenance Banner</span>
                    {isMaint ? (
                      <Badge variant="destructive" className="animate-pulse text-[10px]">
                        BROADCASTING ACTIVE
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground text-[10px]">
                        INACTIVE
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Displays high-priority warning banner across all active sessions instantly.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Label htmlFor="maint-banner-toggle" className="text-xs font-semibold">
                  {isMaint ? "Banner Active" : "Banner Off"}
                </Label>
                <Switch
                  id="maint-banner-toggle"
                  checked={isMaint}
                  onCheckedChange={() => handleToggleFlag("maintenance_banner", isMaint)}
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Add New Flag Modal / Inline Card */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Card className="border-primary/30 shadow-lg bg-card/60 backdrop-blur-md overflow-hidden">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-primary" />
                  Define New Remote Feature Flag
                </CardTitle>
                <CardDescription>
                  Feature flags propagate immediately via Supabase Realtime broadcast to all client web sessions.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <form onSubmit={handleAddFlag} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="flag-key">Flag Key (snake_case identifier)</Label>
                      <Input
                        id="flag-key"
                        placeholder="e.g. ai_dietary_analysis"
                        value={newKey}
                        onChange={(e) => setNewKey(e.target.value)}
                        required
                        className="font-mono text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="flag-roles">Allowed Roles (comma-separated)</Label>
                      <Input
                        id="flag-roles"
                        placeholder="e.g. user, admin, beta_tester"
                        value={newRoles}
                        onChange={(e) => setNewRoles(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="flag-desc">Description / Purpose</Label>
                    <Textarea
                      id="flag-desc"
                      placeholder="Explain what this flag controls and fallback behavior when disabled..."
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      rows={2}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-3">
                      <Switch
                        id="flag-enabled"
                        checked={newEnabled}
                        onCheckedChange={setNewEnabled}
                      />
                      <Label htmlFor="flag-enabled" className="text-sm font-medium">
                        Enable immediately upon creation
                      </Label>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setShowAddForm(false)}
                        disabled={submitting}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" disabled={submitting}>
                        {submitting ? "Broadcasting..." : "Create & Broadcast Flag"}
                      </Button>
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter and Search */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search feature flags by key or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>
      </div>

      {/* Flag Listing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredFlags.map((flag) => {
          const isEnabled = flag.is_enabled;

          return (
            <motion.div
              key={flag.key}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Card
                className={`border transition-all h-full flex flex-col justify-between backdrop-blur-md ${
                  isEnabled
                    ? "border-primary/20 bg-card/70 hover:border-primary/40 shadow-xs"
                    : "border-border/40 bg-muted/20 opacity-80"
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <code className="text-sm font-bold font-mono text-primary bg-primary/10 px-2 py-0.5 rounded">
                          {flag.key}
                        </code>
                        <Badge
                          variant={isEnabled ? "default" : "secondary"}
                          className="text-[10px] font-semibold tracking-wider uppercase"
                        >
                          {isEnabled ? "Enabled" : "Disabled"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                        {flag.description || "No description provided."}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <Switch
                        checked={isEnabled}
                        onCheckedChange={() => handleToggleFlag(flag.key, isEnabled)}
                        aria-label={`Toggle flag ${flag.key}`}
                      />
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0 border-t border-border/30 mt-auto pt-3">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-foreground/80">Roles:</span>
                      {flag.allowed_roles?.map((r) => (
                        <span
                          key={r}
                          className="px-1.5 py-0.2 bg-muted rounded border border-border/40 text-[10px]"
                        >
                          {r}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs text-primary hover:bg-primary/10 gap-1"
                        onClick={() => handleOpenEdit(flag)}
                      >
                        <Edit3 className="w-3 h-3" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-destructive transition-colors"
                        onClick={() => handleDeleteFlag(flag.key)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Edit Flag Modal Dialog */}
      <Dialog open={!!editingFlag} onOpenChange={(open) => !open && setEditingFlag(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-primary" />
              Edit Feature Flag
            </DialogTitle>
            <DialogDescription>
              Configure flag parameters, target audience permissions, and live state for{" "}
              <code className="font-mono font-semibold text-primary">{editingFlag?.key}</code>.
            </DialogDescription>
          </DialogHeader>

          {editingFlag && (
            <div className="space-y-4 py-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Flag Description *</Label>
                <Textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={3}
                  className="text-xs resize-none"
                  placeholder="Describe what feature this controls..."
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Allowed User Roles (Comma separated)</Label>
                <Input
                  value={editRoles}
                  onChange={(e) => setEditRoles(e.target.value)}
                  placeholder="user, admin, coach"
                  className="text-xs"
                />
                <p className="text-[11px] text-muted-foreground">e.g. user, coach, admin, superadmin</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border">
                <div>
                  <div className="text-xs font-semibold">Feature Enabled Globally</div>
                  <div className="text-[11px] text-muted-foreground">Turns capability ON or OFF immediately</div>
                </div>
                <Switch checked={editEnabled} onCheckedChange={setEditEnabled} />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEditingFlag(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSaveEdit} disabled={savingEdit} className="gap-1.5 font-semibold">
              <Save className="w-3.5 h-3.5" />
              {savingEdit ? "Saving..." : "Save Flag Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
