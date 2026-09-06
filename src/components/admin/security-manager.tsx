import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  Key,
  AlertTriangle,
  FileDown,
  Trash2,
  RefreshCw,
  Search,
  Filter,
  Eye,
  UserX,
  Radio,
  Sliders,
  CheckCircle2,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  AuditLogEntry,
  SecuritySettings,
  getStoredAuditLogs,
  getStoredSecuritySettings,
  saveStoredSecuritySettings,
  logAdminAction,
  clearAuditLogs,
} from "@/utils/admin-audit-storage";

export const SecurityManager: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [settings, setSettings] = useState<SecuritySettings>(getStoredSecuritySettings);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [inspectLog, setInspectLog] = useState<AuditLogEntry | null>(null);

  const loadData = () => {
    setLogs(getStoredAuditLogs());
    setSettings(getStoredSecuritySettings());
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateSettings = (partial: Partial<SecuritySettings>) => {
    const updated = { ...settings, ...partial };
    setSettings(updated);
    saveStoredSecuritySettings(updated);
    loadData();
    toast.success("Security configuration synchronized");
  };

  const handleToggleLockdown = () => {
    const nextState = !settings.lockdownMode;
    handleUpdateSettings({ lockdownMode: nextState });
    if (nextState) {
      toast.error("EMERGENCY LOCKDOWN ACTIVATED! Non-admin access restricted.", {
        duration: 5000,
      });
    } else {
      toast.success("Emergency lockdown deactivated. Normal traffic restored.");
    }
  };

  const handleRevokeAllSessions = () => {
    logAdminAction(
      "SESSIONS_MASS_REVOKED",
      "Revoked all non-admin JWTs and flushed active refresh tokens.",
      "security",
      "critical"
    );
    loadData();
    toast.success("Mass Session Revocation command issued! Active tokens expired.");
  };

  const handleSimulateSecurityEvent = () => {
    const events = [
      {
        action: "SUSPICIOUS_BRUTE_FORCE_THROTTLED",
        details: "Blocked 14 rapid authentication attempts targeting /api/auth/v1.",
        category: "security" as const,
        severity: "warning" as const,
      },
      {
        action: "CROSS_TENANT_QUERY_PREVENTED",
        details: "RLS policy blocked unauthorized access attempt on profiles schema.",
        category: "security" as const,
        severity: "critical" as const,
      },
      {
        action: "ADMIN_MFA_CHALLENGE_SOLVED",
        details: "Hardware WebAuthn FIDO2 verification passed successfully.",
        category: "security" as const,
        severity: "info" as const,
      },
    ];
    const picked = events[Math.floor(Math.random() * events.length)];
    logAdminAction(picked.action, picked.details, picked.category, picked.severity);
    loadData();
    toast.info(`Generated audit event: ${picked.action}`);
  };

  const handleExportLogs = (format: "json" | "csv") => {
    if (format === "json") {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
      const a = document.createElement("a");
      a.href = dataStr;
      a.download = `fitfusion_security_audit_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    } else {
      const headers = "ID,Timestamp,Actor,Action,Category,Severity,IP,Details\n";
      const rows = logs
        .map(
          (l) =>
            `"${l.id}","${l.timestamp}","${l.actor}","${l.action}","${l.category}","${l.severity}","${l.ipAddress}","${l.details.replace(/"/g, '""')}"`
        )
        .join("\n");
      const blob = new Blob([headers + rows], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fitfusion_security_audit_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
    }
    toast.success(`Exported ${logs.length} audit logs in ${format.toUpperCase()}`);
  };

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      searchQuery === "" ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.actor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.ipAddress.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity = selectedSeverity === "all" || log.severity === selectedSeverity;
    const matchesCategory = selectedCategory === "all" || log.category === selectedCategory;
    return matchesSearch && matchesSeverity && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner Alert if Lockdown Active */}
      {settings.lockdownMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-rose-500/15 border-2 border-rose-500/40 backdrop-blur-xl flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center animate-pulse">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-rose-700 dark:text-rose-300 text-sm">
                SYSTEM DEFENSE LOCKDOWN ENGAGED
              </h4>
              <p className="text-xs text-rose-600 dark:text-rose-400">
                Non-admin token refresh is suspended. Public onboarding and API mutations are paused.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={handleToggleLockdown}
            variant="destructive"
            className="rounded-xl text-xs font-bold"
          >
            Deactivate Lockdown
          </Button>
        </motion.div>
      )}

      {/* Emergency Controls Header Card */}
      <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-500 via-red-600 to-amber-500 text-white flex items-center justify-center shadow-md shadow-rose-500/25">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Security & Access Audit Engine
                <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-none text-[10px]">
                  Zero Trust Master
                </Badge>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tamper-resistant audit trail, brute-force shields, and emergency lockdown controls.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              onClick={handleToggleLockdown}
              className={`rounded-2xl text-xs font-bold transition-all shadow-md ${
                settings.lockdownMode
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/30"
              }`}
            >
              {settings.lockdownMode ? (
                <>
                  <Unlock className="w-3.5 h-3.5 mr-1.5" />
                  Disengage Lockdown
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 mr-1.5" />
                  Emergency Lockdown
                </>
              )}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleRevokeAllSessions}
              className="rounded-2xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600"
            >
              <UserX className="w-3.5 h-3.5 mr-1.5" />
              Revoke Sessions
            </Button>
          </div>
        </div>

        {/* Dynamic Security Toggles Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/30 dark:border-white/10 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Freeze New Signups
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Halt registrations
              </p>
            </div>
            <Switch
              checked={settings.signupsFrozen}
              onCheckedChange={(checked) => handleUpdateSettings({ signupsFrozen: checked })}
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/30 dark:border-white/10 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Force Beta MFA
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Require FIDO/TOTP
              </p>
            </div>
            <Switch
              checked={settings.forceMfaBetaUsers}
              onCheckedChange={(checked) => handleUpdateSettings({ forceMfaBetaUsers: checked })}
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/30 dark:border-white/10 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Admin Bypass Maintenance
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Allow admin portal access
              </p>
            </div>
            <Switch
              checked={settings.maintenanceBypassAdmins}
              onCheckedChange={(checked) =>
                handleUpdateSettings({ maintenanceBypassAdmins: checked })
              }
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/30 dark:border-white/10 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Security Anomaly Alerts
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Real-time toast notifications
              </p>
            </div>
            <Switch
              checked={settings.suspiciousActivityAlerts}
              onCheckedChange={(checked) =>
                handleUpdateSettings({ suspiciousActivityAlerts: checked })
              }
            />
          </div>
        </div>
      </div>

      {/* Audit Log Stream Filter & Explorer */}
      <div className="p-5 rounded-3xl backdrop-blur-2xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-slate-200/50 dark:border-slate-800/50">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Administrative Audit Trail ({filteredLogs.length} Events)
            </h4>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSimulateSecurityEvent}
              className="rounded-xl text-xs border-slate-200 dark:border-slate-800"
            >
              <Radio className="w-3.5 h-3.5 mr-1 text-primary animate-pulse" />
              Simulate Event
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExportLogs("json")}
              className="rounded-xl text-xs border-slate-200 dark:border-slate-800"
            >
              <FileDown className="w-3.5 h-3.5 mr-1" />
              JSON
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExportLogs("csv")}
              className="rounded-xl text-xs border-slate-200 dark:border-slate-800"
            >
              <FileDown className="w-3.5 h-3.5 mr-1" />
              CSV
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadData}
              className="rounded-xl text-xs text-slate-500 hover:text-slate-800"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search action, actor, IP, details..."
              className="pl-9 rounded-xl text-xs bg-white/60 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Severity:</span>
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/60 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Severities</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/60 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Categories</option>
              <option value="security">Security</option>
              <option value="user">User & Roles</option>
              <option value="system">System Core</option>
              <option value="monetization">Monetization</option>
              <option value="content">Content & CMS</option>
            </select>
          </div>
        </div>

        {/* Logs Table / List */}
        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-white/40 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 text-xs">
              No audit logs matched your query.
            </div>
          ) : (
            filteredLogs.map((log) => {
              const badgeVariant =
                log.severity === "critical"
                  ? "destructive"
                  : log.severity === "warning"
                  ? "secondary"
                  : "outline";
              return (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/40 dark:border-white/10 hover:border-primary/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant={badgeVariant}
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 ${
                          log.severity === "critical"
                            ? "bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/30"
                            : log.severity === "warning"
                            ? "bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30"
                            : "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30"
                        }`}
                      >
                        {log.severity}
                      </Badge>
                      <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                        {log.action}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        · {new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                      {log.details}
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <span>Actor: <strong className="text-slate-600 dark:text-slate-300">{log.actor}</strong></span>
                      <span>IP: <code className="font-mono text-[10px]">{log.ipAddress}</code></span>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setInspectLog(log)}
                    className="rounded-xl text-xs h-8 text-primary hover:bg-primary/10 self-end sm:self-center flex-shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5 mr-1" />
                    Inspect
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Inspect Modal Dialog */}
      <AnimatePresence>
        {inspectLog && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setInspectLog(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl backdrop-blur-2xl bg-white dark:bg-slate-900 border border-white/20 dark:border-white/10 p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-primary" />
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    Audit Log Entry Detail
                  </h4>
                </div>
                <Badge className="font-mono text-xs">{inspectLog.severity.toUpperCase()}</Badge>
              </div>

              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <div>
                  <span className="font-semibold text-slate-400">Action:</span>
                  <p className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                    {inspectLog.action}
                  </p>
                </div>
                <div>
                  <span className="font-semibold text-slate-400">Timestamp:</span>
                  <p className="font-mono mt-0.5">{inspectLog.timestamp}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-400">Actor:</span>
                  <p className="mt-0.5">{inspectLog.actor}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-400">IP Ingress:</span>
                  <p className="font-mono mt-0.5">{inspectLog.ipAddress}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-400">Details:</span>
                  <p className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 mt-1 leading-relaxed font-mono text-[11px]">
                    {inspectLog.details}
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  onClick={() => setInspectLog(null)}
                  className="rounded-xl text-xs"
                >
                  Dismiss
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
