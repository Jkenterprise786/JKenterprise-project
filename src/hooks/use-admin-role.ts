import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useEnhancedAuth } from "@/hooks/use-enhanced-auth";
import { useProfile } from "@/hooks/use-profile";

const ADMIN_EMAIL_ALLOWLIST = ["crepychat@gmail.com"];

export function useAdminRole() {
  const { user, loading: authLoading } = useEnhancedAuth();
  const { profile, isLoading: profileLoading } = useProfile(user?.id, {
    enabled: Boolean(user?.id),
  });

  const [isAdmin, setIsAdmin] = useState<boolean | null>(() => {
    if (typeof window !== "undefined") {
      const devOverride = sessionStorage.getItem("fitfusion_dev_admin_override");
      if (devOverride === "true") return true;
    }
    return null;
  });
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean | null>(() => {
    if (typeof window !== "undefined") {
      const devOverride = sessionStorage.getItem("fitfusion_dev_admin_override");
      if (devOverride === "true") return true;
    }
    return null;
  });
  const [checking, setChecking] = useState(true);

  const verifyRole = useCallback(async () => {
    if (authLoading) return;

    // Check dev override
    if (typeof window !== "undefined") {
      const devOverride = sessionStorage.getItem("fitfusion_dev_admin_override") || localStorage.getItem("fitfusion_dev_admin_override");
      if (devOverride === "true") {
        setIsAdmin(true);
        setIsSuperAdmin(true);
        setChecking(false);
        return;
      }
    }

    if (!user) {
      setIsAdmin(false);
      setIsSuperAdmin(false);
      setChecking(false);
      return;
    }

    try {
      setChecking(true);

      // Known owner/super-admin email check
      if (user.email && ADMIN_EMAIL_ALLOWLIST.includes(user.email.toLowerCase())) {
        setIsAdmin(true);
        setIsSuperAdmin(true);
        setChecking(false);
        return;
      }

      // Check persisted admin users directory
      if (typeof window !== "undefined") {
        try {
          const rawStored = localStorage.getItem("fitfusion_admin_users_v2");
          if (rawStored) {
            const list = JSON.parse(rawStored);
            if (Array.isArray(list)) {
              const matched = list.find(
                (u: any) =>
                  u.user_id === user.id ||
                  (u.email && user.email && u.email.toLowerCase() === user.email.toLowerCase())
              );
              if (matched) {
                if (matched.role === "super_admin") {
                  setIsAdmin(true);
                  setIsSuperAdmin(true);
                  setChecking(false);
                  return;
                } else if (matched.role === "admin") {
                  setIsAdmin(true);
                  setIsSuperAdmin(false);
                  setChecking(false);
                  return;
                }
              }
            }
          }
        } catch {
          // ignore parsing error
        }
      }

      // 1. Check profile.role
      const userRole = (profile as any)?.role;
      if (userRole === "super_admin") {
        setIsAdmin(true);
        setIsSuperAdmin(true);
        setChecking(false);
        return;
      }
      if (userRole === "admin") {
        setIsAdmin(true);
        setIsSuperAdmin(false);
        setChecking(false);
        return;
      }

      // 2. Check metadata
      const appRole = (user.app_metadata as any)?.role;
      const metaRole = (user.user_metadata as any)?.role;
      if (appRole === "super_admin" || metaRole === "super_admin") {
        setIsAdmin(true);
        setIsSuperAdmin(true);
        setChecking(false);
        return;
      }
      if (appRole === "admin" || metaRole === "admin") {
        setIsAdmin(true);
        setIsSuperAdmin(false);
        setChecking(false);
        return;
      }

      // 3. Check DB via RPC if available
      try {
        const { data: superAdminData } = await (supabase.rpc as any)("is_super_admin");
        if (superAdminData === true) {
          setIsAdmin(true);
          setIsSuperAdmin(true);
          setChecking(false);
          return;
        }

        const { data: adminData } = await (supabase.rpc as any)("is_admin");
        if (adminData === true) {
          setIsAdmin(true);
          setIsSuperAdmin(false);
          setChecking(false);
          return;
        }
      } catch {
        // RPC might not exist yet
      }

      // 4. Query profiles directly as double check
      const { data: profileRow } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      const r = (profileRow as any)?.role;
      if (r === "super_admin") {
        setIsAdmin(true);
        setIsSuperAdmin(true);
      } else if (r === "admin") {
        setIsAdmin(true);
        setIsSuperAdmin(false);
      } else {
        setIsAdmin(false);
        setIsSuperAdmin(false);
      }
    } catch (err) {
      console.warn("Error verifying admin role:", err);
      // If user matches owner email, allow
      if (user?.email && ADMIN_EMAIL_ALLOWLIST.includes(user.email.toLowerCase())) {
        setIsAdmin(true);
        setIsSuperAdmin(true);
      } else {
        setIsAdmin(false);
        setIsSuperAdmin(false);
      }
    } finally {
      setChecking(false);
    }
  }, [user, profile, authLoading]);

  useEffect(() => {
    verifyRole();
  }, [verifyRole]);

  return {
    isAdmin: Boolean(isAdmin),
    isSuperAdmin: Boolean(isSuperAdmin),
    loading: authLoading || profileLoading || checking,
    user,
    profile,
    refetch: verifyRole,
  };
}
