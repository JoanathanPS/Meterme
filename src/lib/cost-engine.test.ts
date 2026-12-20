import { describe, expect, it } from "vitest";
import {
  analyzeWorkload,
  analyzeWorkloadLine,
  computeCachingAndBatchForSlice,
} from "./cost-engine";
import { getModelById } from "./models";
import type { WorkloadLine } from "./schema";

const baseLine: WorkloadLine = {
  id: "line-1",
  label: "Support Chat Bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 100_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.6,
  batchEligibleShare: 0.4,
};

describe("deterministic cost engine", () => {
  it("computes exact current monthly spend from published per-token prices", () => {
    // 100k * 2000 = 200M input tokens @ $8.00/1M = $1,600
    // 100k * 500 = 50M output tokens @ $40.00/1M = $2,000 -> Total = $3,600
    const res = analyzeWorkloadLine(baseLine);
    expect(res.currentMonthlyCost).toBeCloseTo(3600, 4);
  });

  it("never double-counts across interacting levers (conservation invariant)", () => {
    const report = analyzeWorkload([
      baseLine,
      {
        id: "line-2",
        label: "Nightly Ticket Tagger",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 100,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.5,
        batchEligibleShare: 1.0,
      },
    ]);

    for (const line of report.lines) {
      const sumLevers =
        line.savingsBreakdown.downgrade +
        line.savingsBreakdown.routing +
        line.savingsBreakdown.caching +
        line.savingsBreakdown.batch +
        line.savingsBreakdown.committedCapacity;
      expect(line.currentMonthlyCost - line.optimizedMonthlyCost).toBeCloseTo(
        sumLevers,
        6
      );
      expect(line.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
    }

    const totalSumLevers =
      report.leverTotals.downgrade +
      report.leverTotals.routing +
      report.leverTotals.caching +
      report.leverTotals.batch +
      report.leverTotals.committedCapacity;
    expect(
      report.currentMonthlySpend - report.optimizedMonthlySpend
    ).toBeCloseTo(totalSumLevers, 6);
  });

  it("respects 'must stay frontier' quality requirement for code generation", () => {
    const res = analyzeWorkloadLine({
      ...baseLine,
      taskType: "code",
      qualityRequirement: "must_stay_frontier",
    });
    // Must not downgrade to Tier 2/3 models like gpt-6-luna or mistral-small-4
    for (const opt of res.topOptions) {
      expect(opt.qualityTier).toBe(1);
    }
    expect(res.recommendedModelId).not.toBe("gpt-6-luna");
  });

  it("downgrades simple classification from flagship to smallest tier", () => {
    const res = analyzeWorkloadLine({
      ...baseLine,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    });
    // Cheapest classification model in catalog is ministral-3b-2512 or gemini-2.5-flash-lite?
    // Wait: cheapest_that_works allows Tier 3, so ministral-3b-2512 ($0.10/$0.10) is cheapest!
    expect(res.savingsBreakdown.downgrade).toBeGreaterThan(3000);
    expect(res.savingsBreakdown.routing).toBe(0); // Already on small-tier model
  });

  it("disables batch savings on DeepSeek where Batch API is not offered", () => {
    const deepseek = getModelById("deepseek-v4-pro")!;
    const slice = computeCachingAndBatchForSlice(
      deepseek,
      100_000,
      2_000,
      500,
      0.5,
      1.0
    );
    expect(slice.batchSavings).toBe(0);
    expect(slice.cachingSavings).toBeGreaterThan(0);
  });

  it("enforces Groq non-stacking rule between batch and prompt caching", () => {
    const scout = getModelById("llama-4-scout-17b-16e-instruct")!;
    // At 100% batch on Groq, caching savings must be 0 because batch & cache don't stack
    const fullBatch = computeCachingAndBatchForSlice(
      scout,
      100_000,
      2_000,
      200,
      0.8,
      1.0
    );
    expect(fullBatch.cachingSavings).toBe(0);
    expect(fullBatch.batchSavings).toBeGreaterThan(0);

    // At 50% batch on Groq, caching only applies to the remaining 50% realtime slice
    const halfBatch = computeCachingAndBatchForSlice(
      scout,
      100_000,
      2_000,
      200,
      0.8,
      0.5
    );
    const noBatch = computeCachingAndBatchForSlice(
      scout,
      100_000,
      2_000,
      200,
      0.8,
      0
    );
    expect(halfBatch.cachingSavings).toBeCloseTo(noBatch.cachingSavings * 0.5, 6);
  });

  it("flags low-savings (<$50/mo) and high-savings (>=$1,000/mo) tiers honestly", () => {
    const tiny = analyzeWorkload([
      {
        id: "tiny",
        label: "Tiny Bot",
        modelId: "gpt-6-luna",
        requestsPerMonth: 5_000,
        avgInputTokens: 500,
        avgOutputTokens: 200,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0,
        batchEligibleShare: 0,
      },
    ]);
    expect(tiny.tierRecommendation).toBe("low_savings_honest");

    const huge = analyzeWorkload([baseLine]);
    expect(huge.tierRecommendation).toBe("meterline_cta");
  });
});
