import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppRelease, FeatureFlag, GlobalAnnouncement } from "@/types/admin";
import { fetchRemoteReleases, getLocalReleases } from "@/lib/admin-remote-store";
import { toast } from "sonner";

// Default initial state used for instant boot / fallback
const DEFAULT_FEATURE_FLAGS: FeatureFlag[] = [
  { key: "maintenance_banner", is_enabled: false, description: "Emergency system maintenance banner shown at top of app", allowed_roles: ["admin"] },
  { key: "ai_workout_generator", is_enabled: true, description: "Gemini-powered personalized workout generator module", allowed_roles: ["user", "admin"] },
  { key: "ocr_scanner", is_enabled: true, description: "Camera-assisted nutrition and equipment label OCR scanner", allowed_roles: ["user", "admin"] },
  { key: "realtime_pose_detection", is_enabled: true, description: "MediaPipe vision pose correction during workout sessions", allowed_roles: ["user", "admin"] },
  { key: "beta_channel_access", is_enabled: true, description: "Enables users to opt-in to early preview channels and bleeding-edge builds", allowed_roles: ["user", "admin"] },
  { key: "offline_sync_engine", is_enabled: true, description: "IndexedDB client-side workout offline caching and synchronization", allowed_roles: ["user", "admin"] },
];

const DEFAULT_RELEASES: AppRelease[] = [
  {
    id: "rel-800",
    version: "v8.0.0",
    min_version: "1.0.0",
    channel: "stable",
    title: "FitFusion 8.0 Major Production Release",
    changelog: [
      "Centralized Admin Dashboard with Live Release Controls",
      "Realtime Feature Flags and Remote Configuration",
      "Dynamic in-app Global Announcement Banners",
      "Optimized theme boot engine and performance enhancements"
    ],
    mandatory: false,
    download_url: "https://github.com/crepychat45/fit-fusion-mobile/releases/latest",
    active: true,
    created_at: new Date().toISOString(),
  },
];

