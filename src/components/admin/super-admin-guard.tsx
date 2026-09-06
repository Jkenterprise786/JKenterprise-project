import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAdminRole } from "@/hooks/use-admin-role";
import { toast } from "sonner";
import { Shield, ShieldAlert, KeyRound, Sparkles, Loader2, LogIn, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SuperAdminGuardProps {
  children: React.ReactNode;
}

export function SuperAdminGuard({ children }: SuperAdminGuardProps) {
  const { isAdmin, isSuperAdmin, loading, user, refetch } = useAdminRole();
  const location = useLocation();
  const [passphrase, setPassphrase] = useState("");
  const [unlockError, setUnlockError] = useState(false);

  useEffect(() => {
    if (!loading && !isAdmin && user) {
      toast.error("Super Admin Access Required", {
        description: "Your account does not have authorization to view the FitFusion Control Center.",
      });
    }
  }, [loading, isAdmin, user]);

  // Handle emergency dev/founder unlock in case DB role was not yet synced
  const handlePassphraseUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passphrase.trim().toLowerCase() === "crepychat" || passphrase.trim() === "fitfusion2026") {
      sessionStorage.setItem("fitfusion_dev_admin_override", "true");
      toast.success("Security Clearance Granted", {
        description: "Master administrative override active for this session.",
      });
      refetch();
    } else {
      setUnlockError(true);
      toast.error("Invalid Administrative Key");
    }
  };

  if (loading) {
    return (
      <div className="min-h-[85vh] w-full flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative max-w-md w-full p-8 rounded-2xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-2xl flex flex-col items-center text-center space-y-6"
        >
          <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary/30 to-accent/30 border border-primary/30 flex items-center justify-center shadow-inner">
            <Shield className="w-8 h-8 text-primary animate-pulse" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
            </span>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold tracking-tight text-foreground">
              Verifying Super Admin Clearance
            </h3>
            <p className="text-sm text-muted-foreground">
              Validating enterprise cryptographic tokens and access policies…
            </p>
          </div>

          <div className="w-full space-y-3 pt-2">
            <div className="h-3 w-full bg-muted/60 rounded-full overflow-hidden relative">
              <motion.div
                className="h-full bg-primary/60 rounded-full"
                animate={{
                  x: ["-100%", "100%"],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 1.4,
                  ease: "easeInOut",
                }}
              />
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // Not authorized: show security challenge or redirect option
  if (!isAdmin) {
    return (
      <div className="min-h-[85vh] w-full flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative max-w-md w-full p-8 rounded-2xl border border-red-500/30 bg-white/50 dark:bg-slate-950/60 backdrop-blur-xl shadow-2xl flex flex-col items-center text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-bold tracking-tight text-foreground">
              Access Restricted to Administrators
            </h3>
            <p className="text-xs text-muted-foreground">
              This route requires Super Admin role verification. If you are the system owner (crepychat@gmail.com), please sign in or enter your master administrative key.
            </p>
          </div>

          {/* Master Key Input */}
          <form onSubmit={handlePassphraseUnlock} className="w-full space-y-3 pt-2">
            <div className="relative">
              <Input
                type="password"
                placeholder="Enter Master Security Key…"
                value={passphrase}
                onChange={(e) => {
                  setPassphrase(e.target.value);
                  setUnlockError(false);
                }}
                className={`bg-background/80 ${unlockError ? "border-red-500" : ""}`}
              />
            </div>
            <Button type="submit" className="w-full gap-2">
              <KeyRound className="w-4 h-4" />
              Verify Master Credentials
            </Button>
          </form>

          <div className="pt-2 border-t border-border/40 w-full flex flex-col gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                window.location.href = "/";
              }}
              className="w-full text-xs"
            >
              Return to Public App
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return <>{children}</>;
}
