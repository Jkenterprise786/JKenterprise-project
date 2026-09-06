export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target?: string;
  category: "security" | "user" | "system" | "monetization" | "content";
  severity: "info" | "warning" | "critical";
  ipAddress: string;
  details: string;
}

export interface SecuritySettings {
  lockdownMode: boolean;
  maintenanceBypassAdmins: boolean;
  signupsFrozen: boolean;
  forceMfaBetaUsers: boolean;
  apiRateLimitPerMin: number;
  maxSessionDurationHours: number;
  suspiciousActivityAlerts: boolean;
}

const AUDIT_STORAGE_KEY = "fitfusion_admin_audit_logs_v1";
const SECURITY_SETTINGS_KEY = "fitfusion_admin_security_settings_v1";

const DEFAULT_SECURITY_SETTINGS: SecuritySettings = {
  lockdownMode: false,
  maintenanceBypassAdmins: true,
  signupsFrozen: false,
  forceMfaBetaUsers: true,
  apiRateLimitPerMin: 120,
  maxSessionDurationHours: 48,
  suspiciousActivityAlerts: true,
};

const SEED_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "log_init_01",
    timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
    actor: "crepychat@gmail.com (Super Admin)",
    action: "SYSTEM_ACCESS_GRANTED",
    category: "security",
    severity: "info",
    ipAddress: "192.168.1.1 (Edge Cloud)",
    details: "Authenticated to Master Control Panel v8.0 with full elevated credentials.",
  },
  {
    id: "log_init_02",
    timestamp: new Date(Date.now() - 45 * 60000).toISOString(),
    actor: "crepychat@gmail.com (Super Admin)",
    action: "USER_TIER_OVERRIDE",
    target: "sarah.connor@fitfusion.app",
    category: "user",
    severity: "warning",
    ipAddress: "192.168.1.1",
    details: "Updated subscription tier to 'Elite' & granted Coach privileges.",
  },
  {
    id: "log_init_03",
    timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
    actor: "System Sentinel",
    action: "SECURITY_INTEGRITY_SCAN",
    category: "system",
    severity: "info",
    ipAddress: "10.0.0.12 (Internal)",
    details: "Zero database schema anomalies detected. 100% token consistency verified.",
  },
  {
    id: "log_init_04",
    timestamp: new Date(Date.now() - 6 * 3600000).toISOString(),
    actor: "Auto-Telemetry",
    action: "PERFORMANCE_BENCHMARK",
    category: "system",
    severity: "info",
    ipAddress: "cdn.edge.fitfusion",
    details: "IndexedDB read latency measured at 3.2ms. Supabase API roundtrip: 42ms.",
  },
];

export function getStoredAuditLogs(): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(SEED_AUDIT_LOGS));
      return SEED_AUDIT_LOGS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_AUDIT_LOGS;
  } catch {
    return SEED_AUDIT_LOGS;
  }
}

export function logAdminAction(
  action: string,
  details: string,
  category: AuditLogEntry["category"] = "system",
  severity: AuditLogEntry["severity"] = "info",
  target?: string,
  actor = "Super Admin"
): void {
  try {
    const logs = getStoredAuditLogs();
    const newEntry: AuditLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actor,
      action,
      target,
      category,
      severity,
      ipAddress: "127.0.0.1 (Verified Admin Ingress)",
      details,
    };
    const updated = [newEntry, ...logs.slice(0, 99)]; // Keep latest 100
    localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn("Failed to write audit log:", err);
  }
}

export function clearAuditLogs(): void {
  try {
    localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify([]));
  } catch {
    /* noop */
  }
}

export function getStoredSecuritySettings(): SecuritySettings {
  try {
    const raw = localStorage.getItem(SECURITY_SETTINGS_KEY);
    if (!raw) return DEFAULT_SECURITY_SETTINGS;
    return { ...DEFAULT_SECURITY_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SECURITY_SETTINGS;
  }
}

export function saveStoredSecuritySettings(settings: SecuritySettings): void {
  try {
    localStorage.setItem(SECURITY_SETTINGS_KEY, JSON.stringify(settings));
    logAdminAction(
      "SECURITY_SETTINGS_UPDATED",
      `Lockdown: ${settings.lockdownMode ? "ACTIVE" : "OFF"}, Signups Frozen: ${settings.signupsFrozen ? "YES" : "NO"}`,
      "security",
      settings.lockdownMode ? "critical" : "warning"
    );
  } catch (err) {
    console.warn("Failed to save security settings:", err);
  }
}
