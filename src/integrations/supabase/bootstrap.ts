import { supabase } from "./client";

export interface TableStatus {
  exists: boolean;
  rowCount?: number;
  error?: string;
}

export interface DatabaseHealthStatus {
  healthy: boolean;
  missingTables: string[];
  tableDetails: Record<string, TableStatus>;
  checkedAt: string;
}

const CRITICAL_TABLES = [
  "profiles",
  "app_releases",
  "feature_switches",
  "site_content",
  "global_announcements"
] as const;

/**
 * Checks critical Supabase tables and provides diagnostics and bootstrap trigger.
 */
export async function checkAndBootstrapDatabase(): Promise<DatabaseHealthStatus> {
  const tableDetails: Record<string, TableStatus> = {};
  const missingTables: string[] = [];

  for (const tableName of CRITICAL_TABLES) {
    try {
      const { data, error, count } = await (supabase as any)
        .from(tableName)
        .select("*", { count: "exact", head: true });

      if (error) {
        // Table not found or access restricted
        const isMissing =
          error.code === "42P01" || // PostgreSQL undefined_table
          error.message?.includes("does not exist") ||
          error.message?.includes("relation") ||
          error.code === "PGRST204" ||
          error.code === "PGRST116";

        if (isMissing) {
          missingTables.push(tableName);
          tableDetails[tableName] = { exists: false, error: error.message };
        } else {
          // Table exists but RLS or other constraint
          tableDetails[tableName] = { exists: true, error: error.message };
        }
      } else {
        tableDetails[tableName] = { exists: true, rowCount: count ?? data?.length ?? 0 };
      }
    } catch (err: any) {
      missingTables.push(tableName);
      tableDetails[tableName] = { exists: false, error: err?.message || String(err) };
    }
  }

  const healthy = missingTables.length === 0;

  if (!healthy) {
    console.warn(
      `⚠️ [Database Health Check] Missing tables detected: [${missingTables.join(
        ", "
      )}]. Auto-sync or migration required.`
    );
  } else {
    console.log("✅ [Database Health Check] All core Supabase tables are online and verified.");
  }

  return {
    healthy,
    missingTables,
    tableDetails,
    checkedAt: new Date().toISOString()
  };
}

/**
 * Triggers server-side migration or remote bootstrap if an edge function is available.
 */
export async function triggerRemoteSync(): Promise<{ success: boolean; message: string }> {
  try {
    const { data, error } = await supabase.functions.invoke("db-migrate", {
      body: { action: "sync" }
    });

    if (error) {
      return { success: false, message: error.message || "Failed to trigger remote migration" };
    }

    return { success: true, message: data?.message || "Migration executed successfully" };
  } catch (err: any) {
    return { success: false, message: err?.message || "Edge function db-migrate unavailable" };
  }
}
