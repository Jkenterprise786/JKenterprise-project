import { supabase } from "@/integrations/supabase/client";
import {
  AppRelease,
  FeatureFlag,
  FeatureSwitch,
  MaintenanceSettings,
  SiteContentItem,
  GlobalAnnouncement,
} from "@/types/admin";

// Storage Keys
export const STORAGE_KEYS = {
  RELEASES: "fitfusion_remote_releases",
  ADMIN_RELEASES: "fitfusion_admin_releases",
  FEATURE_SWITCHES: "fitfusion_remote_feature_switches",
  FEATURE_FLAGS: "fitfusion_feature_flags",
  SITE_CONTENT: "fitfusion_remote_site_content",
  MAINTENANCE_MODE: "fitfusion_remote_maintenance_mode",
  MAINTENANCE_SETTINGS: "fitfusion_maintenance_settings",
  ANNOUNCEMENTS: "fitfusion_remote_announcements",
  ADMIN_SIMULATE_USER: "fitfusion_simulate_maintenance_screen",
} as const;

// Default site content fallback
export const DEFAULT_SITE_CONTENT: Record<string, any> = {
  hero_section: {
    headline: "Sculpt Your Ultimate Strength & Physique",
    subtitle: "AI-guided hyper-personalized workouts, real-time computer vision pose analysis, and scientific nutrition tracking.",
    badge_text: "FitFusion v8.0 Active",
    cta_primary: "Start Workout",
    cta_secondary: "Explore Plans",
  },
  motivation_quote: {
    quote: "Discipline is choosing between what you want now and what you want most.",
    author: "FitFusion Coaching",
    category: "strength",
  },
  maintenance_settings: {
    is_enabled: false,
    headline: "Scheduled System Maintenance",
    message: "We are currently deploying an update to enhance AI vision models and performance. We will be back shortly.",
    eta: "Expected completion: 15 minutes",
  },
  workout_catalog_notice: {
    title: "Fresh Workouts Available",
    notice: "New high-intensity resistance training routines added this week.",
    badge: "Updated",
    active: true,
  },
  announcement_banner: {
    active: true,
    text: "FitFusion v8.0 Centralized Remote Admin is now live with real-time controls!",
    action_label: "View Details",
    action_url: "/admin",
  },
};

// Default feature switches fallback
export const DEFAULT_FEATURE_SWITCHES: FeatureSwitch[] = [
  { feature_id: "ai_workout_builder", name: "AI Workout Builder", is_enabled: true, description: "Gemini-powered personalized workout plan generation" },
  { feature_id: "ocr_scanner", name: "Nutrition & Equipment OCR Scanner", is_enabled: true, description: "Camera text recognition for nutrition and gym equipment" },
  { feature_id: "one_rep_max_calc", name: "1RM Strength Calculator", is_enabled: true, description: "Scientific 1RM and percentage load calculator" },
  { feature_id: "nutrition_tracker", name: "Macro & Nutrition Tracker", is_enabled: true, description: "Calorie and macronutrient logging dashboard" },
  { feature_id: "pose_vision_tracking", name: "Pose Vision AI Correction", is_enabled: true, description: "Realtime MediaPipe camera rep counting and posture feedback" },
  { feature_id: "community_chat", name: "Realtime Community Chat", is_enabled: true, description: "Live member chat channels, threads, and direct messages" },
  { feature_id: "vault_offline_sync", name: "Offline Vault Sync", is_enabled: true, description: "IndexedDB offline caching for exercises and workout logs" },
  { feature_id: "maintenance_mode", name: "Global Maintenance Mode", is_enabled: false, description: "When enabled, puts public pages in scheduled maintenance state" },
  { feature_id: "beta_channel_access", name: "Beta Channel Opt-in", is_enabled: true, description: "Allows enrolled beta testers to test pre-release builds" },
];

