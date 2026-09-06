import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CreditCard,
  DollarSign,
  Gift,
  Tag,
  Copy,
  Plus,
  Trash2,
  Check,
  CheckCircle2,
  TrendingUp,
  Percent,
  Calendar,
  Sparkles,
  Award,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  TierConfig,
  PromoCode,
  getStoredTierConfigs,
  saveStoredTierConfigs,
  getStoredPromos,
  saveStoredPromos,
} from "@/utils/admin-monetization-storage";
import { logAdminAction } from "@/utils/admin-audit-storage";

export const MonetizationManager: React.FC = () => {
  const [tiers, setTiers] = useState<TierConfig[]>(getStoredTierConfigs);
  const [promos, setPromos] = useState<PromoCode[]>(getStoredPromos);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // New promo form state
  const [showAddPromo, setShowAddPromo] = useState(false);
  const [newPromoCode, setNewPromoCode] = useState("");
  const [newDiscountPercent, setNewDiscountPercent] = useState(100);
  const [newTierGrant, setNewTierGrant] = useState<PromoCode["tierGrant"]>("elite");
  const [newMaxRedemptions, setNewMaxRedemptions] = useState(25);
  const [newDurationMonths, setNewDurationMonths] = useState(12);

  const handleUpdateTier = (id: string, partial: Partial<TierConfig>) => {
    const updated = tiers.map((t) => (t.id === id ? { ...t, ...partial } : t));
    setTiers(updated);
    saveStoredTierConfigs(updated);
    toast.success("Subscription tier parameters saved");
  };

  const handleCreatePromo = () => {
    if (!newPromoCode.trim()) {
      toast.error("Please provide a promo code string");
      return;
    }

    const created: PromoCode = {
      id: `promo_${Date.now()}`,
      code: newPromoCode.trim().toUpperCase(),
      discountPercent: Number(newDiscountPercent) || 100,
      tierGrant: newTierGrant,
      durationMonths: Number(newDurationMonths) || 12,
      maxRedemptions: Number(newMaxRedemptions) || 50,
      timesRedeemed: 0,
      isActive: true,
      expiresAt: new Date(Date.now() + 180 * 86400000).toISOString(),
      createdAt: new Date().toISOString(),
    };

    const updated = [created, ...promos];
    setPromos(updated);
    saveStoredPromos(updated);
    logAdminAction("PROMO_CODE_CREATED", `Code: ${created.code} (${created.discountPercent}% OFF)`, "monetization", "info");
    toast.success(`Published promotional voucher: ${created.code}`);

    setNewPromoCode("");
    setShowAddPromo(false);
  };

  const handleTogglePromoActive = (id: string) => {
    const updated = promos.map((p) => (p.id === id ? { ...p, isActive: !p.isActive } : p));
    setPromos(updated);
    saveStoredPromos(updated);
    toast.success("Promo status updated");
  };

  const handleDeletePromo = (id: string, code: string) => {
    const updated = promos.filter((p) => p.id !== id);
    setPromos(updated);
    saveStoredPromos(updated);
    logAdminAction("PROMO_CODE_DELETED", `Revoked code: ${code}`, "monetization", "warning");
    toast.success(`Promo code "${code}" deleted`);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Copied "${code}" to clipboard!`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-600 to-cyan-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/25">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Monetization, Pricing & Promo Engine
              <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-none text-[10px]">
                Stripe & VIP Gate
              </Badge>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure subscription tier pricing, AI query allowances, and generate discount vouchers.
            </p>
          </div>
        </div>

        <Button
          onClick={() => setShowAddPromo(true)}
          className="rounded-2xl text-xs font-bold bg-primary text-primary-foreground shadow-md self-start sm:self-center"
        >
          <Plus className="w-3.5 h-3.5 mr-1" />
          Generate Promo Voucher
        </Button>
      </div>

      {/* Subscription Tiers Architect */}
      <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-lg space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/50 dark:border-slate-800/50">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-500" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Subscription Plans & Feature Entitlements ({tiers.length} Tiers)
            </h4>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className="p-4 rounded-3xl bg-white/60 dark:bg-slate-800/60 border border-white/40 dark:border-white/10 shadow-sm space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${tier.badgeColor}`} />
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                      {tier.name}
                    </h5>
                  </div>
                  <Badge variant="outline" className="font-mono text-[10px] uppercase">
                    {tier.id}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="text-[10px] text-slate-400 font-semibold">Monthly ($)</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={tier.monthlyPriceUsd}
                      onChange={(e) =>
                        handleUpdateTier(tier.id, { monthlyPriceUsd: Number(e.target.value) })
                      }
                      className="h-8 text-xs rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-semibold">Annual ($)</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={tier.annualPriceUsd}
                      onChange={(e) =>
                        handleUpdateTier(tier.id, { annualPriceUsd: Number(e.target.value) })
                      }
                      className="h-8 text-xs rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 text-xs border-t border-slate-200/50 dark:border-slate-700/50">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300 text-[11px]">
                      Daily AI Copilot Limit:
                    </span>
                    <Input
                      type="number"
                      value={tier.aiCreditsPerDay}
                      onChange={(e) =>
                        handleUpdateTier(tier.id, { aiCreditsPerDay: Number(e.target.value) })
                      }
                      className="h-7 w-20 text-xs rounded-lg text-right font-mono"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300 text-[11px]">
                      Biomechanics Audits / Day:
                    </span>
                    <Input
                      type="number"
                      value={tier.biomechanicsAuditsPerDay}
                      onChange={(e) =>
                        handleUpdateTier(tier.id, {
                          biomechanicsAuditsPerDay: Number(e.target.value),
                        })
                      }
                      className="h-7 w-20 text-xs rounded-lg text-right font-mono"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-600 dark:text-slate-300 text-[11px]">
                      Offline Downloads:
                    </span>
                    <Switch
                      checked={tier.offlineDownloadsAllowed}
                      onCheckedChange={(checked) =>
                        handleUpdateTier(tier.id, { offlineDownloadsAllowed: checked })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300 text-[11px]">
                      1-on-1 Coach Access:
                    </span>
                    <Switch
                      checked={tier.coachOneOnOneAccess}
                      onCheckedChange={(checked) =>
                        handleUpdateTier(tier.id, { coachOneOnOneAccess: checked })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  size="sm"
                  onClick={() => toast.success(`Configuration for ${tier.name} persisted!`)}
                  className="w-full rounded-xl text-xs h-8 bg-slate-900 dark:bg-slate-700 text-white font-semibold"
                >
                  Save Tier Rule
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Promotional Vouchers Hub */}
      <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-lg space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/50 dark:border-slate-800/50">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-emerald-500" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Redeemable Promo Codes & Founder Vouchers ({promos.length})
            </h4>
          </div>
        </div>

        {/* Add Promo Modal/Collapse */}
        <AnimatePresence>
          {showAddPromo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="p-4 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-primary/30 space-y-3"
            >
              <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                Issue New Promo Voucher
              </h5>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Input
                  value={newPromoCode}
                  onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. FITFREE100)"
                  className="rounded-xl text-xs font-mono font-bold"
                />

                <Input
                  type="number"
                  value={newDiscountPercent}
                  onChange={(e) => setNewDiscountPercent(Number(e.target.value))}
                  placeholder="Discount % (100 = Free)"
                  className="rounded-xl text-xs"
                />

                <select
                  value={newTierGrant}
                  onChange={(e) => setNewTierGrant(e.target.value as any)}
                  className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                >
                  <option value="pro">Grant Pro Tier</option>
                  <option value="elite">Grant Elite Tier</option>
                  <option value="vip">Grant VIP Tier</option>
                  <option value="lifetime">Grant Lifetime Founder</option>
                </select>

                <Input
                  type="number"
                  value={newMaxRedemptions}
                  onChange={(e) => setNewMaxRedemptions(Number(e.target.value))}
                  placeholder="Max Claims (e.g. 50)"
                  className="rounded-xl text-xs"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddPromo(false)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleCreatePromo}
                  className="rounded-xl text-xs bg-primary text-primary-foreground font-bold"
                >
                  Create & Activate Voucher
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Promo Codes Table */}
        <div className="space-y-2.5">
          {promos.map((promo) => (
            <div
              key={promo.id}
              className="p-3.5 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/30 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <Tag className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                      {promo.code}
                    </span>
                    <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] border-none font-bold">
                      {promo.discountPercent}% OFF
                    </Badge>
                    <Badge variant="outline" className="text-[10px] uppercase font-mono">
                      {promo.tierGrant} Tier
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Redeemed: {promo.timesRedeemed} / {promo.maxRedemptions} · Duration: {promo.durationMonths} Months
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopyCode(promo.code)}
                  className="rounded-xl text-xs h-8 text-primary"
                >
                  {copiedCode === promo.code ? (
                    <Check className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 mr-1" />
                  )}
                  Copy
                </Button>

                <Switch
                  checked={promo.isActive}
                  onCheckedChange={() => handleTogglePromoActive(promo.id)}
                />

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeletePromo(promo.id, promo.code)}
                  className="h-8 w-8 p-0 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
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
