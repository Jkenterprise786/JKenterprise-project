#!/usr/bin/env node

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env file manually if present
function loadEnv() {
  const envPath = path.join(__dirname, ".env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx !== -1) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim();
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

loadEnv();

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://ojapqugvomkekvzfxzye.supabase.co";
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const DATABASE_URL = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

console.log("==================================================================");
console.log("🚀 FitFusion Supabase Auto-Migration & Schema Sync Engine");
console.log(`📍 Project Target: ${SUPABASE_URL}`);
console.log("==================================================================\n");

async function runPostgresMigrations(connectionString) {
  console.log("🔌 Connecting directly to PostgreSQL via connection string...");
  const sql = postgres(connectionString, {
    max: 1,
    idle_timeout: 20,
    connect_timeout: 15,
    ssl: { rejectUnauthorized: false }
  });

  const migrationsDir = path.join(__dirname, "supabase", "migrations");
  if (!fs.existsSync(migrationsDir)) {
    console.error(`❌ Migrations directory not found at ${migrationsDir}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  console.log(`📁 Found ${files.length} declarative migration files.`);

  // Create migration history tracking table
  await sql`
    CREATE TABLE IF NOT EXISTS public._schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;

  for (const file of files) {
    const filePath = path.join(migrationsDir, file);
    const script = fs.readFileSync(filePath, "utf-8");

    const [alreadyApplied] = await sql`
      SELECT 1 FROM public._schema_migrations WHERE version = ${file};
    `;

    if (alreadyApplied) {
      console.log(`⏭️  Skipping already applied migration: ${file}`);
      continue;
    }

    console.log(`⏳ Applying migration: ${file}...`);
    try {
      await sql.unsafe(script);
      await sql`
        INSERT INTO public._schema_migrations (version) VALUES (${file})
        ON CONFLICT (version) DO NOTHING;
      `;
      console.log(`✅ Successfully applied: ${file}`);
    } catch (err) {
      console.error(`❌ Failed applying migration ${file}:`, err.message);
      throw err;
    }
  }

  await sql.end();
  console.log("\n🎉 All database migrations applied successfully!");
}

async function runServiceClientSync() {
  console.log("🔑 Checking schema status via Supabase Service Client...");
  const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const criticalTables = [
    "profiles",
    "app_releases",
    "feature_switches",
    "site_content",
    "global_announcements",
    "chat_threads",
    "chat_messages",
    "medical_records"
  ];

  console.log("🔍 Verifying critical tables in Supabase...");
  let missing = 0;

  for (const table of criticalTables) {
    const { error, count } = await supabase.from(table).select("*", { count: "exact", head: true });
    if (error) {
      console.log(`⚠️  Table [${table}]: Needs creation or sync (${error.message})`);
      missing++;
    } else {
      console.log(`✅ Table [${table}]: Verified online (${count ?? 0} rows)`);
    }
  }

  if (missing > 0) {
    console.log(`\n⚠️  ${missing} tables need provisioning.`);
    console.log("💡 To apply migrations automatically:");
    console.log("   Option A: Run with database password:");
    console.log("     DATABASE_URL=\"postgres://postgres:[YOUR_DB_PASSWORD]@db.ojapqugvomkekvzfxzye.supabase.co:5432/postgres\" npm run db:sync\n");
    console.log("   Option B: Use Supabase CLI:");
    console.log("     supabase link --project-ref ojapqugvomkekvzfxzye");
    console.log("     supabase db push\n");
    console.log("   Option C: Copy SQL from supabase/migrations/ into the Supabase SQL Editor:");
    console.log("     https://supabase.com/dashboard/project/ojapqugvomkekvzfxzye/sql/new");
  } else {
    console.log("\n🎉 All verified! Database schema is 100% operational.");
  }
}

async function main() {
  try {
    if (DATABASE_URL) {
      await runPostgresMigrations(DATABASE_URL);
    } else {
      await runServiceClientSync();
    }
  } catch (err) {
    console.error("Migration execution error:", err);
    process.exit(1);
  }
}

main();
