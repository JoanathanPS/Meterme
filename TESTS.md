# Automated Tests

All automated tests use **Vitest** and run in CI (`.github/workflows/ci.yml`) on every push to `main`.

## How to Run

```bash
npm test
```

For full verification (lint + Next.js typegen + TypeScript + unit tests):

```bash
npm run lint && npm run typecheck && npm test
```

---

## Test Inventory (12 Tests Total)

### 1. `src/lib/models.test.ts` (2 tests)
- **Provider & pricing completeness:** Verifies at least 6 providers are registered in `MODELS`, all 6 required `PROVIDERS` entries exist, prices are strictly positive, official `https://` pricing URLs are present, and `cacheReadPer1M < inputPer1M` whenever caching is supported.
- **Quality requirement mapping:** Verifies `getMaxAllowedTier()` maps `"must_stay_frontier"` $\to 1$, `"good_enough"` $\to 2$, `"cheapest_that_works"` $\to 3$, and validates catalog lookup (`getModelById`).

### 2. `src/lib/cost-engine.test.ts` (7 tests)
- **Baseline current monthly spend:** Verifies exact arithmetic from published per-token rates (`gpt-6.3-astra`: 100k requests $\times$ 2,000 in / 500 out $= \$3,600/\text{mo}$).
- **Zero double-counting conservation invariant:** Across a multi-line workload, proves `currentMonthlyCost - optimizedMonthlyCost === downgrade + routing + caching + batch + committedCapacity` to `1e-6` precision both per-line and at portfolio totals.
- **Strict frontier gating (`"must_stay_frontier"`):** Proves code generation workloads never downgrade to Tier 2 or Tier 3 models (`gpt-6-luna`, etc.).
- **Classification downgrade to smallest tier:** Proves `"cheapest_that_works"` classification workloads move from flagship models down to Tier 3 efficient models and zero out redundant routing.
- **DeepSeek no-Batch-API rule:** Proves `computeCachingAndBatchForSlice()` produces `0` batch savings on `deepseek-v4-pro` (`supportsBatch: false`), reflecting DeepSeek's off-peak billing model.
- **Groq non-stacking rule:** Proves `computeCachingAndBatchForSlice()` on `llama-4-scout-17b-16e-instruct` (`batchStacksWithCache: false`) gives `0` caching savings at 100% batch and scales caching strictly to the remaining real-time traffic share at 50% batch.
- **Honest tier classification (`<$50` vs `>=$1,000`):** Proves low-savings stacks trigger `"low_savings_honest"` and high-savings stacks trigger `"meterline_cta"`.

### 3. `src/lib/intake.test.ts` (3 tests)
- **Valid structured JSON parsing:** Verifies `parseAndValidateIntakeJson()` parses multi-line Gemini JSON responses, generates line IDs, and preserves deduplicated `inferredFields`.
- **Malformed non-JSON rejection:** Verifies conversational prose or broken JSON returns `{ ok: false }` so the API/UI safely falls back to the manual form.
- **Zod schema & catalog enforcement:** Verifies invented `modelId` strings and negative token counts are rejected before reaching the UI or cost engine.
