import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Shield,
  Bell,
  Palette,
  MessageSquare,
  Smartphone,
  Globe,
  Download,
  Info,
  Database,
  Code,
  Sparkles,
  Lock,
  Zap,
  Activity,
  Search,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  Layers,
  Cpu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { APP_VERSION, getInstalledVersion, getLatestTargetVersion, isUpdateAvailable } from "@/lib/app-version";

interface SettingsNavigationProps {
  activeTab: string;
  onTabChange: (value: string) => void;
  showMobileMenu: boolean;
  onMobileMenuToggle: () => void;
}

export interface SettingsCategory {
  id: string;
  title: string;
  badgeText?: string;
  badgeVariant?: "default" | "success" | "accent" | "purple" | "cyan";
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgGlow: string;
  description: string;
  tag: string;
}

export const SETTINGS_CATEGORIES: SettingsCategory[] = [
  {
    id: "account",
    title: "Account & Profile",
    badgeText: "Profile",
    badgeVariant: "default",
    icon: User,
    color: "text-blue-500 dark:text-blue-400",
    bgGlow: "from-blue-500/10 to-indigo-500/10",
    description: "Personal identity, biometrics, routines & preferences",
    tag: "Profile",
  },
  {
    id: "security",
    title: "Security & Vault",
    badgeText: "Shield Active",
    badgeVariant: "success",
    icon: Shield,
    color: "text-emerald-500 dark:text-emerald-400",
    bgGlow: "from-emerald-500/10 to-teal-500/10",
    description: "Zero-knowledge encryption, biometric lock & session safety",
    tag: "Hardened",
  },
  {
    id: "privacy",
    title: "Privacy Shield",
    badgeText: "Zero-Leak",
    badgeVariant: "accent",
    icon: Lock,
    color: "text-rose-500 dark:text-rose-400",
    bgGlow: "from-rose-500/10 to-pink-500/10",
    description: "EXIF scrubber, retention policies & anonymized analytics",
    tag: "Confidential",
  },
  {
    id: "display",
    title: "Display & Glass",
    badgeText: "Crystal v8.0",
    badgeVariant: "purple",
    icon: Palette,
    color: "text-violet-500 dark:text-violet-400",
    bgGlow: "from-violet-500/10 to-purple-500/10",
    description: "Crystal Liquid Glass, Light mode contrast & typography",
    tag: "Aesthetics",
  },
  {
    id: "notifications",
    title: "Alerts & Digests",
    badgeText: "Smart",
    badgeVariant: "default",
    icon: Bell,
    color: "text-amber-500 dark:text-amber-400",
    bgGlow: "from-amber-500/10 to-yellow-500/10",
    description: "Daily digests, streak keepers, hydration & quiet hours",
    tag: "Reminders",
  },
  {
    id: "units",
    title: "Units & Barbell Math",
    badgeText: "Metric / Imp",
    badgeVariant: "cyan",
    icon: Globe,
    color: "text-cyan-500 dark:text-cyan-400",
    bgGlow: "from-cyan-500/10 to-blue-500/10",
    description: "Plate loader calculator, metrics, weights & regional formats",
    tag: "Conversion",
  },
  {
    id: "fitxfusion-ai",
    title: "FitxFusion AI",
    badgeText: "Gemini 3.5 Intelligence",
    badgeVariant: "purple",
    icon: Sparkles,
    color: "text-purple-500 dark:text-purple-400",
    bgGlow: "from-purple-500/10 to-pink-500/10",
    description: "Multimodal Biomechanics, Neural Workout Synthesis, Precision Macros & AI Voice Coach",
    tag: "Intelligence",
  },
  {
    id: "chat",
    title: "AI Coach Studio",
    badgeText: "Gemini Pro",
    badgeVariant: "purple",
    icon: MessageSquare,
    color: "text-orange-500 dark:text-orange-400",
    bgGlow: "from-orange-500/10 to-amber-500/10",
    description: "Coach persona, conversational memory & prompt instructions",
    tag: "Intelligence",
  },
  {
    id: "updates",
    title: "Updates & Version",
    badgeText: `v${APP_VERSION}`,
    badgeVariant: "success",
    icon: Download,
    color: "text-indigo-500 dark:text-indigo-400",
    bgGlow: "from-indigo-500/10 to-purple-500/10",
    description: "Signed update installer, SHA-256 verification & changelog",
    tag: "Release",
  },
  {
    id: "data",
    title: "Data & Cloud Backup",
    badgeText: "Encrypted",
    badgeVariant: "default",
    icon: Database,
    color: "text-sky-500 dark:text-sky-400",
    bgGlow: "from-sky-500/10 to-blue-500/10",
    description: "Export full dossier, cloud backups & storage footprint",
    tag: "Storage",
  },
  {
    id: "developer",
    title: "Python Engine & Diagnostics",
    badgeText: "FastAPI 8081",
    badgeVariant: "cyan",
    icon: Cpu,
    color: "text-fuchsia-500 dark:text-fuchsia-400",
    bgGlow: "from-fuchsia-500/10 to-purple-500/10",
    description: "MediaPipe pose vision, Scikit-Learn regressor & health status",
    tag: "Engine",
  },
  {
    id: "enhanced",
    title: "Diagnostics & Performance",
    badgeText: "Vitals",
    badgeVariant: "success",
    icon: Activity,
    color: "text-emerald-500 dark:text-emerald-400",
    bgGlow: "from-emerald-500/10 to-teal-500/10",
    description: "Frame rate telemetry, memory heap audit, database reset & backups",
    tag: "Vitals",
  },
  {
    id: "about",
    title: "About & Architecture",
    badgeText: "Capacitor 8",
    badgeVariant: "default",
    icon: Info,
    color: "text-teal-500 dark:text-teal-400",
    bgGlow: "from-teal-500/10 to-emerald-500/10",
    description: "Release manifest, Service Worker v11 & open licenses",
    tag: "Core",
  },
];