export const DEFAULT_FEATURE_FLAGS: FeatureFlag[] = [
  { key: "maintenance_banner", is_enabled: false, description: "Emergency system maintenance banner shown at top of app", allowed_roles: ["admin"] },
  { key: "ai_workout_generator", is_enabled: true, description: "Gemini-powered personalized workout generator module", allowed_roles: ["user", "admin"] },
  { key: "ocr_scanner", is_enabled: true, description: "Camera-assisted nutrition and equipment label OCR scanner", allowed_roles: ["user", "admin"] },
  { key: "realtime_pose_detection", is_enabled: true, description: "MediaPipe vision pose correction during workout sessions", allowed_roles: ["user", "admin"] },
  { key: "community_chat", is_enabled: true, description: "Realtime community conversations and AI coaching messages", allowed_roles: ["user", "admin"] },
  { key: "beta_channel_access", is_enabled: true, description: "Enables users to opt-in to early preview channels and bleeding-edge builds", allowed_roles: ["user", "admin"] },
  { key: "offline_sync_engine", is_enabled: true, description: "IndexedDB client-side workout offline caching and synchronization", allowed_roles: ["user", "admin"] },
];

export const DEFAULT_RELEASES: AppRelease[] = [
  {
    id: "rel-800",
    version: "v8.0.0",
    min_version: "1.0.0",
    channel: "stable",
    title: "FitFusion 8.0 Super Admin & Remote Engine",
    changelog: [
      "Unified Super Admin Control Dashboard with Realtime Sync",
      "Instant Dynamic Feature Flag Hub and Maintenance Engine",
      "In-App Release Center synchronized with Settings Updates",
      "Dynamic Content & CMS Management with live client broadcast",
    ],
    mandatory: false,
    download_url: "https://github.com/crepychat45/fit-fusion-mobile/releases/latest",
    published: true,
    active: true,
    created_at: new Date().toISOString(),
  },
];

// Bidirectional aliases for feature keys
export const FEATURE_KEY_ALIASES: Record<string, string[]> = {
  ai_workout_builder: ["ai_workout_builder", "ai_workout_generator"],
  ai_workout_generator: ["ai_workout_builder", "ai_workout_generator"],
  pose_vision_tracking: ["pose_vision_tracking", "realtime_pose_detection"],
  realtime_pose_detection: ["pose_vision_tracking", "realtime_pose_detection"],
  vault_offline_sync: ["vault_offline_sync", "offline_sync_engine"],
  offline_sync_engine: ["vault_offline_sync", "offline_sync_engine"],
  maintenance_mode: ["maintenance_mode", "maintenance_banner"],
  maintenance_banner: ["maintenance_mode", "maintenance_banner"],
  community_chat: ["community_chat"],
  ocr_scanner: ["ocr_scanner"],
  one_rep_max_calc: ["one_rep_max_calc"],
  nutrition_tracker: ["nutrition_tracker"],
  beta_channel_access: ["beta_channel_access"],
};

// Safe helper that suppresses PGRST205 schema cache errors
export async function safeDbRun<T>(operation: () => Promise<{ data: T | null; error: any }>): Promise<T | null> {
  try {
    const res = await operation();
    if (res.error) {
      // If table doesn't exist in Supabase schema cache, silently fall back
      const isMissingTable =
        res.error.code === "PGRST205" ||
        res.error.code === "42P01" ||
        res.error.message?.includes("schema cache") ||
        res.error.message?.includes("does not exist");
      if (!isMissingTable) {
        console.warn("[AdminRemoteStore] Supabase notice:", res.error.message);
      }
      return null;
    }
    return res.data;
  } catch (err: any) {
    return null;
  }
}

// Broadcaster for Realtime Cross-tab and Multi-Client Sync
let broadcastChannel: BroadcastChannel | null = null;
try {
  if (typeof window !== "undefined" && "BroadcastChannel" in window) {
    broadcastChannel = new BroadcastChannel("fitfusion_admin_sync");
  }
} catch {
  // Ignore unsupported environments
}

export async function broadcastAdminEvent(event: string, payload: any) {
  // 1. Post to browser BroadcastChannel (same browser across tabs)
  try {
    broadcastChannel?.postMessage({ event, payload, timestamp: Date.now() });
  } catch {}

  // 2. Dispatch custom DOM event in current window
  try {
    window.dispatchEvent(new CustomEvent(`fitfusion-${event}`, { detail: payload }));
  } catch {}

  // 3. Broadcast to Supabase Realtime channel (across all client devices)
  try {
    await (supabase as any).channel("admin_global_broadcast").send({
      type: "broadcast",
      event,
      payload,
    });
  } catch {}
}

// ==========================================
//  SITE CONTENT & CMS
// ==========================================

