import { neon } from "@neondatabase/serverless";
import type { PortfolioCostReport } from "./cost-engine";
import type { WorkloadLine } from "./schema";

export interface SavedReportRecord {
  id: string;
  email: string;
  companyName: string | null;
  role: string | null;
  monthlySpendBand: string | null;
  alertOnly: boolean;
  workload: WorkloadLine[];
  report: PortfolioCostReport;
  createdAt: string;
}

let schemaInitialized = false;

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }
  return neon(url);
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export async function ensureSchema(): Promise<void> {
  if (schemaInitialized) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      company_name TEXT,
      role TEXT,
      monthly_spend_band TEXT,
      alert_only BOOLEAN NOT NULL DEFAULT FALSE,
      workload_json JSONB NOT NULL,
      report_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS rate_limits (
      bucket_key TEXT PRIMARY KEY,
      hits INTEGER NOT NULL DEFAULT 0,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS llm_daily_spend (
      spend_date DATE PRIMARY KEY,
      spend_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
      requests INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  schemaInitialized = true;
}

export async function saveReport(input: {
  id: string;
  email: string;
  companyName?: string;
  role?: string;
  monthlySpendBand?: string;
  alertOnly: boolean;
  workload: WorkloadLine[];
  report: PortfolioCostReport;
}): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  await sql`
    INSERT INTO reports (
      id,
      email,
      company_name,
      role,
      monthly_spend_band,
      alert_only,
      workload_json,
      report_json
    )
    VALUES (
      ${input.id},
      ${input.email},
      ${input.companyName || null},
      ${input.role || null},
      ${input.monthlySpendBand || null},
      ${input.alertOnly},
      ${JSON.stringify(input.workload)}::jsonb,
      ${JSON.stringify(input.report)}::jsonb
    )
  `;
}

/**
 * Fetches a saved report by ID. Strips PII fields (email, companyName)
 * before returning to public view routes.
 */
export async function getPublicReportById(id: string): Promise<{
  id: string;
  workload: WorkloadLine[];
  report: PortfolioCostReport;
  createdAt: string;
} | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, workload_json, report_json, created_at
    FROM reports
    WHERE id = ${id}
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;

  return {
    id: String(row.id),
    workload: row.workload_json as WorkloadLine[],
    report: row.report_json as PortfolioCostReport,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export async function checkAndIncrementRateLimit(
  bucketKey: string,
  maxHits: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number }> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO rate_limits (bucket_key, hits, expires_at)
    VALUES (${bucketKey}, 1, NOW() + (${windowSeconds} * INTERVAL '1 second'))
    ON CONFLICT (bucket_key) DO UPDATE
    SET
      hits = CASE
        WHEN rate_limits.expires_at < NOW() THEN 1
        ELSE rate_limits.hits + 1
      END,
      expires_at = CASE
        WHEN rate_limits.expires_at < NOW() THEN NOW() + (${windowSeconds} * INTERVAL '1 second')
        ELSE rate_limits.expires_at
      END
    RETURNING hits
  `;
  const hits = Number(rows[0]?.hits ?? 1);
  return {
    allowed: hits <= maxHits,
    remaining: Math.max(0, maxHits - hits),
  };
}

export async function getDailyLlmSpendUsd(): Promise<number> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT spend_usd
    FROM llm_daily_spend
    WHERE spend_date = CURRENT_DATE
    LIMIT 1
  `;
  return Number(rows[0]?.spend_usd ?? 0);
}

export async function recordDailyLlmSpendUsd(costUsd: number): Promise<number> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO llm_daily_spend (spend_date, spend_usd, requests, updated_at)
    VALUES (CURRENT_DATE, ${costUsd}, 1, NOW())
    ON CONFLICT (spend_date) DO UPDATE
    SET
      spend_usd = llm_daily_spend.spend_usd + ${costUsd},
      requests = llm_daily_spend.requests + 1,
      updated_at = NOW()
    RETURNING spend_usd
  `;
  return Number(rows[0]?.spend_usd ?? costUsd);
}
