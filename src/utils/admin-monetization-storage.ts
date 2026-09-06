import { logAdminAction } from "./admin-audit-storage";

export interface TierConfig {
  id: "free" | "pro" | "elite" | "vip" | "lifetime";
  name: string;
  badgeColor: string;
  monthlyPriceUsd: number;
  annualPriceUsd: number;
  aiCreditsPerDay: number;
  biomechanicsAuditsPerDay: number;
  offlineDownloadsAllowed: boolean;
  coachOneOnOneAccess: boolean;
  prioritySupport: boolean;
  isActive: boolean;
}

export interface PromoCode {
  id: string;
  code: string;
  discountPercent: number;
  tierGrant?: "pro" | "elite" | "vip" | "lifetime";
  durationMonths: number; // 0 = lifetime/forever
  maxRedemptions: number;
  timesRedeemed: number;
  isActive: boolean;
  expiresAt: string;
  createdAt: string;
}

const TIERS_STORAGE_KEY = "fitfusion_admin_tiers_v1";
const PROMOS_STORAGE_KEY = "fitfusion_admin_promos_v1";

export const DEFAULT_TIER_CONFIGS: TierConfig[] = [
  {
    id: "free",
    name: "Free Athlete",
    badgeColor: "bg-slate-500",
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    aiCreditsPerDay: 5,
    biomechanicsAuditsPerDay: 1,
    offlineDownloadsAllowed: false,
    coachOneOnOneAccess: false,
    prioritySupport: false,
    isActive: true,
  },
  {
    id: "pro",
    name: "Pro Hypertrophy",
    badgeColor: "bg-blue-600",
    monthlyPriceUsd: 14.99,
    annualPriceUsd: 129.99,
    aiCreditsPerDay: 50,
    biomechanicsAuditsPerDay: 10,
    offlineDownloadsAllowed: true,
    coachOneOnOneAccess: false,
    prioritySupport: false,
    isActive: true,
  },
  {
    id: "elite",
    name: "Elite Performance",
    badgeColor: "bg-gradient-to-r from-amber-500 to-orange-500",
    monthlyPriceUsd: 29.99,
    annualPriceUsd: 249.99,
    aiCreditsPerDay: 250,
    biomechanicsAuditsPerDay: 50,
    offlineDownloadsAllowed: true,
    coachOneOnOneAccess: true,
    prioritySupport: true,
    isActive: true,
  },
  {
    id: "vip",
    name: "VIP Olympian",
    badgeColor: "bg-gradient-to-r from-violet-600 to-pink-500",
    monthlyPriceUsd: 59.99,
    annualPriceUsd: 499.99,
    aiCreditsPerDay: 9999,
    biomechanicsAuditsPerDay: 9999,
    offlineDownloadsAllowed: true,
    coachOneOnOneAccess: true,
    prioritySupport: true,
    isActive: true,
  },
  {
    id: "lifetime",
    name: "Lifetime Founder",
    badgeColor: "bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500",
    monthlyPriceUsd: 0,
    annualPriceUsd: 699.0,
    aiCreditsPerDay: 9999,
    biomechanicsAuditsPerDay: 9999,
    offlineDownloadsAllowed: true,
    coachOneOnOneAccess: true,
    prioritySupport: true,
    isActive: true,
  },
];

export const DEFAULT_PROMOS: PromoCode[] = [
  {
    id: "promo_01",
    code: "FITFOUNDER100",
    discountPercent: 100,
    tierGrant: "elite",
    durationMonths: 12,
    maxRedemptions: 50,
    timesRedeemed: 14,
    isActive: true,
    expiresAt: new Date(Date.now() + 180 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: "promo_02",
    code: "BETAHERO50",
    discountPercent: 50,
    tierGrant: "pro",
    durationMonths: 6,
    maxRedemptions: 200,
    timesRedeemed: 67,
    isActive: true,
    expiresAt: new Date(Date.now() + 90 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
  },
  {
    id: "promo_03",
    code: "OLYMPIANVIP",
    discountPercent: 100,
    tierGrant: "vip",
    durationMonths: 3,
    maxRedemptions: 20,
    timesRedeemed: 5,
    isActive: true,
    expiresAt: new Date(Date.now() + 60 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
];

export function getStoredTierConfigs(): TierConfig[] {
  try {
    const raw = localStorage.getItem(TIERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(TIERS_STORAGE_KEY, JSON.stringify(DEFAULT_TIER_CONFIGS));
      return DEFAULT_TIER_CONFIGS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_TIER_CONFIGS;
  } catch {
    return DEFAULT_TIER_CONFIGS;
  }
}

export function saveStoredTierConfigs(tiers: TierConfig[]): void {
  try {
    localStorage.setItem(TIERS_STORAGE_KEY, JSON.stringify(tiers));
    logAdminAction(
      "SUBSCRIPTION_TIERS_UPDATED",
      `Saved ${tiers.length} plan configurations.`,
      "monetization",
      "info"
    );
  } catch (err) {
    console.warn("Failed to save tier configs:", err);
  }
}

export function getStoredPromos(): PromoCode[] {
  try {
    const raw = localStorage.getItem(PROMOS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PROMOS_STORAGE_KEY, JSON.stringify(DEFAULT_PROMOS));
      return DEFAULT_PROMOS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_PROMOS;
  } catch {
    return DEFAULT_PROMOS;
  }
}

export function saveStoredPromos(promos: PromoCode[]): void {
  try {
    localStorage.setItem(PROMOS_STORAGE_KEY, JSON.stringify(promos));
  } catch (err) {
    console.warn("Failed to save promo codes:", err);
  }
}