export function SettingsNavigation({
  activeTab,
  onTabChange,
  showMobileMenu,
  onMobileMenuToggle,
}: SettingsNavigationProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCluster, setSelectedCluster] = useState<string>("all");
  const [installedVersion, setInstalledVersionState] = useState(() => getInstalledVersion());
  const [targetVersion, setTargetVersionState] = useState(() => getLatestTargetVersion());
  const [hasUpdate, setHasUpdateState] = useState(() => isUpdateAvailable());

  useEffect(() => {
    const handleUpdate = () => {
      setInstalledVersionState(getInstalledVersion());
      setTargetVersionState(getLatestTargetVersion());
      setHasUpdateState(isUpdateAvailable());
    };
    window.addEventListener("versionUpdated", handleUpdate);
    window.addEventListener("fitfusion-version-changed", handleUpdate);
    window.addEventListener("fitfusion-releases-updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("versionUpdated", handleUpdate);
      window.removeEventListener("fitfusion-version-changed", handleUpdate);
      window.removeEventListener("fitfusion-releases-updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const clusters = [
    { id: "all", label: "All Tabs" },
    { id: "core", label: "Core & Visuals" },
    { id: "security", label: "Security & Privacy" },
    { id: "intelligence", label: "Intelligence & AI" },
    { id: "system", label: "System & Architecture" },
  ];

  const categoryClusterMap: Record<string, string> = {
    account: "core",
    display: "core",
    notifications: "core",
    units: "core",
    security: "security",
    privacy: "security",
    "fitxfusion-ai": "intelligence",
    chat: "intelligence",
    developer: "intelligence",
    updates: "system",
    enhanced: "system",
    data: "system",
    about: "system",
  };

  const categoriesWithDynamicVersion = useMemo(() => {
    return SETTINGS_CATEGORIES.map((cat) => {
      if (cat.id === "updates") {
        return {
          ...cat,
          badgeText: hasUpdate ? `v${targetVersion.replace(/^v/, "")} New` : `v${installedVersion.replace(/^v/, "")}`,
          badgeVariant: (hasUpdate ? "accent" : "success") as any,
        };
      }
      return cat;
    });
  }, [hasUpdate, targetVersion, installedVersion]);

  const filteredCategories = useMemo(() => {
    return categoriesWithDynamicVersion.filter((cat) => {
      const matchesSearch =
        !searchQuery.trim() ||
        cat.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cat.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cat.tag.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCluster =
        selectedCluster === "all" ||
        categoryClusterMap[cat.id] === selectedCluster;

      return matchesSearch && matchesCluster;
    });
  }, [categoriesWithDynamicVersion, searchQuery, selectedCluster]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.04,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 15, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.25, ease: "easeOut" },
    },
  };

  return (
    <>
      {/* Mobile Drawer */}
      <AnimatePresence>
        {showMobileMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-md md:hidden"
            onClick={onMobileMenuToggle}
          >
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 450 }}
              className="absolute left-0 top-0 h-full w-[85%] max-w-sm bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border-r border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-y-auto flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drawer Header */}
              <div className="p-5 border-b border-slate-200/70 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/40">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-pink-500/20">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        Settings Menu
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        FitFusion v{installedVersion}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                    onClick={onMobileMenuToggle}
                    aria-label="Close menu"
                  >
                    ✕
                  </Button>
                </div>

                <div className="relative mt-2">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Search settings..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 rounded-xl"
                  />
                </div>
              </div>

              {/* Drawer Category List */}
              <div className="p-3.5 flex-1 space-y-1.5 overflow-y-auto">
                {filteredCategories.map((category) => {
                  const isActive = activeTab === category.id;
                  const Icon = category.icon;

                  return (
                    <button
                      key={category.id}
                      onClick={() => {
                        onTabChange(category.id);
                        onMobileMenuToggle();
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 text-left relative",
                        isActive
                          ? "crystal-glass border-primary/40 bg-primary/10 text-primary shadow-sm ring-1 ring-primary/30"
                          : "hover:bg-slate-100/80 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                      )}
                    >
                      <div
                        className={cn(
                          "w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 shrink-0",
                          isActive
                            ? "bg-primary text-white shadow-md shadow-primary/30"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        )}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              "text-sm font-semibold truncate",
                              isActive
                                ? "text-primary"
                                : "text-slate-900 dark:text-slate-100"
                            )}
                          >
                            {category.title}
                          </span>
                          {category.badgeText && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              {category.badgeText}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {category.description}
                        </p>
                      </div>

                      {isActive && (
                        <div className="w-1.5 h-6 bg-primary rounded-full shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop & Tablet Crystal Liquid Glass Menu */}
      <div className="hidden md:block w-full">
        {/* Search & Status Bar */}
        <div className="flex items-center justify-between gap-4 mb-5 px-1">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl crystal-glass flex items-center justify-center text-primary shadow-sm">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                Settings & System Preferences
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose a module to customize preferences, security, updates, and AI features
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search tabs & tools..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs crystal-glass rounded-xl border-slate-200/80 dark:border-slate-800"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="crystal-glass-pill px-3 py-1 text-xs rounded-xl flex items-center gap-1.5">
              <span className={cn("w-2 h-2 rounded-full", hasUpdate ? "bg-amber-500 animate-ping" : "bg-emerald-500 animate-pulse")} />
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                v{installedVersion}
              </span>
            </div>
          </div>
        </div>

        {/* Animated Cluster Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-4 px-1">
          {clusters.map((cluster) => {
            const isSelected = selectedCluster === cluster.id;
            return (
              <button
                key={cluster.id}
                onClick={() => setSelectedCluster(cluster.id)}
                className={cn(
                  "relative px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all select-none",
                  isSelected
                    ? "text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 crystal-glass"
                )}
              >
                {isSelected && (
                  <motion.div
                    layoutId="activeClusterPill"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary to-pink-500 shadow-md shadow-primary/20"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{cluster.label}</span>
              </button>
            );
          })}
        </div>

        {/* Crystal Liquid Glass Card Grid */}
        <motion.div
          layout
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5"
        >
          {filteredCategories.map((category) => {
            const isActive = activeTab === category.id;
            const Icon = category.icon;

            return (
              <motion.div
                key={category.id}
                layout
                variants={itemVariants}
                whileHover={{ y: -5, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 350, damping: 25 }}
              >
                <div
                  id={`settings-tab-${category.id}`}
                  onClick={() => onTabChange(category.id)}
                  className={cn(
                    "crystal-glass-card crystal-glass-card-interactive p-4 relative flex flex-col justify-between h-full min-h-[128px] select-none transition-all duration-300 rounded-2xl overflow-hidden",
                    isActive
                      ? "ring-2 ring-primary/80 border-primary/50 bg-white/95 dark:bg-slate-900/90 shadow-xl shadow-primary/15"
                      : "hover:border-primary/40 hover:bg-white/90 dark:hover:bg-slate-900/80"
                  )}
                >
                  {/* Subtle active glow flare */}
                  {isActive && (
                    <div className="absolute -top-10 -right-10 w-24 h-24 bg-primary/20 rounded-full blur-xl pointer-events-none" />
                  )}

                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2 relative z-10">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-sm",
                        isActive
                          ? "bg-gradient-to-tr from-primary to-pink-500 text-white shadow-md shadow-primary/30"
                          : "crystal-glass text-slate-700 dark:text-slate-200"
                      )}
                    >
                      <Icon className={cn("w-5 h-5", !isActive && category.color)} />
                    </div>

                    <div className="flex items-center gap-1.5">
                      {category.badgeText && (
                        <span
                          className={cn(
                            "text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-all",
                            isActive
                              ? "bg-primary/10 border-primary/30 text-primary font-bold"
                              : "bg-slate-100/90 dark:bg-slate-800/90 border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                          )}
                        >
                          {category.badgeText}
                        </span>
                      )}

                      {isActive && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="w-2 h-2 rounded-full bg-primary"
                        />
                      )}
                    </div>
                  </div>

                  {/* Card Content & Clear Text */}
                  <div className="mt-3 relative z-10">
                    <h3
                      className={cn(
                        "text-sm font-bold tracking-tight transition-colors",
                        isActive
                          ? "text-primary"
                          : "text-slate-900 dark:text-slate-100"
                      )}
                    >
                      {category.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed font-normal">
                      {category.description}
                    </p>
                  </div>

                  {/* Active Bevel Indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="activeTabUnderline"
                      className="absolute bottom-0 left-4 right-4 h-0.5 bg-gradient-to-r from-primary via-pink-500 to-violet-500 rounded-full"
                      transition={{ duration: 0.3 }}
                    />
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </>
  );
}
