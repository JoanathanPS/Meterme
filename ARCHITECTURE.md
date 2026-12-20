# Architecture

## System Diagram

```mermaid
flowchart LR
  User["Visitor Browser (Next.js App + localStorage)"]
  IntakeAPI["POST /api/intake (Serverless Route)"]
  Gemini["Google Gemini 3.5 Flash-Lite (JSON Intake Only)"]
  Guardrails["IP Rate Limiter + $5/Day Spend Cap"]
  Engine["Deterministic Cost Engine (TS / Client & Server)"]
  ReportsAPI["POST /api/reports (Serverless Route)"]
  Neon["Neon Postgres (reports, rate_limits, llm_daily_spend)"]
  Resend["Resend Email API (meterme@joanathan.in)"]
  PublicPage["GET /r/[id] (SSR Public Report, PII Stripped)"]
  OGImage["GET /r/[id]/opengraph-image (next/og PNG)"]

  User -->|"1. Plain-English text"| IntakeAPI
  IntakeAPI --> Guardrails
  Guardrails -->|"Reads/updates buckets"| Neon
  Guardrails -->|"Within cap & limit"| Gemini
  Gemini -->|"JSON validated via Zod"| User
  User -->|"2. Reviews inferred fields"| Engine
  Engine -->|"3. Instant cost breakdown"| User
  User -->|"4. Optional email + company"| ReportsAPI
  ReportsAPI -->|"Re-computes cost deterministically"| Engine
  ReportsAPI -->|"Stores report + PII"| Neon
  ReportsAPI -->|"Sends report link"| Resend
  ReportsAPI -->|"Returns /r/[id]"| User
  User -->|"Shares link"| PublicPage
  PublicPage -->|"Fetches workload & report only"| Neon
  PublicPage --> OGImage
```

## Data Flow: Plain-English Input to Final Report

1. **Intake (Optional AI):** The visitor enters a free-text description (max 1,500 chars) on `/` or skips directly to the manual multi-line form. `POST /api/intake` checks the per-IP rate limit and daily `$5.00` spend cap in Neon Postgres, then calls `gemini-3.5-flash-lite` with a strict JSON schema and `9s` timeout.
2. **Schema Validation & Review:** `parseAndValidateIntakeJson` validates the LLM JSON against `IntakeResponseSchema` (Zod). Any invalid JSON, unknown model ID, timeout, or cap exhaustion triggers `fallbackToManual: true`, displaying an alert and switching seamlessly to the manual form. On success, extracted rows populate the form with `Inferred` badges so the user verifies/edits estimates *before* any calculation runs. Form state persists in `localStorage`.
3. **Deterministic Cost Engine:** Clicking **Calculate savings** executes `analyzeWorkload()` synchronously in TypeScript (`src/lib/cost-engine.ts`), applying levers sequentially without double-counting: Model Downgrade $\to$ Smart Routing $\to$ Prompt Caching $\to$ Batch Pricing $\to$ Meterline 20% Committed Capacity.
4. **Lead Capture & Public Sharing:** After seeing results, the visitor can enter their email (plus optional company, role, and spend band). `POST /api/reports` re-runs `analyzeWorkload()` server-side so client figures cannot be spoofed, stores the record in Neon Postgres, sends the link via Resend, and returns `/r/[id]`. The public route `/r/[id]` strictly selects only `workload_json` and `report_json` (never `email` or `company_name`) and serves a dynamic `1200x630` Open Graph PNG via `src/app/r/[id]/opengraph-image.tsx`.

## Why This Stack

- **Next.js 16 (App Router) + TypeScript:** Single codebase for static-fast landing UI, serverless API routes (`/api/intake`, `/api/reports`), dynamic SSR metadata on `/r/[id]`, and native `next/og` `ImageResponse` generation without an external Puppeteer/headless-chrome worker.
- **Tailwind CSS v4 without heavy chart libraries:** Eliminating runtime charting dependencies (like Recharts/Chart.js) keeps mobile JS bundles small for Lighthouse Performance $\ge 85$ while giving full ARIA progressbar accessibility on the lever chart.
- **Neon Postgres (`@neondatabase/serverless`):** Zero-cold-start HTTP pooling in serverless functions for durable report storage, IP rate-limit buckets, and atomic `$5/day` LLM spend tracking.
- **Resend:** Clean HTTP API with verified custom domain sender (`meterme@joanathan.in`).

## Bounding LLM Cost and Latency

- **Hard `$5/day` Cap:** `canSpendOnLlm()` queries `llm_daily_spend` for `CURRENT_DATE` before every Gemini request, reserving a `$0.005` safety buffer against `DAILY_LLM_CAP_USD` (clamped in code at `Math.min(env, 5.0)`). Even though Gemini 2.5 Flash is far cheaper (~`$0.0008`/call), `trackLlmSpend()` bills conservatively at paid rates (`$0.30/1M` in, `$2.50/1M` out) so actual spend can never approach `$5/day`. When the cap is reached, `/api/intake` returns HTTP `429` with `fallbackToManual: true`.
- **Per-IP Rate Limiting & Input Cap:** Descriptions are capped at `1,500` characters; `/api/intake` allows `12` requests per IP per 10 minutes (`rate_limits` table), and `/api/reports` allows `10` saves per IP per hour.
- **Latency Bounds:** Using `gemini-3.5-flash-lite` at `temperature: 0.1`, `maxOutputTokens: 1400`, and `AbortSignal.timeout(9000)` keeps normal intake calls under ~2 seconds and prevents hung serverless invocations.

## Scaling to 10,000 Reports / Day

At 10,000 reports/day (~`7` requests/minute average, ~`40–60` peak RPM):
1. **Rate Limiting & Spend Counters:** Move `rate_limits` and daily budget counters from Postgres `INSERT ... ON CONFLICT` hot rows to **Upstash Redis** (atomic `INCR` + `EXPIRE`) to remove write contention on Postgres.
2. **Intake Cost & Caching:** Hash normalized plain-English descriptions in Redis (TTL 24h) so repeated example/common prompts hit cache at `$0` LLM cost, and raise or tier the daily budget with an automatic fallback queue to `gemini-2.5-flash-lite` or OpenAI mini if Gemini hits RPM limits.
3. **Async Email & Read Caching:** Offload Resend calls to a lightweight queue (e.g., QStash / Inngest) so `/api/reports` returns `< 80ms`, and cache immutable `/r/[id]` pages and `opengraph-image` PNGs on Vercel's CDN (`Cache-Control: public, s-maxage=86400, immutable`).
4. **Catalog Updates:** Move `src/lib/models.ts` into a versioned Postgres `pricing_snapshots` table so saved reports keep the exact price table from the day they were generated while price-drop alerts re-score saved workloads via a daily cron.
