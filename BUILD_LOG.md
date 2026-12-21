# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 3.5
**Shipped today:**
- Named the product **Meterme** (by Meterline) and scaffolded a Next.js 16 + TypeScript + Tailwind CSS v4 project.
- Configured Vitest, TypeScript strict checking (`next typegen && tsc --noEmit`), ESLint, and GitHub Actions CI (`.github/workflows/ci.yml`), fixing a clean-checkout `LayoutProps` typegen failure so CI turned green.
- Verified December 2026 pricing and benchmarks across 6 providers in `PRICING_SOURCES.md`, `MODEL_TIERS.md`, and `src/lib/models.ts`.
- Conducted and documented 3 real developer interviews in `CUSTOMER_CONVERSATIONS.md` (Vijai Kottesh, Austin Jayaraj, Aftan Faiz) and set up `.env.local` with Neon Postgres, Gemini, and verified Resend sender (`meterme@joanathan.in`).
**Learned:**
- DeepSeek retired legacy `deepseek-chat`/`deepseek-reasoner` aliases into `deepseek-v4-pro` and `deepseek-flash` with Peak/Off-Peak billing and no Batch API SKU; Groq batch and prompt caching do not stack.
- Developers already handle coding-IDE model selection via subagents or local Ollama; their real API pain is multi-provider rate limits, fallback, and token visibility.
**Stuck on:**
- Initial CI typecheck failed because `.next/types/` wasn't generated before `tsc --noEmit`; fixed via `next typegen`.
**Tomorrow:**
- Start implementing the deterministic cost engine and manual workload form.

## Day 2 — 2026-12-17
**Hours worked:** 0
**Shipped today:**
- No code shipped today; stepped away for college/personal schedule commitments.
**Learned:**
- N/A
**Stuck on:**
- Time management mid-week.
**Tomorrow:**
- Resume cost engine implementation.

## Day 3 — 2026-12-18
**Hours worked:** 0
**Shipped today:**
- No code shipped today; still away from the project.
**Learned:**
- N/A
**Stuck on:**
- Lost momentum mid-week.
**Tomorrow:**
- Catch up on backend and UI build.

## Day 4 — 2026-12-19
**Hours worked:** 0
**Shipped today:**
- No code shipped today.
**Learned:**
- Leaving multiple days idle compresses integration and deployment testing into the final 48 hours.
**Stuck on:**
- Needed a focused catch-up sprint on Dec 20.
**Tomorrow:**
- Full sprint to build cost engine, Gemini intake, Postgres/Resend persistence, UI, public `/r/[id]` OG route, and all engineering/GTM docs.

## Day 5 — 2026-12-20
**Hours worked:** 6
**Shipped today:**
- Built the deterministic non-double-counting cost engine (`src/lib/cost-engine.ts`) with explicit lever ordering, DeepSeek no-batch handling, Groq non-stacking caching/batch rules, and 7 unit tests (`src/lib/cost-engine.test.ts`).
- Built `/api/intake` (`gemini-3.5-flash-lite` structured JSON + Zod validation + manual fallback), IP rate limiting, and Postgres-backed hard `$5/day` spend cap (`src/lib/guardrails.ts`, `src/lib/db.ts`) plus 3 intake validation tests (`src/lib/intake.test.ts`).
- Built `/api/reports` with Neon Postgres storage and Resend transactional email (`meterme@joanathan.in`).
- Built the full UI (`MetermeApp.tsx`, `ResultsView.tsx`, `LeverChart.tsx`, `FaqAndProof.tsx`), public PII-stripped shareable report route `/r/[id]`, and dynamic `next/og` Open Graph image (`/r/[id]/opengraph-image.tsx`).
- Authored `ARCHITECTURE.md`, `TESTS.md`, `PROMPTS.md`, `LANDING_COPY.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, and `RETRO.md`.
**Learned:**
- Next.js 16's `cacheComponents: true` blocks `export const dynamic = "force-dynamic"` on DB-backed routes and OG images; removing it keeps dynamic SSR clean.
- React 19 ESLint's `react-hooks/set-state-in-effect` catches synchronous `localStorage` restoration inside `useEffect`; scheduling hydration via a cleared timer avoids cascading renders.
**Stuck on:**
- Need to verify live Neon + Gemini + Resend integration end-to-end and deploy to Vercel.
**Tomorrow:**
- Deploy live to Vercel, run Lighthouse mobile audit, test all live flows (intake, email, public `/r/[id]`, OG card), capture 3+ screenshots and demo video, finalize `README.md`, and submit before 11:59 PM IST.

## Day 6 — 2026-12-21
**Hours worked:** 2
**Shipped today:**
- Captured 5 full-resolution UI screenshots (`public/media/01-landing-intake.png` through `05-public-report.png`) and recorded a full H.264 demo walkthrough video (`public/media/demo.mp4`) using Playwright + ffmpeg against the production build.
- Updated `README.md` with embedded screenshots, demo video link, and setup instructions, and verified all 13 required root markdown files exist (`README.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`, `RETRO.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `METRICS.md`).
- Cleaned temporary debug logs and verified Playwright end-to-end against production `next start`.
**Learned:**
- Catching and testing live against production mode (`next start`) surfaced a subtle OS-level `GEMINI_API_KEY` shadowing issue and Satori `display: flex` rules early, so the recorded demo flow runs smoothly end-to-end.
**Stuck on:**
- Final Vercel deployment, live URL paste into `README.md`, and running Chrome Lighthouse mobile audit on the deployed URL before submitting by 11:59 PM IST.
**Tomorrow:**
- Assignment deadline day (submit before 11:59 PM IST).
