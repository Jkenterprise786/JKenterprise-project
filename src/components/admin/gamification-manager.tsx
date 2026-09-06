import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Flame,
  Zap,
  Sparkles,
  Award,
  Plus,
  Trash2,
  Users,
  ShieldAlert,
  Save,
  CheckCircle2,
  Sliders,
  Dumbbell,
  Brain,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  GamificationSettings,
  CustomBadge,
  getStoredGamification,
  saveStoredGamification,
  getStoredBadges,
  saveStoredBadges,
} from "@/utils/admin-gamification-storage";
import { logAdminAction } from "@/utils/admin-audit-storage";

export const GamificationManager: React.FC = () => {
  const [settings, setSettings] = useState<GamificationSettings>(getStoredGamification);
  const [badges, setBadges] = useState<CustomBadge[]>(getStoredBadges);
  const [showAddBadge, setShowAddBadge] = useState(false);

  // New badge form state
  const [newBadgeName, setNewBadgeName] = useState("");
  const [newBadgeDesc, setNewBadgeDesc] = useState("");
  const [newBadgeCategory, setNewBadgeCategory] = useState<CustomBadge["category"]>("strength");
  const [newBadgeXp, setNewBadgeXp] = useState(1000);

  const handleSaveSettings = (partial: Partial<GamificationSettings>) => {
    const updated = { ...settings, ...partial };
    setSettings(updated);
    saveStoredGamification(updated);
    toast.success("Gamification rules updated successfully");
  };

  const handleToggleDoubleXp = () => {
    const nextState = !settings.doubleXpActive;
    handleSaveSettings({
      doubleXpActive: nextState,
      doubleXpExpiresAt: nextState
        ? new Date(Date.now() + 48 * 3600000).toISOString()
        : null,
    });
    if (nextState) {
      toast.success("⚡ 2X DOUBLE XP EVENT BROADCASTED TO ALL ATHLETES!");
    } else {
      toast.info("Double XP event ended.");
    }
  };

  const handleCreateBadge = () => {
    if (!newBadgeName.trim() || !newBadgeDesc.trim()) {
      toast.error("Please fill in badge name and description");
      return;
    }

    const created: CustomBadge = {
      id: `badge_${Date.now()}`,
      name: newBadgeName.trim(),
      description: newBadgeDesc.trim(),
      category: newBadgeCategory,
      iconName: newBadgeCategory === "strength" ? "Dumbbell" : newBadgeCategory === "endurance" ? "Zap" : "Trophy",
      color:
        newBadgeCategory === "strength"
          ? "from-amber-500 to-orange-600"
          : newBadgeCategory === "endurance"
          ? "from-emerald-500 to-teal-600"
          : "from-violet-500 to-indigo-600",
      xpBounty: Number(newBadgeXp) || 1000,
      unlockedCount: 0,
      isSecret: false,
      createdAt: new Date().toISOString(),
    };

    const updated = [created, ...badges];
    setBadges(updated);
    saveStoredBadges(updated);
    logAdminAction("CUSTOM_BADGE_CREATED", `Badge: ${created.name} (${created.xpBounty} XP)`, "system", "info");
    toast.success(`Created custom achievement badge: ${created.name}`);

    // Reset
    setNewBadgeName("");
    setNewBadgeDesc("");
    setShowAddBadge(false);
  };

  const handleDeleteBadge = (badgeId: string, badgeName: string) => {
    const updated = badges.filter((b) => b.id !== badgeId);
    setBadges(updated);
    saveStoredBadges(updated);
    logAdminAction("BADGE_DELETED", `Removed badge: ${badgeName}`, "system", "warning");
    toast.success(`Badge "${badgeName}" removed`);
  };

  const handleGrantBadgeToBeta = (badgeName: string) => {
    logAdminAction("BADGE_MASS_GRANTED", `Granted "${badgeName}" to all enrolled Beta testers.`, "user", "info");
    toast.success(`Granted "${badgeName}" to all enrolled Beta testers!`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-red-500 text-white flex items-center justify-center shadow-md shadow-amber-500/25">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Gamification, XP Economy & Badge Engine
              {settings.doubleXpActive && (
                <Badge className="bg-gradient-to-r from-amber-500 to-red-500 text-white border-none animate-pulse">
                  2X XP SURGE ACTIVE
                </Badge>
              )}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Control global workout multipliers, streak forgiveness, badges, and anti-cheat thresholds.
            </p>
          </div>
        </div>

        <Button
          onClick={handleToggleDoubleXp}
          className={`rounded-2xl text-xs font-bold transition-all shadow-md ${
            settings.doubleXpActive
              ? "bg-rose-600 hover:bg-rose-700 text-white"
              : "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-amber-500/30"
          }`}
        >
          <Zap className="w-3.5 h-3.5 mr-1.5" />
          {settings.doubleXpActive ? "Stop 2X Event" : "Activate 2X XP Weekend"}
        </Button>
      </div>

      {/* Global XP & Streak Policy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              Global XP Multiplier ({settings.globalXpMultiplier}x)
            </span>
            <Badge variant="outline" className="text-xs font-mono">
              Base Curve: {settings.globalXpMultiplier}x
            </Badge>
          </div>

          <Slider
            min={1.0}
            max={4.0}
            step={0.1}
            value={[settings.globalXpMultiplier]}
            onValueChange={([val]) => handleSaveSettings({ globalXpMultiplier: val })}
            className="py-2"
          />

          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Standard (1.0x)</span>
            <span>Boosted (2.5x)</span>
            <span>Hyper (4.0x)</span>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-rose-500" />
              Streak Freeze Grace Days ({settings.streakGraceDays} Days)
            </span>
            <Badge variant="outline" className="text-xs font-mono">
              Forgiveness Period
            </Badge>
          </div>

          <Slider
            min={1}
            max={7}
            step={1}
            value={[settings.streakGraceDays]}
            onValueChange={([val]) => handleSaveSettings({ streakGraceDays: val })}
            className="py-2"
          />

          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Strict (1 Day)</span>
            <span>Balanced (3 Days)</span>
            <span>Relaxed (7 Days)</span>
          </div>
        </div>
      </div>

      {/* Custom Badges & Achievements Hub */}
      <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-lg space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/50 dark:border-slate-800/50">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Unlockable Community Badges & Trophies ({badges.length})
            </h4>
          </div>

          <Button
            size="sm"
            onClick={() => setShowAddBadge(!showAddBadge)}
            className="rounded-xl text-xs bg-primary text-primary-foreground font-semibold"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Create Badge
          </Button>
        </div>

        {/* Add Badge Form */}
        <AnimatePresence>
          {showAddBadge && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="p-4 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-primary/30 space-y-3"
            >
              <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                Draft New Community Achievement
              </h5>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  value={newBadgeName}
                  onChange={(e) => setNewBadgeName(e.target.value)}
                  placeholder="Badge Title (e.g. Centurion Club)"
                  className="rounded-xl text-xs"
                />

                <select
                  value={newBadgeCategory}
                  onChange={(e) => setNewBadgeCategory(e.target.value as any)}
                  className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                >
                  <option value="strength">Strength Division</option>
                  <option value="endurance">Endurance Division</option>
                  <option value="consistency">Consistency & Streaks</option>
                  <option value="beta">Beta Vanguard</option>
                  <option value="special">Special Event</option>
                </select>

                <Input
                  type="number"
                  value={newBadgeXp}
                  onChange={(e) => setNewBadgeXp(Number(e.target.value))}
                  placeholder="XP Bounty (e.g. 1500)"
                  className="rounded-xl text-xs"
                />
              </div>

              <Input
                value={newBadgeDesc}
                onChange={(e) => setNewBadgeDesc(e.target.value)}
                placeholder="Unlock criteria description (e.g. Complete 5 consecutive leg days)"
                className="rounded-xl text-xs"
              />

              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddBadge(false)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleCreateBadge}
                  className="rounded-xl text-xs bg-primary text-primary-foreground font-bold"
                >
                  Publish Badge
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Badges List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className="p-4 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/30 dark:border-white/10 flex items-start justify-between gap-3 group hover:border-amber-500/40 transition-all"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl bg-gradient-to-tr ${badge.color} text-white flex items-center justify-center shadow-md flex-shrink-0`}
                >
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                      {badge.name}
                    </h5>
                    <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] border-none font-mono">
                      +{badge.xpBounty} XP
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {badge.description}
                  </p>
                  <span className="text-[10px] text-slate-400">
                    Category: <strong className="capitalize">{badge.category}</strong> · {badge.unlockedCount} athletes awarded
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleGrantBadgeToBeta(badge.name)}
                  className="h-8 px-2 rounded-lg text-[11px] text-primary hover:bg-primary/10"
                  title="Grant to Beta Testers"
                >
                  Grant Beta
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteBadge(badge.id, badge.name)}
                  className="h-8 w-8 p-0 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                  title="Delete Badge"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
