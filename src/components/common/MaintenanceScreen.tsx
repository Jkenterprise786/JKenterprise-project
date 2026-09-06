import React, { useState } from "react";
import { motion } from "framer-motion";
import { Wrench, Shield, Clock, AlertTriangle, ArrowRight, Lock, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface MaintenanceScreenProps {
  headline?: string;
  message?: string;
  eta?: string;
  onAdminBypass?: () => void;
}

export function MaintenanceScreen({
  headline = "Scheduled System Maintenance",
  message = "We are currently deploying performance enhancements and infrastructure updates. We will be back online shortly.",
  eta = "Expected completion: 15 minutes",
  onAdminBypass,
}: MaintenanceScreenProps) {
  const [showBypassModal, setShowBypassModal] = useState(false);
  const [passphrase, setPassphrase] = useState("");

  const handleBypass = (e: React.FormEvent) => {
    e.preventDefault();
    if (passphrase.trim().toLowerCase() === "crepychat" || passphrase.trim() === "fitfusion2026") {
      sessionStorage.setItem("fitfusion_dev_admin_override", "true");
      toast.success("Administrator Bypass Granted");
      if (onAdminBypass) {
        onAdminBypass();
      } else {
        window.location.href = "/admin";
      }
    } else {
      toast.error("Invalid Administrative Key");
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-gradient-to-b from-background via-background/95 to-slate-950/20 text-foreground relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-primary/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 right-10 w-[400px] h-[250px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative max-w-lg w-full p-8 md:p-10 rounded-3xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-2xl shadow-2xl text-center space-y-6"
      >
        {/* Animated Badge Icon */}
        <div className="relative mx-auto w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-500/20 via-primary/20 to-accent/20 border border-amber-500/30 flex items-center justify-center shadow-inner">
          <Wrench className="w-10 h-10 text-amber-500 animate-spin-slow" />
          <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500"></span>
          </span>
        </div>

        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
          <AlertTriangle className="w-3.5 h-3.5" />
          Scheduled Cloud Upgrade
        </div>

        {/* Content */}
        <div className="space-y-3">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            {headline}
          </h1>
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
            {message}
          </p>
        </div>

        {/* ETA card */}
        <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 flex items-center justify-center gap-2.5 text-xs md:text-sm font-medium text-foreground">
          <Clock className="w-4 h-4 text-primary" />
          <span>{eta}</span>
        </div>

        {/* Super Admin Access Toggle */}
        <div className="pt-4 border-t border-border/40 flex flex-col items-center gap-3">
          {!showBypassModal ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowBypassModal(true)}
              className="text-xs text-muted-foreground hover:text-foreground gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              Staff & Super Admin Login
            </Button>
          ) : (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              onSubmit={handleBypass}
              className="w-full space-y-2 pt-2"
            >
              <div className="flex gap-2">
                <Input
                  type="password"
                  placeholder="Master Admin Key…"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  className="text-xs bg-background/80"
                  autoFocus
                />
                <Button type="submit" size="sm" className="gap-1 text-xs shrink-0">
                  <KeyRound className="w-3.5 h-3.5" />
                  Unlock
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Super Admins can bypass maintenance to access the Control Center.
              </p>
            </motion.form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