export function getLocalSiteContent(): Record<string, any> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SITE_CONTENT);
    if (!raw) return DEFAULT_SITE_CONTENT;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SITE_CONTENT, ...parsed };
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export async function saveSiteContent(key: string, section: string, content: Record<string, any>) {
  // 1. Always update local storage first so changes are immediate & infallible
  const current = getLocalSiteContent();
  const updated = {
    ...current,
    [key]: content,
  };
  try {
    localStorage.setItem(STORAGE_KEYS.SITE_CONTENT, JSON.stringify(updated));
  } catch {}

  // 2. Safely attempt Supabase upsert (silently handling missing table)
  await safeDbRun(async () => {
    return (supabase as any).from("site_content").upsert({
      key,
      section,
      content,
      updated_at: new Date().toISOString(),
    });
  });

  // 3. Broadcast update
  await broadcastAdminEvent("content-updated", { key, section, content });
  return updated;
}

// ==========================================
//  MAINTENANCE MODE
// ==========================================

export function getLocalMaintenanceSettings(): MaintenanceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MAINTENANCE_SETTINGS);
    if (raw) return JSON.parse(raw);
    const content = getLocalSiteContent();
    if (content.maintenance_settings) return content.maintenance_settings;
  } catch {}
  return DEFAULT_SITE_CONTENT.maintenance_settings;
}

export function isLocalMaintenanceModeActive(): boolean {
  try {
    const flag = localStorage.getItem(STORAGE_KEYS.MAINTENANCE_MODE);
    if (flag !== null) return flag === "true";
    const settings = getLocalMaintenanceSettings();
    return Boolean(settings.is_enabled);
  } catch {
    return false;
  }
}

export async function saveMaintenanceSettings(settings: MaintenanceSettings) {
  // 1. Persist to localStorage
  try {
    localStorage.setItem(STORAGE_KEYS.MAINTENANCE_SETTINGS, JSON.stringify(settings));
    localStorage.setItem(STORAGE_KEYS.MAINTENANCE_MODE, String(settings.is_enabled));
  } catch {}

  // Also update inside site_content cache
  await saveSiteContent("maintenance_settings", "system", settings);

  // Sync with feature flag & feature switches
  await toggleFeatureFlag("maintenance_mode", settings.is_enabled);
  await toggleFeatureFlag("maintenance_banner", settings.is_enabled);

  // 2. Safely attempt Supabase tables
  await safeDbRun(async () => {
    return (supabase as any).from("site_content").upsert({
      key: "maintenance_settings",
      section: "system",
      content: settings,
      updated_at: new Date().toISOString(),
    });
  });

  // 3. Broadcast
  await broadcastAdminEvent("maintenance-updated", settings);
  await broadcastAdminEvent("maintenance_toggle", settings);
  return settings;
}

// ==========================================
//  FEATURE FLAGS & FEATURE SWITCHES
// ==========================================

export function getLocalFeatureFlags(): FeatureFlag[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FEATURE_FLAGS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEFAULT_FEATURE_FLAGS;
}

export function getLocalFeatureSwitches(): FeatureSwitch[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FEATURE_SWITCHES);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEFAULT_FEATURE_SWITCHES;
}

export async function toggleFeatureFlag(key: string, nextEnabled: boolean) {
  const aliases = FEATURE_KEY_ALIASES[key] || [key];

  // 1. Update FeatureFlags in localStorage
  const flags = getLocalFeatureFlags();
  const updatedFlags = flags.map((f) => {
    if (aliases.includes(f.key) || f.key === key) {
      return { ...f, is_enabled: nextEnabled, updated_at: new Date().toISOString() };
    }
    return f;
  });
  // If flag didn't exist, create it
  if (!updatedFlags.some((f) => f.key === key)) {
    updatedFlags.push({
      key,
      is_enabled: nextEnabled,
      description: `Feature switch for ${key}`,
      allowed_roles: ["user", "admin"],
      updated_at: new Date().toISOString(),
    });
  }
  try {
    localStorage.setItem(STORAGE_KEYS.FEATURE_FLAGS, JSON.stringify(updatedFlags));
  } catch {}

  // 2. Also update FeatureSwitches in localStorage
  const switches = getLocalFeatureSwitches();
  const updatedSwitches = switches.map((s) => {
    if (aliases.includes(s.feature_id) || s.feature_id === key) {
      return { ...s, is_enabled: nextEnabled, updated_at: new Date().toISOString() };
    }
    return s;
  });
  if (!updatedSwitches.some((s) => s.feature_id === key)) {
    updatedSwitches.push({
      feature_id: key,
      name: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      is_enabled: nextEnabled,
      description: `Feature switch for ${key}`,
      updated_at: new Date().toISOString(),
    });
  }
  try {
    localStorage.setItem(STORAGE_KEYS.FEATURE_SWITCHES, JSON.stringify(updatedSwitches));
  } catch {}

  // 3. Safely attempt Supabase tables
  await safeDbRun(async () => {
    return (supabase as any).from("feature_flags").upsert({
      key,
      is_enabled: nextEnabled,
      updated_at: new Date().toISOString(),
    });
  });

  await safeDbRun(async () => {
    return (supabase as any).from("feature_switches").upsert({
      feature_id: key,
      name: key,
      is_enabled: nextEnabled,
      updated_at: new Date().toISOString(),
    });
  });

  // 4. Broadcast
  await broadcastAdminEvent("feature-flags-updated", { key, is_enabled: nextEnabled });
  await broadcastAdminEvent("config_updated", { feature: key, enabled: nextEnabled });

  return { flags: updatedFlags, switches: updatedSwitches };
}

