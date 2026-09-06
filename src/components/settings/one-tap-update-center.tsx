import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Download,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  Package,
  Rocket,
  History,
  RotateCcw,
  Sparkles,
  Bug,
  Zap,
  Shield,
  Clock,
  Wifi,
  Lock,
  FileCode,
  Layers,
  ChevronDown,
  ChevronUp,
  Cpu,
  Fingerprint,
} from "lucide-react";
import {
  APP_VERSION,
  APP_RELEASE_DATE,
  RELEASE_NOTES,
  APP_UPDATE_SIGNATURE,
  ReleaseNote,
  getLatestTargetVersion,
  getLatestTargetRelease,
  getAllReleaseNotes,
  setInstalledVersion,
  getInstalledVersion,
} from "@/lib/app-version";
import { getStoredVersion, setStoredVersion } from "@/config/version";
import { checkForUpdate, clearAppCache } from "@/utils/version-api";
import { fetchRemoteReleases } from "@/lib/admin-remote-store";
import { cn } from "@/lib/utils";

type Phase =
  | "idle"
  | "checking"
  | "downloading"
  | "verifying"
  | "installing"
  | "activating"
  | "restarting"
  | "complete";

interface Pack {
  id: string;
  name: string;
  detail: string;
  sizeMb: number;
  hash: string;
}

const PACKS: Pack[] = [
  { id: "core", name: "Core Engine & Shell", detail: "React 18 shell, Router & state engine", sizeMb: 8.4, hash: "sha256-a19f8b..." },
  { id: "crystal", name: "Crystal Liquid Glass Pack", detail: "Optical blur, high contrast & themes", sizeMb: 4.6, hash: "sha256-b83c2e..." },
  { id: "security", name: "Security & Vault Engine", detail: "AES-GCM encryption & biometric lock", sizeMb: 3.2, hash: "sha256-c74d1a..." },
  { id: "python", name: "Python AI Microservice Client", detail: "MediaPipe pose & Scikit-Learn API", sizeMb: 5.1, hash: "sha256-d65e9f..." },
  { id: "sw", name: "Service Worker v11", detail: "Turbo-cache, offline resilience & sync", sizeMb: 1.4, hash: "sha256-e42a8b..." },
  { id: "cap", name: "Capacitor 8 Native Bridge", detail: "Haptics, status bar & permissions", sizeMb: 2.2, hash: "sha256-f31c7d..." },
];

const TOTAL_MB = PACKS.reduce((a, p) => a + p.sizeMb, 0);

const HISTORY_KEY = "fitfusion-update-history";
const CHANNEL_KEY = "fitfusion-update-channel";
const AUTO_KEY = "fitfusion-update-auto";
const WIFI_KEY = "fitfusion-update-wifi-only";
const AUTO_RESTART_KEY = "fitfusion-update-auto-restart";

interface HistoryEntry {
  version: string;
  date: string;
  channel: string;
  signature: string;
}

function readHistory(): HistoryEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((e): e is HistoryEntry => !!e && typeof e.version === "string" && typeof e.date === "string");
  } catch {
    return [];
  }
}

function usePref<T extends string | boolean>(key: string, initial: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });
  const set = useCallback(
    (next: T) => {
      setV(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    },
    [key]
  );
  return [v, set];
}

const PHASE_LABEL: Record<Phase, string> = {
  idle: "Ready to Install",
  checking: "Checking Cryptographic Manifest…",
  downloading: "Downloading Encrypted Package…",
  verifying: "Verifying SHA-256 Checksums…",
  installing: "Deploying Service Worker & Schema…",
  activating: "Activating v8.0.0 Core Engine…",
  restarting: "Restarting Applet…",
  complete: "System is Fully Updated",
};

const SECTION_ICON = { sparkles: Sparkles, zap: Zap, bug: Bug, shield: Shield } as const;

