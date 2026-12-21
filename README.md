# Meterme (by Meterline)

**Meterme** is a free, zero-login LLM API cost and routing optimizer built for engineering leads and founding engineers at SaaS teams running production AI workloads. Visitors describe their workload in plain English (or enter lines manually) to get an instant, source-backed savings breakdown across six providers—covering model downgrades, smart routing, prompt caching, batch pricing, and Meterline’s 20% committed capacity—with shareable public URLs and dynamic Open Graph cards.

**Live URL:** https://meterme.joanathan.in

## Screenshots & Demo Video

- **Demo Video:** [Watch `public/media/demo.mp4`](public/media/demo.mp4) (end-to-end walkthrough: plain-English Gemini intake $\to$ inferred-field review $\to$ deterministic results & lever chart $\to$ PII-stripped public `/r/[id]` share page)

| Landing & Plain-English Intake | AI Extraction with `Inferred` Badges |
| :---: | :---: |
| ![Landing & Intake](public/media/01-landing-intake.png) | ![Extracted Inferred Fields](public/media/02-extracted-inferred.png) |

| Results Breakdown & Lever Chart | Public Shareable Report (`/r/[id]`, PII Stripped) |
| :---: | :---: |
| ![Results Breakdown](public/media/03-results-breakdown.png) | ![Public Shareable Report](public/media/05-public-report.png) |

## Quick Start

### 1. Install & Run Locally

```bash
git clone https://github.com/JoanathanPS/Meterme.git
cd Meterme
npm install
cp .env.example .env.local
# Fill in GEMINI_API_KEY, DATABASE_URL, RESEND_API_KEY, RESEND_FROM_EMAIL, NEXT_PUBLIC_APP_URL
npm run dev
```

### 2. Environment Variables

| Variable | Purpose | Required |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Google AI Studio key for `/api/intake` plain-English parsing only | For AI intake |
| `DATABASE_URL` | Neon Postgres pooled connection string (reports, rate limits, spend cap) | Yes (save/caps) |
| `RESEND_API_KEY` | Resend API key for transactional report links | Yes (email) |
| `RESEND_FROM_EMAIL` | Verified sender (`Meterme <meterme@joanathan.in>`) | Yes (email) |
| `NEXT_PUBLIC_APP_URL` | Canonical public URL for shareable links & OG metadata | Yes |
| `DAILY_LLM_CAP_USD` | Hard daily spend ceiling clamped at `<= 5.00` | Optional (default `5.00`) |

### 3. Deploy

Deploy to **Vercel** (recommended for Next.js 16 + `next/og`), add the environment variables above in Project Settings, and push to `main`.

### 4. Run Checks & Tests

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Decisions (5 Trade-offs)

1. **Deterministic TypeScript cost engine instead of LLM recommendations:** Letting an LLM recommend models or estimate bills hallucinates prices and breaks double-counting invariants. Keeping AI strictly in `/api/intake` with Zod validation makes every dollar figure auditable and testable.
2. **Sequential lever attribution over independent percentages:** Computing caching and batch savings on the *post-downgrade, post-routing* model slices—and honoring Groq's non-stacking rule and DeepSeek's lack of a Batch API—reduces headline "90% off" hype in exchange for numbers an engineer actually trusts.
3. **Neon Postgres for rate limits and daily `$5` cap over Redis:** Adding Upstash Redis for a single app adds another vendor dependency. An atomic `INSERT ... ON CONFLICT` table in Neon Postgres handles IP rate limits and daily LLM spend tracking reliably up to thousands of requests/day.
4. **Custom Tailwind ARIA bars over a charting library (`Recharts`):** Skipping a heavy React charting dependency trims client JS for mobile Lighthouse Performance while giving screen readers clean `progressbar` semantics.
5. **Removing Next.js 16 `cacheComponents` for dynamic `/r/[id]` routes:** Disabling experimental PPR/cacheComponents avoids stale metadata or prerender failures on freshly inserted Postgres reports and dynamic `opengraph-image` PNGs.