export async function addFeatureFlag(newFlag: FeatureFlag) {
  const flags = getLocalFeatureFlags();
  const updated = [newFlag, ...flags.filter((f) => f.key !== newFlag.key)];
  try {
    localStorage.setItem(STORAGE_KEYS.FEATURE_FLAGS, JSON.stringify(updated));
  } catch {}

  const switches = getLocalFeatureSwitches();
  const newSwitch: FeatureSwitch = {
    feature_id: newFlag.key,
    name: newFlag.key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    is_enabled: newFlag.is_enabled,
    description: newFlag.description,
    updated_at: new Date().toISOString(),
  };
  const updatedSwitches = [newSwitch, ...switches.filter((s) => s.feature_id !== newFlag.key)];
  try {
    localStorage.setItem(STORAGE_KEYS.FEATURE_SWITCHES, JSON.stringify(updatedSwitches));
  } catch {}

  await safeDbRun(async () => {
    return (supabase as any).from("feature_flags").insert(newFlag);
  });

  await broadcastAdminEvent("feature-flags-updated", newFlag);
  return { flags: updated, switches: updatedSwitches };
}

export async function deleteFeatureFlag(key: string) {
  const flags = getLocalFeatureFlags();
  const updated = flags.filter((f) => f.key !== key);
  try {
    localStorage.setItem(STORAGE_KEYS.FEATURE_FLAGS, JSON.stringify(updated));
  } catch {}

  const switches = getLocalFeatureSwitches();
  const updatedSwitches = switches.filter((s) => s.feature_id !== key);
  try {
    localStorage.setItem(STORAGE_KEYS.FEATURE_SWITCHES, JSON.stringify(updatedSwitches));
  } catch {}

  await safeDbRun(async () => {
    return (supabase as any).from("feature_flags").delete().eq("key", key);
  });

  await broadcastAdminEvent("feature-flags-updated", { deleted: key });
  return { flags: updated, switches: updatedSwitches };
}

// ==========================================
//  APP RELEASES (RELEASE CENTER)
// ==========================================

export function getLocalReleases(): AppRelease[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RELEASES) || localStorage.getItem(STORAGE_KEYS.ADMIN_RELEASES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_RELEASES;
}

