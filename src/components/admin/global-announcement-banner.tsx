import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Info, AlertTriangle, ShieldAlert, X, Radio, ArrowRight, Sparkles } from "lucide-react";
import { useAdminSync } from "@/hooks/use-admin-sync";
import { useRemoteConfig } from "@/hooks/useRemoteConfig";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export function GlobalAnnouncementBanner() {
  const { activeAnnouncements, dismissAnnouncement } = useAdminSync();
  const { siteContent } = useRemoteConfig();
  const [cmsBannerDismissed, setCmsBannerDismissed] = useState(false);

  const cmsBanner = siteContent?.announcement_banner;
  const showCmsBanner =
    !cmsBannerDismissed &&
    cmsBanner &&
    cmsBanner.active &&
    Boolean(cmsBanner.text);

  if (activeAnnouncements.length === 0 && !showCmsBanner) return null;

  return (
    <div className="w-full relative z-40 flex flex-col gap-1">
      <AnimatePresence>
        {/* Dynamic CMS Banner */}
        {showCmsBanner && (
          <motion.div
            key="cms-top-banner"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="w-full border-b border-primary/30 bg-gradient-to-r from-primary/15 via-accent/15 to-primary/10 backdrop-blur-md px-4 py-2 text-xs shadow-xs"
          >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-primary shrink-0 animate-pulse" />
                <span className="font-semibold text-foreground truncate">
                  {cmsBanner.text}
                </span>
                {cmsBanner.action_label && cmsBanner.action_url && (
                  <Link
                    to={cmsBanner.action_url}
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline ml-2 underline-offset-2 shrink-0"
                  >
                    <span>{cmsBanner.action_label}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                )}
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCmsBannerDismissed(true)}
                className="h-5 w-5 rounded-full text-foreground/70 hover:text-foreground hover:bg-black/10 dark:hover:bg-white/10 flex-shrink-0"
                aria-label="Dismiss banner"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Database Announcements */}
        {activeAnnouncements.map((ann) => {
          const isCritical = ann.type === "critical";
          const isWarning = ann.type === "warning";

          const bgClass = isCritical
            ? "bg-red-500/15 dark:bg-red-950/40 border-red-500/30 text-red-700 dark:text-red-200"
            : isWarning
            ? "bg-amber-500/15 dark:bg-amber-950/40 border-amber-500/30 text-amber-800 dark:text-amber-200"
            : "bg-primary/10 dark:bg-primary/20 border-primary/25 text-primary-foreground dark:text-primary-foreground";

          const iconColor = isCritical
            ? "text-red-500"
            : isWarning
            ? "text-amber-500"
            : "text-primary";

          return (
            <motion.div
              key={ann.id}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className={`w-full border-b backdrop-blur-md px-4 py-2.5 transition-all shadow-sm ${bgClass}`}
            >
              <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <span className="flex-shrink-0">
                    {isCritical ? (
                      <ShieldAlert className={`w-4 h-4 ${iconColor}`} />
                    ) : isWarning ? (
                      <AlertTriangle className={`w-4 h-4 ${iconColor}`} />
                    ) : (
                      <Radio className={`w-4 h-4 animate-pulse ${iconColor}`} />
                    )}
                  </span>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 truncate">
                    <span className="font-semibold text-xs uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 border border-current/10">
                      {ann.type}
                    </span>
                    <strong className="font-medium text-foreground">{ann.title}:</strong>
                    <span className="text-foreground/90 font-normal">{ann.message}</span>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => dismissAnnouncement(ann.id)}
                  className="h-6 w-6 rounded-full text-foreground/70 hover:text-foreground hover:bg-black/10 dark:hover:bg-white/10 flex-shrink-0"
                  aria-label="Dismiss announcement"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
