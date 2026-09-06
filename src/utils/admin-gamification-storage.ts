import { logAdminAction } from "./admin-audit-storage";

export interface GamificationSettings {
  globalXpMultiplier: number;
  doubleXpActive: boolean;
  doubleXpExpiresAt: string | null;
  streakGraceDays: number;
  dailyXpCap: number;
  antiCheatFlagThresholdCal: number;
  levelCurveExponent: number;
}

export interface CustomBadge {
  id: string;
  name: string;
  description: string;
  category: "strength" | "endurance" | "consistency" | "beta" | "special";
  iconName: string;
  color: string;
  xpBounty: number;
  unlockedCount: number;
  isSecret: boolean;
  createdAt: string;
}

const GAMIFICATION_SETTINGS_KEY = "fitfusion_admin_gamification_v1";
const CUSTOM_BADGES_KEY = "fitfusion_admin_badges_v1";

const DEFAULT_GAMIFICATION: GamificationSettings = {
  globalXpMultiplier: 1.5,
  doubleXpActive: false,
  doubleXpExpiresAt: null,
  streakGraceDays: 2,
  dailyXpCap: 5000,
  antiCheatFlagThresholdCal: 4500,
  levelCurveExponent: 1.25,
};

const DEFAULT_BADGES: CustomBadge[] = [
  {
    id: "badge_01",
    name: "Titan Centurion",
    description: "Logged over 100 metric tons of aggregate barbell volume in 30 days.",
    category: "strength",
    iconName: "Dumbbell",
    color: "from-amber-500 to-orange-600",
    xpBounty: 1200,
    unlockedCount: 42,
    isSecret: false,
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: "badge_02",
    name: "Iron Rhythm",
    description: "Maintained an unbroken 60-day workout streak without freeze usage.",
    category: "consistency",
    iconName: "Flame",
    color: "from-rose-500 to-red-600",
    xpBounty: 2500,
    unlockedCount: 19,
    isSecret: false,
    createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
  },
  {
    id: "badge_03",
    name: "Biomechanics Vanguard",
    description: "Executed 50 real-time Gemini AI form checks with 90%+ pose fidelity.",
    category: "beta",
    iconName: "Brain",
    color: "from-violet-500 to-indigo-600",
    xpBounty: 1800,
    unlockedCount: 78,
    isSecret: false,
    createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
  },
  {
    id: "badge_04",
    name: "Metabolic Phantom",
    description: "Completed a 45-minute HIIT interval block with zone-5 heart rate pacing.",
    category: "endurance",
    iconName: "Zap",
    color: "from-emerald-500 to-teal-600",
    xpBounty: 950,
    unlockedCount: 112,
    isSecret: false,
    createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
  },
];

export function getStoredGamification(): GamificationSettings {
  try {
    const raw = localStorage.getItem(GAMIFICATION_SETTINGS_KEY);
    if (!raw) return DEFAULT_GAMIFICATION;
    return { ...DEFAULT_GAMIFICATION, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_GAMIFICATION;
  }
}

export function saveStoredGamification(settings: GamificationSettings): void {
  try {
    localStorage.setItem(GAMIFICATION_SETTINGS_KEY, JSON.stringify(settings));
    logAdminAction(
      "GAMIFICATION_RULES_UPDATED",
      `Multiplier: ${settings.globalXpMultiplier}x, Double XP: ${settings.doubleXpActive ? "ON" : "OFF"}, Streak Grace: ${settings.streakGraceDays}d`,
      "system",
      "info"
    );
  } catch (err) {
    console.warn("Failed to save gamification settings:", err);
  }
}

export function getStoredBadges(): CustomBadge[] {
  try {
    const raw = localStorage.getItem(CUSTOM_BADGES_KEY);
    if (!raw) {
      localStorage.setItem(CUSTOM_BADGES_KEY, JSON.stringify(DEFAULT_BADGES));
      return DEFAULT_BADGES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_BADGES;
  } catch {
    return DEFAULT_BADGES;
  }
}

export function saveStoredBadges(badges: CustomBadge[]): void {
  try {
    localStorage.setItem(CUSTOM_BADGES_KEY, JSON.stringify(badges));
  } catch (err) {
    console.warn("Failed to save badges:", err);
  }
}