export async function fetchRemoteReleases(): Promise<AppRelease[]> {
  let remoteList: AppRelease[] | null = null;
  try {
    const res = await fetch("/api/releases", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.releases) && data.releases.length > 0) {
        remoteList = data.releases;
      }
    }
  } catch (err) {
    // API network failure fallback
  }

  if (!remoteList) {
    try {
      const res = await fetch("/app-releases.json", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) remoteList = data;
        else if (Array.isArray(data?.releases)) remoteList = data.releases;
      }
    } catch {}
  }

  // Also query Supabase if available
  try {
    const { data: releaseData, error: relErr } = await (supabase as any)
      .from("app_releases")
      .select("*")
      .order("created_at", { ascending: false });
    if (!relErr && Array.isArray(releaseData) && releaseData.length > 0) {
      // If remoteList was empty, use Supabase
      if (!remoteList) remoteList = releaseData;
    }
  } catch {}

  if (remoteList && remoteList.length > 0) {
    const normalized: AppRelease[] = remoteList.map((r: any) => ({
      id: String(r.id || `rel-${r.version}`),
      version: String(r.version),
      min_version: String(r.min_version || "1.0.0"),
      channel: (r.channel || "stable") as any,
      title: String(r.title || `FitFusion ${r.version}`),
      changelog: Array.isArray(r.changelog)
        ? r.changelog
        : typeof r.changelog === "string"
        ? [r.changelog]
        : [],
      mandatory: Boolean(r.mandatory),
      download_url: r.download_url || null,
      active: r.active !== false,
      published: r.published !== false,
      created_at: r.created_at || new Date().toISOString(),
    }));

    try {
      localStorage.setItem(STORAGE_KEYS.RELEASES, JSON.stringify(normalized));
      localStorage.setItem(STORAGE_KEYS.ADMIN_RELEASES, JSON.stringify(normalized));
      const active = normalized.filter((r) => r.active !== false);
      if (active.length > 0) {
        localStorage.setItem("fitfusion_target_release", JSON.stringify(active[0]));
      }
      window.dispatchEvent(new CustomEvent("fitfusion-releases-updated", { detail: normalized }));
      window.dispatchEvent(new Event("storage"));
    } catch {}
    return normalized;
  }

  return getLocalReleases();
}

export async function saveAppRelease(release: AppRelease) {
  const current = getLocalReleases();
  const updated = [
    release,
    ...current.filter((r) => r.id !== release.id && r.version !== release.version),
  ];

  // Save to both release storage keys so both Admin and Client see it immediately
  try {
    localStorage.setItem(STORAGE_KEYS.RELEASES, JSON.stringify(updated));
    localStorage.setItem(STORAGE_KEYS.ADMIN_RELEASES, JSON.stringify(updated));
    localStorage.setItem("fitfusion_target_release", JSON.stringify(release));
  } catch {}

  // 1. Sync to server API so ALL clients on other machines/browsers receive it immediately
  try {
    await fetch("/api/releases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(release),
    });
  } catch (apiErr) {
    console.warn("[AdminRemoteStore] Server /api/releases sync error:", apiErr);
  }

  // 2. Safely attempt Supabase
  await safeDbRun(async () => {
    return (supabase as any).from("app_releases").insert({
      version: release.version,
      min_version: release.min_version || "1.0.0",
      channel: release.channel,
      title: release.title,
      changelog: release.changelog,
      mandatory: release.mandatory,
      download_url: release.download_url,
      active: release.active !== false,
      published: release.published !== false,
    });
  });

  window.dispatchEvent(new CustomEvent("fitfusion-releases-updated", { detail: updated }));
  window.dispatchEvent(new Event("storage"));
  await broadcastAdminEvent("release-updated", release);
  await broadcastAdminEvent("config_updated", { release: release.version });
  return updated;
}

export async function deleteAppRelease(id: string) {
  const current = getLocalReleases();
  const updated = current.filter((r) => r.id !== id);

  try {
    localStorage.setItem(STORAGE_KEYS.RELEASES, JSON.stringify(updated));
    localStorage.setItem(STORAGE_KEYS.ADMIN_RELEASES, JSON.stringify(updated));
  } catch {}

  try {
    await fetch("/api/releases/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  } catch {}

  await safeDbRun(async () => {
    return (supabase as any).from("app_releases").delete().eq("id", id);
  });

  window.dispatchEvent(new CustomEvent("fitfusion-releases-updated", { detail: updated }));
  window.dispatchEvent(new Event("storage"));
  await broadcastAdminEvent("release-updated", { deleted: id });
  return updated;
}

export async function toggleAppReleaseActive(id: string, active: boolean) {
  const current = getLocalReleases();
  const updated = current.map((r) => (r.id === id ? { ...r, active, published: active } : r));

  try {
    localStorage.setItem(STORAGE_KEYS.RELEASES, JSON.stringify(updated));
    localStorage.setItem(STORAGE_KEYS.ADMIN_RELEASES, JSON.stringify(updated));
  } catch {}

  try {
    await fetch("/api/releases/toggle-active", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active }),
    });
  } catch {}

  await safeDbRun(async () => {
    return (supabase as any).from("app_releases").update({ active, published: active }).eq("id", id);
  });

  window.dispatchEvent(new CustomEvent("fitfusion-releases-updated", { detail: updated }));
  window.dispatchEvent(new Event("storage"));
  await broadcastAdminEvent("release-updated", { id, active });
  return updated;
}
