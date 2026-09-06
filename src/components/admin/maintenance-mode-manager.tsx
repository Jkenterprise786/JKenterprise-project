import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Wrench,
  AlertTriangle,
  Save,
  Clock,
  Radio,
  CheckCircle2,
  Eye,
  ShieldAlert,
  Power,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { MaintenanceSettings } from "@/types/admin";
import {
  saveMaintenanceSettings,
  getLocalMaintenanceSettings,
  isLocalMaintenanceModeActive,
  STORAGE_KEYS,
} from "@/lib/admin-remote-store";

interface MaintenanceModeManagerProps {
  currentSettings?: MaintenanceSettings;
  onRefresh: () => Promise<void>;
}

export function MaintenanceModeManager({ currentSettings, onRefresh }: MaintenanceModeManagerProps) {
  const [enabled, setEnabled] = useState(() => {
    if (currentSettings?.is_enabled !== undefined) return currentSettings.is_enabled;
    return isLocalMaintenanceModeActive();
  });

  const [headline, setHeadline] = useState(
    currentSettings?.headline ||
      getLocalMaintenanceSettings().headline ||
      "Scheduled System Maintenance"
  );
  const [message, setMessage] = useState(
    currentSettings?.message ||
      getLocalMaintenanceSettings().message ||
      "We are currently deploying performance enhancements and infrastructure updates. We will be back online shortly."
  );
  const [eta, setEta] = useState(
    currentSettings?.eta ||
      getLocalMaintenanceSettings().eta ||
      "Expected completion: 15 minutes"
  );
  const [saving, setSaving] = useState(false);

  // Admin testing simulation mode
  const [simulateUserView, setSimulateUserView] = useState(() => {
    return sessionStorage.getItem(STORAGE_KEYS.ADMIN_SIMULATE_USER) === "true";
  });

  useEffect(() => {
    if (currentSettings) {
      setEnabled(currentSettings.is_enabled ?? isLocalMaintenanceModeActive());
      if (currentSettings.headline) setHeadline(currentSettings.headline);
      if (currentSettings.message) setMessage(currentSettings.message);
      if (currentSettings.eta) setEta(currentSettings.eta);
    }
  }, [currentSettings]);

  const handleToggleSimulateUser = (active: boolean) => {
    setSimulateUserView(active);
    if (active) {
      sessionStorage.setItem(STORAGE_KEYS.ADMIN_SIMULATE_USER, "true");
      toast.info("Simulate User View Enabled", {
        description: "You are now testing what regular users see when Maintenance Mode is ON.",
      });
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SIMULATE_USER);
      toast.success("Admin Bypass Restored", {
        description: "Returning to full Super Admin permissions view.",
      });
    }
    // Dispatch custom event to notify App.tsx immediately
    window.dispatchEvent(new CustomEvent("fitfusion-admin-sim-toggle"));
  };

  const handleSave = async (overrideEnabled?: boolean) => {
    setSaving(true);
    const targetEnabled = overrideEnabled !== undefined ? overrideEnabled : enabled;

    try {
      const payload: MaintenanceSettings = {
        is_enabled: targetEnabled,
        headline: headline.trim() || "Scheduled System Maintenance",
        message: message.trim() || "We will be back shortly.",
        eta: eta.trim() || "Expected completion: 15 minutes",
        updated_at: new Date().toISOString(),
      };

      // Infallibly save to unified store, broadcast across tabs & clients
      await saveMaintenanceSettings(payload);

      setEnabled(targetEnabled);

      if (targetEnabled) {
        toast.warning("Global Maintenance Mode Activated", {
          description: "All non-admin traffic is now redirected to the maintenance holding screen.",
        });
      } else {
        toast.success("Maintenance Mode Deactivated", {
          description: "Full public access restored to all users.",
        });
      }

      await onRefresh();
    } catch (err: any) {
      toast.error("Failed to update maintenance mode", { description: err?.message || "Storage error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Status */}
      <div
        className={`p-6 rounded-2xl border transition-all backdrop-blur-xl ${
          enabled
            ? "border-amber-500/50 bg-amber-500/10 shadow-amber-500/10 shadow-lg"
            : "border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 shadow-lg"
        }`}
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                enabled
                  ? "bg-amber-500/20 text-amber-500 border-amber-500/40 animate-pulse"
                  : "bg-muted text-muted-foreground border-border"
              }`}
            >
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">Global Maintenance Override</h2>
                {enabled ? (
                  <Badge variant="destructive" className="animate-pulse">
                    ACTIVE — Public Gated
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-emerald-500 border-emerald-500/30">
                    System Normal
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                When activated, non-administrator users will immediately see the Maintenance Screen with your live ETA.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-background/50 p-2.5 rounded-xl border border-border/40">
            <Label htmlFor="maintenance-mode-toggle" className="text-sm font-semibold cursor-pointer">
              {enabled ? "Maintenance Mode Active" : "Maintenance Mode Off"}
            </Label>
            <Switch
              id="maintenance-mode-toggle"
              checked={enabled}
              onCheckedChange={(checked) => handleSave(checked)}
              disabled={saving}
            />
          </div>
        </div>
      </div>

      {/* Admin Testing Notice */}
      <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
          <span>
            <strong>Super Admin Privilege Active:</strong> As an administrator, you have permission to bypass maintenance. Use the toggle to test exactly what regular users see:
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Label htmlFor="sim-user-toggle" className="font-semibold cursor-pointer">
            Simulate Public View
          </Label>
          <Switch
            id="sim-user-toggle"
            checked={simulateUserView}
            onCheckedChange={handleToggleSimulateUser}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Editor Form */}
        <Card className="border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xl">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Maintenance Message & ETA Settings
            </CardTitle>
            <CardDescription>
              Configure the exact copy, explanation, and estimated time of completion for users.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Screen Headline</Label>
              <Input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Scheduled System Maintenance"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Public Explanation Message</Label>
              <Textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Explain the upgrade or issue to reassure users…"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Estimated Time of Arrival (ETA)</Label>
              <Input
                value={eta}
                onChange={(e) => setEta(e.target.value)}
                placeholder="e.g. Expected completion: 15 minutes"
              />
            </div>

            <div className="pt-2 flex gap-3">
              <Button
                onClick={() => handleSave()}
                disabled={saving}
                className="flex-1 gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? "Broadcasting…" : "Save & Update Broadcast"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Live Simulation Preview */}
        <Card className="border border-white/20 dark:border-white/10 bg-gradient-to-br from-amber-500/5 via-primary/5 to-slate-900/40 backdrop-blur-xl shadow-xl flex flex-col">
          <CardHeader className="border-b border-border/40 pb-3">
            <CardTitle className="text-xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Eye className="w-3.5 h-3.5 text-primary" />
              Live User-Facing Simulation
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center items-center text-center p-8 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Wrench className="w-7 h-7" />
            </div>

            <Badge variant="outline" className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30">
              Scheduled Cloud Upgrade
            </Badge>

            <h3 className="text-xl font-bold tracking-tight text-foreground max-w-sm">
              {headline || "Scheduled Maintenance"}
            </h3>

            <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
              {message || "We will be back shortly."}
            </p>

            <div className="p-3 rounded-xl bg-muted/60 border border-border/50 text-xs font-medium text-foreground flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-primary" />
              <span>{eta || "Expected completion: Shortly"}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
