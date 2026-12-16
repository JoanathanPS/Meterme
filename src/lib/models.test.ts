import { describe, expect, it } from "vitest";
import { MODELS, PROVIDERS, getMaxAllowedTier, getModelById } from "./models";

describe("model catalog", () => {
  it("covers at least 6 providers with valid pricing and task tiers", () => {
    const providerIds = new Set(MODELS.map((m) => m.provider));
    expect(providerIds.size).toBeGreaterThanOrEqual(6);
    for (const p of PROVIDERS) {
      expect(providerIds.has(p.id)).toBe(true);
    }

    for (const model of MODELS) {
      expect(model.inputPer1M).toBeGreaterThan(0);
      expect(model.outputPer1M).toBeGreaterThan(0);
      expect(model.pricingUrl).toMatch(/^https:\/\//);
      if (model.cacheReadPer1M !== null) {
        expect(model.cacheReadPer1M).toBeLessThan(model.inputPer1M);
      }
    }
  });

  it("maps quality requirements to strict maximum tiers", () => {
    expect(getMaxAllowedTier("must_stay_frontier")).toBe(1);
    expect(getMaxAllowedTier("good_enough")).toBe(2);
    expect(getMaxAllowedTier("cheapest_that_works")).toBe(3);
    expect(getModelById("gpt-6.3-astra")?.scaleTier).toBe("flagship");
  });
});