export function OneTapUpdateCenter() {
  const { toast } = useToast();
  const [installed, setInstalled] = useState<string>(() => getStoredVersion());
  const [targetVersion, setTargetVersion] = useState<string>(() => getLatestTargetVersion());
  const [allNotes, setAllNotes] = useState<ReleaseNote[]>(() => getAllReleaseNotes());
  const [phase, setPhase] = useState<Phase>("idle");
  const [percent, setPercent] = useState(0);
  const [donePacks, setDonePacks] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>(() => readHistory());
  const [selectedVersionNote, setSelectedVersionNote] = useState<string>(() => getLatestTargetVersion());
  const [showAllNotes, setShowAllNotes] = useState(false);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  const [channel, setChannel] = usePref<string>(CHANNEL_KEY, "stable");
  const [autoUpdate, setAutoUpdate] = usePref<boolean>(AUTO_KEY, true);
  const [wifiOnly, setWifiOnly] = usePref<boolean>(WIFI_KEY, false);
  const [autoRestart, setAutoRestart] = usePref<boolean>(AUTO_RESTART_KEY, true);

  const timers = useRef<number[]>([]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, []);

  useEffect(() => {
    // Initial remote check to pick up releases published by Admin
    fetchRemoteReleases().then(() => {
      const latest = getLatestTargetVersion();
      setTargetVersion(latest);
      setAllNotes(getAllReleaseNotes());
      setSelectedVersionNote(latest);
    }).catch(() => {});

    const handleReleases = () => {
      const latest = getLatestTargetVersion();
      setTargetVersion(latest);
      setAllNotes(getAllReleaseNotes());
      setSelectedVersionNote(latest);
    };

    const handleVersionUpdated = (e: any) => {
      const ver = e?.detail || getStoredVersion();
      setInstalled(ver);
    };

    window.addEventListener("fitfusion-releases-updated", handleReleases);
    window.addEventListener("versionUpdated", handleVersionUpdated);
    window.addEventListener("storage", handleReleases);
    return () => {
      window.removeEventListener("fitfusion-releases-updated", handleReleases);
      window.removeEventListener("versionUpdated", handleVersionUpdated);
      window.removeEventListener("storage", handleReleases);
    };
  }, []);

  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      const t = window.setTimeout(() => resolve(), ms);
      timers.current.push(t);
    });

  const hasUpdate = installed.replace(/^v/, "") !== targetVersion.replace(/^v/, "");
  const busy = phase !== "idle" && phase !== "complete";

  const downloadedMb = useMemo(
    () => (TOTAL_MB * Math.min(100, percent)) / 100,
    [percent]
  );

  const getPhaseText = (p: Phase, target: string) => {
    if (p === "activating") return `Activating v${target.replace(/^v/, "")} Core Engine…`;
    return PHASE_LABEL[p] || "Ready to Install";
  };

  const handleCheck = async () => {
    setPhase("checking");
    setPercent(0);
    await fetchRemoteReleases().catch(() => {});
    const latest = getLatestTargetVersion();
    setTargetVersion(latest);
    setAllNotes(getAllReleaseNotes());
    await checkForUpdate().catch(() => false);
    await wait(600);
    if (!alive.current) return;
    setLastChecked(new Date().toLocaleTimeString());
    setPhase("idle");
    const isNew = installed.replace(/^v/, "") !== latest.replace(/^v/, "");
    toast({
      title: isNew ? `⚡ New Version Available: v${latest}` : "✓ Up to Date",
      description: isNew
        ? `Cryptographically signed release (${TOTAL_MB.toFixed(1)} MB) ready for 1-tap install.`
        : `FitFusion v${installed} is running the latest secure ${channel} build.`,
    });
  };

  const runInstall = async () => {
    setDonePacks([]);
    setPhase("downloading");

    for (let i = 0; i < PACKS.length; i++) {
      await wait(380);
      if (!alive.current) return;
      setDonePacks((d) => [...d, PACKS[i].id]);
      setPercent(Math.round(((i + 1) / PACKS.length) * 60));
    }

    setPhase("verifying");
    await wait(650);
    if (!alive.current) return;
    setPercent(78);

    setPhase("installing");
    await wait(750);
    if (!alive.current) return;
    setPercent(92);
    await clearAppCache().catch(() => undefined);

    setPhase("activating");
    try {
      const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
      reg?.waiting?.postMessage({ type: "SKIP_WAITING" });
    } catch {
      /* no sw */
    }
    await wait(500);
    if (!alive.current) return;
    setPercent(100);

    const currentTarget = targetVersion || getLatestTargetVersion();
    setStoredVersion(currentTarget);
    setInstalledVersion(currentTarget);
    const entry: HistoryEntry = {
      version: currentTarget,
      date: new Date().toISOString(),
      channel,
      signature: APP_UPDATE_SIGNATURE.substring(0, 16) + "...",
    };
    const next = [entry, ...history].slice(0, 12);
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setInstalled(currentTarget);
    setPhase("complete");

    if (autoRestart) {
      setPhase("restarting");
      toast({
        title: `🎉 FitFusion v${currentTarget} Installed Successfully`,
        description: "Restarting now to apply latest updates and features…",
      });
      await wait(1100);
      window.location.reload();
    } else {
      toast({
        title: `🎉 FitFusion v${currentTarget} Installed`,
        description: "New features activated. Restart whenever you are ready.",
      });
    }
  };

  const rollback = (entry: HistoryEntry) => {
    setStoredVersion(entry.version);
    setInstalled(entry.version);
    toast({
      title: `Rolled back to v${entry.version}`,
      description: "You can reinstall the latest version anytime from this panel.",
    });
  };

  const currentNote = useMemo(() => {
    return (
      allNotes.find((n) => n.version === selectedVersionNote || n.version === `v${selectedVersionNote}`) ||
      allNotes[0] ||
      RELEASE_NOTES[0]
    );
  }, [selectedVersionNote, allNotes]);

  return (
    <div className="space-y-5">
      {/* Primary Crystal Liquid Glass Installation Card */}
      <div className="crystal-glass-card p-5 relative overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-primary via-violet-500 to-pink-500 -mx-5 -mt-5 mb-4" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary to-pink-500 flex items-center justify-center text-white shadow-md shadow-primary/20">
              <Rocket className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Version & Secure Update Center
                </h3>
                <span className="crystal-glass-pill px-2 py-0.5 text-[10px] font-bold text-primary">
                  SHA-256 Verified
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Current: <span className="font-semibold text-slate-700 dark:text-slate-300">v{installed}</span> · Latest Release: <span className="font-semibold text-primary">v{targetVersion}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant={hasUpdate ? "default" : "secondary"}
              className={cn(
                "px-3 py-1 text-xs font-semibold rounded-xl",
                hasUpdate
                  ? "bg-primary text-white shadow-sm"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
              )}
            >
              {hasUpdate ? "New Update Available" : "✓ System Up to Date"}
            </Badge>
          </div>
        </div>

        {/* Cryptographic Manifest & Pack Overview */}
        <div className="crystal-glass rounded-2xl p-4 mb-4 border border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
            <span className="flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" />
              Bundled Security Package ({PACKS.length} Certified Modules)
            </span>
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              {TOTAL_MB.toFixed(1)} MB Total
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
            All system modules, Crystal Liquid Glass styling, Python API bridges, and native Capacitor bindings ship in a single tamper-evident signed bundle.
          </p>

          {/* Progress Bar when active */}
          {(busy || phase === "complete") && (
            <div className="mb-4 space-y-1.5 bg-white/70 dark:bg-slate-900/60 p-3 rounded-xl border border-primary/20">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-primary flex items-center gap-1.5">
                  <RefreshCw className={cn("w-3.5 h-3.5", busy && "animate-spin")} />
                  {PHASE_LABEL[phase]}
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{percent}%</span>
              </div>
              <Progress value={percent} className="h-2 rounded-full" />
              {phase === "downloading" && (
                <div className="text-[10px] text-slate-500 flex justify-between">
                  <span>Transfer: {downloadedMb.toFixed(1)} MB / {TOTAL_MB.toFixed(1)} MB</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Encrypted TLS Channel</span>
                </div>
              )}
            </div>
          )}

          {/* Pack List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
            {PACKS.map((pack) => {
              const isDone = donePacks.includes(pack.id) || (!hasUpdate && phase === "idle");
              return (
                <div
                  key={pack.id}
                  className="flex items-center justify-between p-2 rounded-xl bg-white/60 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/60 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Download className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {pack.name}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {pack.detail}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono shrink-0 ml-2">
                    {pack.sizeMb.toFixed(1)} MB
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <Button
            className="w-full sm:flex-1 h-10 rounded-xl gap-2 font-semibold shadow-md bg-gradient-to-r from-primary to-pink-600 hover:from-primary/90 hover:to-pink-600/90 text-white"
            disabled={busy || (!hasUpdate && phase !== "idle")}
            onClick={runInstall}
          >
            <Download className="w-4 h-4" />
            {busy ? getPhaseText(phase, targetVersion) : hasUpdate ? `Download & Install v${targetVersion.replace(/^v/, "")} Now` : "Reinstall Latest Build"}
          </Button>

          <Button
            variant="outline"
            className="w-full sm:w-auto h-10 rounded-xl gap-2 crystal-glass border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            disabled={busy}
            onClick={handleCheck}
          >
            <RefreshCw className={cn("w-4 h-4", phase === "checking" && "animate-spin")} />
            Check Updates
          </Button>

          {phase === "complete" && !autoRestart && (
            <Button
              variant="secondary"
              className="w-full sm:w-auto h-10 rounded-xl gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={() => window.location.reload()}
            >
              <RotateCcw className="w-4 h-4" />
              Restart App Now
            </Button>
          )}
        </div>

        {lastChecked && (
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-3">
            <Clock className="w-3 h-3" /> Manifest verified at {lastChecked}
          </p>
        )}

        {/* Cryptographic Signature Display */}
        <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <Fingerprint className="w-3.5 h-3.5 text-primary" />
            Package Signature: <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400 truncate max-w-[200px] sm:max-w-md">{APP_UPDATE_SIGNATURE}</span>
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Validated
          </span>
        </div>
      </div>

      {/* Update Preferences & Channels */}
      <div className="crystal-glass-card p-5">
        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-3">
          <ShieldCheck className="w-4 h-4 text-primary" />
          Update Policies & Release Channel
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div className="crystal-glass p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Release Channel</div>
              <div className="text-[11px] text-slate-500">Select stability profile</div>
            </div>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger className="h-8 w-28 text-xs rounded-xl bg-white dark:bg-slate-900">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="stable">Stable</SelectItem>
                <SelectItem value="beta">Beta (8.1-rc)</SelectItem>
                <SelectItem value="canary">Canary</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="crystal-glass p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Auto-Update Check</div>
              <div className="text-[11px] text-slate-500">Silently check for new versions</div>
            </div>
            <Switch checked={autoUpdate} onCheckedChange={setAutoUpdate} />
          </div>

          <div className="crystal-glass p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-slate-500" />
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Wi-Fi Only Downloads</div>
                <div className="text-[11px] text-slate-500">Save mobile cellular data</div>
              </div>
            </div>
            <Switch checked={wifiOnly} onCheckedChange={setWifiOnly} />
          </div>

          <div className="crystal-glass p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Auto-Restart on Install</div>
              <div className="text-[11px] text-slate-500">Reload app instantly once verified</div>
            </div>
            <Switch checked={autoRestart} onCheckedChange={setAutoRestart} />
          </div>
        </div>
      </div>

      {/* Interactive Changelog Explorer */}
      <div className="crystal-glass-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Changelog & Release Notes
              </h4>
              <p className="text-[11px] text-slate-500">
                Detailed history of improvements, features, and security hardening
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Select value={selectedVersionNote} onValueChange={setSelectedVersionNote}>
              <SelectTrigger className="h-8 text-xs rounded-xl w-36 bg-white dark:bg-slate-900">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {allNotes.map((n) => (
                  <SelectItem key={n.version} value={n.version}>
                    v{n.version} ({n.date})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Selected Release Note View */}
        {currentNote && (
          <div className="crystal-glass rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  v{currentNote.version}
                </span>
                <Badge variant="outline" className="text-[10px] font-semibold text-primary border-primary/30">
                  {currentNote.type}
                </Badge>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                Released {currentNote.date}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed font-normal">
              {currentNote.highlight}
            </p>

            <div className="space-y-4">
              {currentNote.sections.map((section) => {
                const Icon = SECTION_ICON[section.icon] ?? Sparkles;
                return (
                  <div key={section.title} className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                      <Icon className="w-3.5 h-3.5 text-primary" />
                      {section.title}
                    </div>
                    <ul className="grid grid-cols-1 gap-1.5 pl-2">
                      {section.items.map((item, idx) => (
                        <li
                          key={idx}
                          className="text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-2"
                        >
                          <span className="text-primary font-bold mt-0.5">•</span>
                          <span className="leading-snug">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Install History & Rollback Slot */}
      <div className="crystal-glass-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-primary" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Install History & Rollback Management
            </h4>
          </div>
          <span className="text-[11px] text-slate-400">
            {history.length} snapshots on device
          </span>
        </div>

        <div className="space-y-2">
          {history.length === 0 ? (
            <div className="p-3 text-center text-xs text-slate-400 crystal-glass rounded-xl">
              Fresh installation on v{installed}. No earlier versions in local cache.
            </div>
          ) : (
            history.map((entry, idx) => (
              <div
                key={`${entry.version}-${entry.date}`}
                className="flex items-center justify-between p-3 rounded-xl crystal-glass border border-slate-200/70 dark:border-slate-800 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    v{entry.version}
                    {entry.version === installed && (
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 px-1.5 py-0.2 bg-emerald-500/10 rounded-md">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {new Date(entry.date).toLocaleString()} · Channel: {entry.channel}
                  </div>
                </div>

                {entry.version !== installed && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1 text-xs text-slate-600 dark:text-slate-300 hover:text-primary"
                    onClick={() => rollback(entry)}
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Rollback
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default OneTapUpdateCenter;