export function useAdminSync() {
  const [releases, setReleases] = useState<AppRelease[]>(() => {
    try {
      const cached = localStorage.getItem("fitfusion_admin_releases");
      return cached ? JSON.parse(cached) : DEFAULT_RELEASES;
    } catch {
      return DEFAULT_RELEASES;
    }
  });

  const [flags, setFlags] = useState<FeatureFlag[]>(() => {
    try {
      const cached = localStorage.getItem("fitfusion_feature_flags");
      return cached ? JSON.parse(cached) : DEFAULT_FEATURE_FLAGS;
    } catch {
      return DEFAULT_FEATURE_FLAGS;
    }
  });

  const [announcements, setAnnouncements] = useState<GlobalAnnouncement[]>(() => {
    try {
      const cached = localStorage.getItem("fitfusion_announcements");
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [dismissedAnnouncements, setDismissedAnnouncements] = useState<string[]>(() => {
    try {
      const cached = sessionStorage.getItem("fitfusion_dismissed_announcements");
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  // Sync fetcher
  const fetchData = useCallback(async () => {
    try {
      // 1. Fetch feature flags
      const { data: flagData, error: flagErr } = await (supabase as any)
        .from("feature_flags")
        .select("*");

      if (!flagErr && Array.isArray(flagData) && flagData.length > 0) {
        setFlags(flagData);
        try { localStorage.setItem("fitfusion_feature_flags", JSON.stringify(flagData)); } catch { /* ignore */ }
      }

      // 2. Fetch releases from centralized server API, app-releases.json & Supabase
      const remoteReleases = await fetchRemoteReleases();
      if (remoteReleases && remoteReleases.length > 0) {
        setReleases(remoteReleases);
      } else {
        const { data: releaseData, error: relErr } = await (supabase as any)
          .from("app_releases")
          .select("*")
          .order("created_at", { ascending: false });

        if (!relErr && Array.isArray(releaseData) && releaseData.length > 0) {
          // Normalize changelog to string[]
          const normalized = releaseData.map((r: any) => ({
            ...r,
            changelog: Array.isArray(r.changelog)
              ? r.changelog
              : typeof r.changelog === "string"
              ? [r.changelog]
              : [],
          }));
          setReleases(normalized);
          try { localStorage.setItem("fitfusion_admin_releases", JSON.stringify(normalized)); } catch { /* ignore */ }
        }
      }

      // 3. Fetch announcements
      const { data: annData, error: annErr } = await (supabase as any)
        .from("global_announcements")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false });

      if (!annErr && Array.isArray(annData)) {
        setAnnouncements(annData);
        try { localStorage.setItem("fitfusion_announcements", JSON.stringify(annData)); } catch { /* ignore */ }
      }
    } catch (err) {
      console.warn("Failed to fetch remote admin configs, using cached values:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Supabase Realtime Listener
  useEffect(() => {
    fetchData();

    // Setup channel with unique ID to avoid realtime channel conflicts
    const channelId = `admin_sync_${Math.random().toString(36).substring(2, 9)}`;
    const channel = supabase.channel(channelId);

    channel
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "feature_flags" },
        (payload) => {
          console.log("[Realtime] Feature flag updated:", payload);
          if (payload.eventType === "INSERT") {
            setFlags((prev) => {
              const updated = [payload.new as FeatureFlag, ...prev.filter((f) => f.key !== payload.new.key)];
              try { localStorage.setItem("fitfusion_feature_flags", JSON.stringify(updated)); } catch {}
              return updated;
            });
            toast.info(`Feature flag updated: ${payload.new.key}`);
          } else if (payload.eventType === "UPDATE") {
            setFlags((prev) => {
              const updated = prev.map((f) => (f.key === payload.new.key ? (payload.new as FeatureFlag) : f));
              try { localStorage.setItem("fitfusion_feature_flags", JSON.stringify(updated)); } catch {}
              return updated;
            });
            toast.info(`Feature flag '${payload.new.key}' is now ${payload.new.is_enabled ? "enabled" : "disabled"}`);
          } else if (payload.eventType === "DELETE") {
            setFlags((prev) => {
              const updated = prev.filter((f) => f.key !== payload.old.key);
              try { localStorage.setItem("fitfusion_feature_flags", JSON.stringify(updated)); } catch {}
              return updated;
            });
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_releases" },
        (payload) => {
          console.log("[Realtime] App release updated:", payload);
          if (payload.eventType === "INSERT") {
            const newRel: AppRelease = {
              ...(payload.new as any),
              changelog: Array.isArray((payload.new as any).changelog)
                ? (payload.new as any).changelog
                : [],
            };
            setReleases((prev) => {
              const updated = [newRel, ...prev.filter((r) => r.id !== newRel.id)];
              try { localStorage.setItem("fitfusion_admin_releases", JSON.stringify(updated)); } catch {}
              return updated;
            });

            if (newRel.active) {
              if (newRel.mandatory) {
                toast.warning(`Mandatory Update Released: ${newRel.version}`, {
                  description: newRel.title,
                  duration: 8000,
                });
              } else {
                toast.success(`New Release Published: ${newRel.version} (${newRel.channel})`, {
                  description: newRel.title,
                });
              }
            }
          } else if (payload.eventType === "UPDATE") {
            setReleases((prev) => {
              const updated = prev.map((r) =>
                r.id === payload.new.id
                  ? {
                      ...(payload.new as any),
                      changelog: Array.isArray((payload.new as any).changelog)
                        ? (payload.new as any).changelog
                        : [],
                    }
                  : r
              );
              try { localStorage.setItem("fitfusion_admin_releases", JSON.stringify(updated)); } catch {}
              return updated;
            });
          } else if (payload.eventType === "DELETE") {
            setReleases((prev) => {
              const updated = prev.filter((r) => r.id !== payload.old.id);
              try { localStorage.setItem("fitfusion_admin_releases", JSON.stringify(updated)); } catch {}
              return updated;
            });
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "global_announcements" },
        (payload) => {
          console.log("[Realtime] Global announcement updated:", payload);
          if (payload.eventType === "INSERT") {
            const ann = payload.new as GlobalAnnouncement;
            if (ann.active) {
              setAnnouncements((prev) => [ann, ...prev.filter((a) => a.id !== ann.id)]);
              toast.info(`New Announcement: ${ann.title}`);
            }
          } else if (payload.eventType === "UPDATE") {
            const ann = payload.new as GlobalAnnouncement;
            setAnnouncements((prev) => {
              if (!ann.active) return prev.filter((a) => a.id !== ann.id);
              const exists = prev.some((a) => a.id === ann.id);
              return exists ? prev.map((a) => (a.id === ann.id ? ann : a)) : [ann, ...prev];
            });
          } else if (payload.eventType === "DELETE") {
            setAnnouncements((prev) => prev.filter((a) => a.id !== payload.old.id));
          }
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === "SUBSCRIBED");
      });

    const onReleasesUpdated = (e: any) => {
      const detail = e?.detail || getLocalReleases();
      if (Array.isArray(detail) && detail.length > 0) {
        setReleases(detail);
      }
    };
    window.addEventListener("fitfusion-releases-updated", onReleasesUpdated);
    window.addEventListener("storage", onReleasesUpdated);

    return () => {
      window.removeEventListener("fitfusion-releases-updated", onReleasesUpdated);
      window.removeEventListener("storage", onReleasesUpdated);
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  const dismissAnnouncement = useCallback((id: string) => {
    setDismissedAnnouncements((prev) => {
      const next = [...prev, id];
      try {
        sessionStorage.setItem("fitfusion_dismissed_announcements", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const isFeatureEnabled = useCallback(
    (key: string, defaultValue = true) => {
      const flag = flags.find((f) => f.key === key);
      return flag ? flag.is_enabled : defaultValue;
    },
    [flags]
  );

  const activeAnnouncements = announcements.filter(
    (a) => a.active && !dismissedAnnouncements.includes(a.id)
  );

  const latestRelease = releases.length > 0 ? releases[0] : null;

  return {
    releases,
    latestRelease,
    flags,
    announcements,
    activeAnnouncements,
    dismissAnnouncement,
    isFeatureEnabled,
    loading,
    realtimeConnected,
    refetch: fetchData,
  };
}
