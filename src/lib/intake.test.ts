import { describe, expect, it } from "vitest";
import { parseAndValidateIntakeJson } from "./intake";

describe("LLM intake schema validation", () => {
  it("parses valid structured JSON and preserves inferredFields", () => {
    const sample = JSON.stringify({
      lines: [
        {
          label: "Support Bot",
          modelId: "gpt-6.2-sol",
          requestsPerMonth: 40000,
          avgInputTokens: 2000,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.65,
          batchEligibleShare: 0,
          inferredFields: ["modelId", "avgInputTokens", "avgOutputTokens"],
        },
        {
          label: "Nightly Ticket Tagger",
          modelId: "gpt-6.2-sol",
          requestsPerMonth: 200000,
          avgInputTokens: 600,
          avgOutputTokens: 60,
          taskType: "classification",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixShare: 0.3,
          batchEligibleShare: 1.0,
          inferredFields: ["modelId", "avgInputTokens", "avgOutputTokens"],
        },
      ],
      notes: "Mapped GPT-4-class reference to GPT-6.2 Sol.",
    });

    const result = parseAndValidateIntakeJson(sample);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.lines).toHaveLength(2);
      expect(result.data.lines[0].inferredFields).toContain("modelId");
      expect(result.data.lines[1].batchEligibleShare).toBe(1.0);
    }
  });

  it("rejects malformed non-JSON LLM output cleanly for manual fallback", () => {
    const bad = parseAndValidateIntakeJson("Sure! Here is your workload: GPT-4");
    expect(bad.ok).toBe(false);
  });

  it("rejects unknown modelId or negative token counts against Zod schema", () => {
    const invalidModel = parseAndValidateIntakeJson(
      JSON.stringify({
        lines: [
          {
            label: "Bad Line",
            modelId: "invented-model-9000",
            requestsPerMonth: 1000,
            avgInputTokens: -50,
            avgOutputTokens: 100,
            taskType: "chat",
            qualityRequirement: "good_enough",
            repeatedPrefixShare: 0.2,
            batchEligibleShare: 0,
          },
        ],
      })
    );
    expect(invalidModel.ok).toBe(false);
  });
});
