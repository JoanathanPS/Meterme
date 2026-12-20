import {
  checkAndIncrementRateLimit,
  getDailyLlmSpendUsd,
  isDatabaseConfigured,
  recordDailyLlmSpendUsd,
} from "./db";

export const INTAKE_MAX_CHARS = 1500;
export const INTAKE_RATE_LIMIT_MAX = 12;
export const INTAKE_RATE_LIMIT_WINDOW_SEC = 600; // 10 minutes
export const LEAD_RATE_LIMIT_MAX = 10;
export const LEAD_RATE_LIMIT_WINDOW_SEC = 3600; // 1 hour

// Hard safety cap: never allow more than $5.00/day regardless of env misconfig
export function getDailyCapUsd(): number {
  const raw = Number(process.env.DAILY_LLM_CAP_USD ?? "5");
  if (!Number.isFinite(raw) || raw <= 0) return 5.0;
  return Math.min(raw, 5.0);
}

// Fallback in-memory stores for local testing when DATABASE_URL is absent
const memoryRateMap = new Map<string, { hits: number; expiresAt: number }>();
let memoryDailySpend = { date: "", usd: 0 };

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function enforceRateLimit(
  scope: "intake" | "lead",
  ip: string
): Promise<{ allowed: boolean; remaining: number }> {
  const maxHits =
    scope === "intake" ? INTAKE_RATE_LIMIT_MAX : LEAD_RATE_LIMIT_MAX;
  const windowSec =
    scope === "intake"
      ? INTAKE_RATE_LIMIT_WINDOW_SEC
      : LEAD_RATE_LIMIT_WINDOW_SEC;
  const key = `${scope}:${ip}`;

  if (isDatabaseConfigured()) {
    return checkAndIncrementRateLimit(key, maxHits, windowSec);
  }

  const now = Date.now();
  const entry = memoryRateMap.get(key);
  if (!entry || entry.expiresAt < now) {
    memoryRateMap.set(key, { hits: 1, expiresAt: now + windowSec * 1000 });
    return { allowed: true, remaining: maxHits - 1 };
  }
  entry.hits += 1;
  return {
    allowed: entry.hits <= maxHits,
    remaining: Math.max(0, maxHits - entry.hits),
  };
}

export async function canSpendOnLlm(): Promise<{
  allowed: boolean;
  spentTodayUsd: number;
  capUsd: number;
}> {
  const capUsd = getDailyCapUsd();
  const reserveMargin = 0.005;

  if (isDatabaseConfigured()) {
    const spent = await getDailyLlmSpendUsd();
    return {
      allowed: spent + reserveMargin <= capUsd,
      spentTodayUsd: spent,
      capUsd,
    };
  }

  const today = todayIso();
  if (memoryDailySpend.date !== today) {
    memoryDailySpend = { date: today, usd: 0 };
  }
  return {
    allowed: memoryDailySpend.usd + reserveMargin <= capUsd,
    spentTodayUsd: memoryDailySpend.usd,
    capUsd,
  };
}

export async function trackLlmSpend(
  promptTokens: number,
  outputTokens: number
): Promise<number> {
  // Conservative accounting using Gemini 2.5 Flash paid rates ($0.30/1M in, $2.50/1M out)
  const costUsd = Math.max(
    0.0005,
    (promptTokens / 1_000_000) * 0.3 + (outputTokens / 1_000_000) * 2.5
  );

  if (isDatabaseConfigured()) {
    return recordDailyLlmSpendUsd(costUsd);
  }

  const today = todayIso();
  if (memoryDailySpend.date !== today) {
    memoryDailySpend = { date: today, usd: 0 };
  }
  memoryDailySpend.usd += costUsd;
  return memoryDailySpend.usd;
}
