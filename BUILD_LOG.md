# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 3
**Shipped today:**
- Named the product **Meterme** (by Meterline) and scaffolded a Next.js 16 + TypeScript + Tailwind CSS v4 project.
- Configured Vitest, TypeScript strict checking (`npm run typecheck`), ESLint, and GitHub Actions CI (`.github/workflows/ci.yml`).
- Verified December 2026 pricing (standard, prompt caching, batch) and benchmarks across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq open-weight) in `PRICING_SOURCES.md`, `MODEL_TIERS.md`, and `src/lib/models.ts`.
**Learned:**
- DeepSeek retired legacy `deepseek-chat`/`deepseek-reasoner` aliases into `deepseek-v4-pro` and `deepseek-flash` with Peak (2x) vs Off-Peak billing and no separate Batch API SKU.
- Groq's Batch API (50% off) and prompt caching (50% off) do not stack—important edge case to handle explicitly in the cost engine instead of applying blanket multipliers.
**Stuck on:**
- Needed to bump `@types/node` to `^24` to resolve a peer dependency conflict with Vitest 5 on Node 24.
**Tomorrow:**
- Build the deterministic cost engine with ordered, non-double-counting levers and write >= 6 unit tests, build the multi-line manual workload form with reload persistence, and start real developer interviews.
