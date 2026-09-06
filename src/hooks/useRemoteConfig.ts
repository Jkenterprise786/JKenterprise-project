import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  FeatureSwitch,
  FeatureFlag,
  SiteContentItem,
  AppRelease,
  GlobalAnnouncement,
  MaintenanceSettings,
} from "@/types/admin";
import {
  getLocalSiteContent,
  getLocalFeatureSwitches,
  getLocalFeatureFlags,
  getLocalReleases,
  getLocalMaintenanceSettings,
  isLocalMaintenanceModeActive,
  saveSiteContent as storeSaveSiteContent,
  saveMaintenanceSettings as storeSaveMaintenanceSettings,
  toggleFeatureFlag as storeToggleFeatureFlag,
  saveAppRelease as storeSaveAppRelease,
  FEATURE_KEY_ALIASES,
  DEFAULT_SITE_CONTENT,
  DEFAULT_FEATURE_SWITCHES,
  DEFAULT_RELEASES,
  safeDbRun,
  STORAGE_KEYS,
} from "@/lib/admin-remote-store";

export function useRemoteConfig() {
  const [featureSwitches, setFeatureSwitches] = useState<FeatureSwitch[]>(getLocalFeatureSwitches);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlag[]>(getLocalFeatureFlags);
  const [siteContent, setSiteContent] = useState<Record<string, any>>(getLocalSiteContent);
  const [releases, setReleases] = useState<AppRelease[]>(getLocalReleases);
  const [announcements, setAnnouncements] = useState<GlobalAnnouncement[]>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [loading, setLoading] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const isFetchingRef = useRef(false);

  // Synchronize from local store & fallback
  const syncFromLocalStore = useCallback(() => {
    setSiteContent(getLocalSiteContent());
    setFeatureSwitches(getLocalFeatureSwitches());
    setFeatureFlags(getLocalFeatureFlags());
    setReleases(getLocalReleases());
  }, []);

  // Fetch remote configurations from Supabase with safe fallback
  const fetchRemoteConfig = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    try {
      // 1. Feature switches & flags
      const switchesData = await safeDbRun<FeatureSwitch[]>(async () =>
        (supabase as any).from("feature_switches").select("*")
      );

      if (switchesData && Array.isArray(switchesData) && switchesData.length > 0) {
        setFeatureSwitches(switchesData);
        try {
          localStorage.setItem(STORAGE_KEYS.FEATURE_SWITCHES, JSON.stringify(switchesData));
        } catch {}
      } else {
        // Try fallback table feature_flags
        const flagsData = await safeDbRun<FeatureFlag[]>(async () =>
          (supabase as any).from("feature_flags").select("*")
        );
        if (flagsData && Array.isArray(flagsData) && flagsData.length > 0) {
          setFeatureFlags(flagsData);
          try {
            localStorage.setItem(STORAGE_KEYS.FEATURE_FLAGS, JSON.stringify(flagsData));
          } catch {}
          const mapped: FeatureSwitch[] = flagsData.map((f: FeatureFlag) => ({
            feature_id: f.key,
            name: f.key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
            is_enabled: f.is_enabled,
            description: f.description,
          }));
          setFeatureSwitches(mapped);
        } else {
          setFeatureSwitches(getLocalFeatureSwitches());
          setFeatureFlags(getLocalFeatureFlags());
        }
      }

      // 2. Site content
      const contentData = await safeDbRun<SiteContentItem[]>(async () =>
        (supabase as any).from("site_content").select("*")
      );

      if (contentData && Array.isArray(contentData) && contentData.length > 0) {
        const contentMap: Record<string, any> = { ...DEFAULT_SITE_CONTENT };
        contentData.forEach((item: SiteContentItem) => {
          contentMap[item.key] = item.content;
        });
        setSiteContent(contentMap);
        try {
          localStorage.setItem(STORAGE_KEYS.SITE_CONTENT, JSON.stringify(contentMap));
        } catch {}
      } else {
        setSiteContent(getLocalSiteContent());
      }

      // 3. App releases
      const relData = await safeDbRun<any[]>(async () =>
        (supabase as any).from("app_releases").select("*").order("created_at", { ascending: false })
      );

      if (relData && Array.isArray(relData) && relData.length > 0) {
        const normalized = relData.map((r: any) => ({
          ...r,
          published: r.published ?? r.active ?? true,
          active: r.active ?? r.published ?? true,
          changelog: Array.isArray(r.changelog)
            ? r.changelog
            : typeof r.changelog === "string"
            ? [r.changelog]
            : [],
        }));
        setReleases(normalized);
        try {
          localStorage.setItem(STORAGE_KEYS.RELEASES, JSON.stringify(normalized));
          localStorage.setItem(STORAGE_KEYS.ADMIN_RELEASES, JSON.stringify(normalized));
        } catch {}
      } else {
        setReleases(getLocalReleases());
      }

      // 4. Announcements
      const annData = await safeDbRun<GlobalAnnouncement[]>(async () =>
        (supabase as any)
          .from("global_announcements")
          .select("*")
          .eq("active", true)
          .order("created_at", { ascending: false })
      );

      if (annData && Array.isArray(annData)) {
        setAnnouncements(annData);
        try {
          localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(annData));
        } catch {}
      }
    } catch {
      syncFromLocalStore();
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [syncFromLocalStore]);

  // Set up Supabase Realtime & multi-tab local broadcast listeners
  useEffect(() => {
    fetchRemoteConfig();

    // 1. Cross-tab & Window DOM event handlers
    const handleLocalUpdate = () => {
      syncFromLocalStore();
    };

    window.addEventListener("storage", handleLocalUpdate);
    window.addEventListener("fitfusion-content-updated", handleLocalUpdate);
    window.addEventListener("fitfusion-maintenance-updated", handleLocalUpdate);
    window.addEventListener("fitfusion-feature-flags-updated", handleLocalUpdate);
    window.addEventListener("fitfusion-release-updated", handleLocalUpdate);

    // 2. Supabase broadcast channel
    const existingBroadcast = supabase.getChannels().find((c) => c.topic === "realtime:admin_global_broadcast");
    if (existingBroadcast) {
      supabase.removeChannel(existingBroadcast);
    }

    const broadcastChannel = supabase.channel("admin_global_broadcast");

    broadcastChannel
      .on("broadcast", { event: "config_updated" }, () => {
        fetchRemoteConfig();
      })
      .on("broadcast", { event: "maintenance_toggle" }, () => {
        fetchRemoteConfig();
      })
      .on("broadcast", { event: "release_updated" }, () => {
        fetchRemoteConfig();
      })
      .subscribe((status) => {
        setRealtimeConnected(status === "SUBSCRIBED");
      });

    return () => {
      window.removeEventListener("storage", handleLocalUpdate);
      window.removeEventListener("fitfusion-content-updated", handleLocalUpdate);
      window.removeEventListener("fitfusion-maintenance-updated", handleLocalUpdate);
      window.removeEventListener("fitfusion-feature-flags-updated", handleLocalUpdate);
      window.removeEventListener("fitfusion-release-updated", handleLocalUpdate);
      supabase.removeChannel(broadcastChannel);
    };
  }, [fetchRemoteConfig, syncFromLocalStore]);

  // Helper: check if a feature is enabled (checking aliases & both switches + flags)
  const isFeatureEnabled = useCallback(
    (featureId: string, defaultValue: boolean = true): boolean => {
      const aliases = FEATURE_KEY_ALIASES[featureId] || [featureId];

      // Check switches first
      for (const alias of aliases) {
        const sw = featureSwitches.find((s) => s.feature_id === alias);
        if (sw !== undefined) {
          return Boolean(sw.is_enabled);
        }
      }

      // Check flags
      for (const alias of aliases) {
        const fl = featureFlags.find((f) => f.key === alias);
        if (fl !== undefined) {
          return Boolean(fl.is_enabled);
        }
      }

      return defaultValue;
    },
    [featureSwitches, featureFlags]
  );

  // Helper: get dynamic content with fallback
  const getContent = useCallback(
    <T>(key: string, defaultValue?: T): T => {
      if (siteContent && siteContent[key] !== undefined) {
        return siteContent[key] as T;
      }
      return (defaultValue !== undefined ? defaultValue : DEFAULT_SITE_CONTENT[key]) as T;
    },
    [siteContent]
  );

  // Maintenance mode status
  const maintenanceSettings: MaintenanceSettings =
    siteContent?.maintenance_settings ?? getLocalMaintenanceSettings();

  const isMaintenanceMode = Boolean(
    isLocalMaintenanceModeActive() ||
      maintenanceSettings.is_enabled === true ||
      isFeatureEnabled("maintenance_mode", false) === true ||
      isFeatureEnabled("maintenance_banner", false) === true
  );

  const latestRelease =
    releases.find((r) => r.published !== false && r.active !== false) ??
    releases[0] ??
    DEFAULT_RELEASES[0];

  return {
    featureSwitches,
    featureFlags,
    siteContent,
    releases,
    latestRelease,
    announcements,
    isFeatureEnabled,
    getContent,
    isMaintenanceMode,
    maintenanceSettings,
    loading,
    realtimeConnected,
    refresh: fetchRemoteConfig,
    // Mutations backed by infallible store
    updateSiteContent: storeSaveSiteContent,
    updateMaintenanceSettings: storeSaveMaintenanceSettings,
    toggleFeatureFlag: storeToggleFeatureFlag,
    saveAppRelease: storeSaveAppRelease,
  };
}
