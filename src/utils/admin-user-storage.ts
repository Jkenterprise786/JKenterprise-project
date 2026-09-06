import { AdminUser, UserRole } from "@/types/admin";
import { supabase } from "@/integrations/supabase/client";

const ADMIN_USERS_STORAGE_KEY = "fitfusion_admin_users_v2";

export const INITIAL_ADMIN_DIRECTORY: AdminUser[] = [
  {
    id: "usr_super_admin_01",
    user_id: "usr_super_admin_01",
    email: "crepychat@gmail.com",
    name: "Chief Admin (You)",
    username: "super_admin",
    avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    role: "super_admin",
    beta_tester: true,
    is_suspended: false,
    subscription_tier: "elite",
    fitness_level: "advanced",
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "usr_sarah_02",
    user_id: "usr_sarah_02",
    email: "sarah.connor@fitfusion.app",
    name: "Sarah Jenkins",
    username: "s_jenkins_coach",
    avatar_url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
    role: "coach",
    beta_tester: true,
    is_suspended: false,
    subscription_tier: "elite",
    fitness_level: "expert",
    created_at: new Date(Date.now() - 45 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "usr_marcus_03",
    user_id: "usr_marcus_03",
    email: "marcus.vance@fitfusion.app",
    name: "Marcus Vance",
    username: "marcus_admin",
    avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    role: "admin",
    beta_tester: true,
    is_suspended: false,
    subscription_tier: "pro",
    fitness_level: "advanced",
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "usr_elena_04",
    user_id: "usr_elena_04",
    email: "elena.rostova@gmail.com",
    name: "Elena Rostova",
    username: "elena_fit",
    avatar_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    role: "trainer",
    beta_tester: true,
    is_suspended: false,
    subscription_tier: "lifetime",
    fitness_level: "expert",
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "usr_alex_05",
    user_id: "usr_alex_05",
    email: "alex.athletic@gmail.com",
    name: "Alex Rivera",
    username: "alex_hybrid",
    avatar_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
    role: "user",
    beta_tester: true,
    is_suspended: false,
    subscription_tier: "elite",
    fitness_level: "intermediate",
    created_at: new Date(Date.now() - 18 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "usr_david_06",
    user_id: "usr_david_06",
    email: "david.powerlift@gmail.com",
    name: "David Chen",
    username: "dchen_weights",
    avatar_url: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80",
    role: "user",
    beta_tester: false,
    is_suspended: false,
    subscription_tier: "pro",
    fitness_level: "intermediate",
    created_at: new Date(Date.now() - 12 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "usr_priya_07",
    user_id: "usr_priya_07",
    email: "priya.sharma@gmail.com",
    name: "Priya Sharma",
    username: "priya_yoga",
    avatar_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    role: "user",
    beta_tester: true,
    is_suspended: false,
    subscription_tier: "vip",
    fitness_level: "intermediate",
    created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "usr_liam_08",
    user_id: "usr_liam_08",
    email: "liam.smith@outlook.com",
    name: "Liam O'Connor",
    username: "liam_runner",
    avatar_url: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
    role: "user",
    beta_tester: false,
    is_suspended: false,
    subscription_tier: "free",
    fitness_level: "beginner",
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

/** Load all persisted admin users from localStorage merged with defaults */
export function getStoredAdminUsers(): AdminUser[] {
  if (typeof window === "undefined") return INITIAL_ADMIN_DIRECTORY;
  try {
    const raw = localStorage.getItem(ADMIN_USERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(INITIAL_ADMIN_DIRECTORY));
      return INITIAL_ADMIN_DIRECTORY;
    }
    const parsed: AdminUser[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(INITIAL_ADMIN_DIRECTORY));
      return INITIAL_ADMIN_DIRECTORY;
    }

    // Merge: prioritize custom stored edits while guaranteeing initial core directory exists
    const usersMap = new Map<string, AdminUser>();
    
    // First, seed with initial directory
    INITIAL_ADMIN_DIRECTORY.forEach((u) => {
      const key = u.email ? u.email.toLowerCase() : u.user_id;
      usersMap.set(key, { ...u });
    });

    // Second, overlay all persisted user records and edits
    parsed.forEach((u) => {
      const emailKey = u.email ? u.email.toLowerCase() : null;
      const idKey = u.user_id;
      
      const existing = (emailKey ? usersMap.get(emailKey) : null) || usersMap.get(idKey);
      const merged: AdminUser = {
        ...existing,
        ...u,
        role: u.role || existing?.role || "user",
        subscription_tier: u.subscription_tier || existing?.subscription_tier || "free",
        beta_tester: u.beta_tester !== undefined ? u.beta_tester : (existing?.beta_tester ?? false),
        is_suspended: u.is_suspended !== undefined ? u.is_suspended : (existing?.is_suspended ?? false),
      };

      if (emailKey) usersMap.set(emailKey, merged);
      usersMap.set(idKey, merged);
    });

    // Deduplicate by user_id
    const dedupedMap = new Map<string, AdminUser>();
    usersMap.forEach((u) => {
      if (u.user_id) {
        dedupedMap.set(u.user_id, u);
      }
    });

    return Array.from(dedupedMap.values());
  } catch (err) {
    console.warn("[Admin Storage] Error parsing admin users:", err);
    return INITIAL_ADMIN_DIRECTORY;
  }
}

/** Save updated users list to persistent localStorage */
export function saveStoredAdminUsers(users: AdminUser[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(users));
  } catch (err) {
    console.warn("[Admin Storage] Error saving admin users:", err);
  }
}

/** Update a single user in local storage and notify listeners */
export function persistAdminUserUpdate(updatedUser: AdminUser): AdminUser[] {
  const current = getStoredAdminUsers();
  const targetEmail = updatedUser.email?.toLowerCase();
  const targetUserId = String(updatedUser.user_id);
  const targetId = updatedUser.id ? String(updatedUser.id) : null;

  const index = current.findIndex((u) => {
    if (String(u.user_id) === targetUserId) return true;
    if (targetId && String(u.id) === targetId) return true;
    if (targetEmail && u.email && u.email.toLowerCase() === targetEmail) return true;
    return false;
  });

  let nextUsers: AdminUser[];
  if (index >= 0) {
    nextUsers = [...current];
    nextUsers[index] = {
      ...nextUsers[index],
      ...updatedUser,
      updated_at: new Date().toISOString(),
    };
  } else {
    nextUsers = [{ ...updatedUser, updated_at: new Date().toISOString() }, ...current];
  }

  saveStoredAdminUsers(nextUsers);

  // If the edited user is currently logged in or super_admin, sync session and permissions
  try {
    if (typeof window !== "undefined") {
      const activeUserStr = localStorage.getItem("fitfusion_user_profile");
      if (activeUserStr) {
        const activeProfile = JSON.parse(activeUserStr);
        const isActive =
          activeProfile.id === updatedUser.user_id ||
          activeProfile.user_id === updatedUser.user_id ||
          (targetEmail && activeProfile.email?.toLowerCase() === targetEmail);

        if (isActive) {
          localStorage.setItem(
            "fitfusion_user_profile",
            JSON.stringify({
              ...activeProfile,
              role: updatedUser.role,
              subscription_tier: updatedUser.subscription_tier,
              beta_tester: updatedUser.beta_tester,
              is_suspended: updatedUser.is_suspended,
            })
          );
        }
      }

      // If assigned super_admin or admin, ensure global overrides are enabled
      if (
        updatedUser.role === "super_admin" ||
        targetEmail === "crepychat@gmail.com"
      ) {
        localStorage.setItem("fitfusion_dev_admin_override", "true");
        sessionStorage.setItem("fitfusion_dev_admin_override", "true");
      }

      window.dispatchEvent(
        new CustomEvent("fitfusion-profile-updated", {
          detail: { user: updatedUser },
        })
      );
    }
  } catch (syncErr) {
    console.warn("[Admin Storage] Session sync notice:", syncErr);
  }

  return nextUsers;
}

/** Add a newly invited or created user */
export function persistNewAdminUser(newUser: AdminUser): AdminUser[] {
  const current = getStoredAdminUsers();
  const next = [
    newUser,
    ...current.filter(
      (u) =>
        u.user_id !== newUser.user_id &&
        (!newUser.email || !u.email || u.email.toLowerCase() !== newUser.email.toLowerCase())
    ),
  ];
  saveStoredAdminUsers(next);
  return next;
}

/** Reset admin directory back to pristine defaults */
export function resetAdminDirectoryToDefault(): AdminUser[] {
  if (typeof window !== "undefined") {
    localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(INITIAL_ADMIN_DIRECTORY));
  }
  return INITIAL_ADMIN_DIRECTORY;
}

/** Add 5 dynamic sample beta & athlete accounts */
export function seedSampleBetaAthletes(): AdminUser[] {
  const current = getStoredAdminUsers();
  const demoSeed: AdminUser[] = [
    {
      id: `usr_demo_${Date.now()}_1`,
      user_id: `usr_demo_${Date.now()}_1`,
      email: `tariq.sprint_${Math.floor(Math.random() * 1000)}@fitfusion.app`,
      name: "Tariq Al-Mansoor",
      username: "tariq_sprinter",
      avatar_url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
      role: "user",
      beta_tester: true,
      is_suspended: false,
      subscription_tier: "elite",
      fitness_level: "advanced",
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: `usr_demo_${Date.now()}_2`,
      user_id: `usr_demo_${Date.now()}_2`,
      email: `chloe.gymnast_${Math.floor(Math.random() * 1000)}@fitfusion.app`,
      name: "Chloe Dubois",
      username: "chloe_mobility",
      avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      role: "coach",
      beta_tester: true,
      is_suspended: false,
      subscription_tier: "vip",
      fitness_level: "expert",
      created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: `usr_demo_${Date.now()}_3`,
      user_id: `usr_demo_${Date.now()}_3`,
      email: `kai.endurance_${Math.floor(Math.random() * 1000)}@fitfusion.app`,
      name: "Kai Tanaka",
      username: "kai_triathlon",
      avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      role: "user",
      beta_tester: true,
      is_suspended: false,
      subscription_tier: "pro",
      fitness_level: "advanced",
      created_at: new Date(Date.now() - 14 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];

  const merged = [...demoSeed, ...current];
  saveStoredAdminUsers(merged);
  return merged;
}
