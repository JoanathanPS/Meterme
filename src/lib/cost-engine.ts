import {
  MODELS,
  ModelSpec,
  QualityTier,
  TaskType,
  getMaxAllowedTier,
  getModelById,
} from "./models";
import type { WorkloadLine } from "./schema";

export interface ModelOptionSummary {
  modelId: string;
  modelName: string;
  providerLabel: string;
  monthlyCost: number;
  qualityTier: QualityTier;
  tradeOff: string;
}

export interface RoutingSplitDetail {
  assumedEasyShare: number;
  smallModelId: string | null;
  smallModelName: string | null;
  rationale: string;
}

export interface LineCostResult {
  lineId: string;
  label: string;
  taskType: TaskType;
  currentModelId: string;
  currentModelName: string;
  currentProviderLabel: string;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedProviderLabel: string;
  currentMonthlyCost: number;
  selfServeOptimizedCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsBreakdown: {
    downgrade: number;
    routing: number;
    caching: number;
    batch: number;
    committedCapacity: number;
  };
  routingDetail: RoutingSplitDetail;
  reason: string;
  topOptions: ModelOptionSummary[];
  /** True if caching applies on the recommended stack */
  cachingTipApplicable: boolean;
}

export interface PortfolioCostReport {
  currentMonthlySpend: number;
  selfServeMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercent: number;
  leverTotals: {
    downgrade: number;
    routing: number;
    caching: number;
    batch: number;
    committedCapacity: number;
  };
  tierRecommendation: "meterline_cta" | "standard" | "low_savings_honest";
  lines: LineCostResult[];
  leverOrderExplanation: string;
}

const METERLINE_COMMITTED_DISCOUNT = 0.2;
const CACHE_WRITE_REFRESH_FRACTION = 0.02;

/**
 * Assumed share of "easy" requests eligible for small-model routing by task type.
 * Stated transparently so engineers can audit why routing saves what it claims.
 */
const ROUTING_EASY_SHARE_BY_TASK: Record<
  TaskType,
  { share: number; rationale: string }
> = {
  chat: {
    share: 0.4,
    rationale:
      "Assumes 40% of chat turns are greetings, clarifications, or simple policy lookups handled by a fast small model.",
  },
  rag: {
    share: 0.4,
    rationale:
      "Assumes 40% of RAG queries are single-chunk factual lookups where a small model suffices.",
  },
  summarisation: {
    share: 0.2,
    rationale:
      "Assumes 20% of documents are short inputs that do not require mid/frontier synthesis.",
  },
  code: {
    share: 0.2,
    rationale:
      "Assumes 20% of coding calls are boilerplate edits, docstrings, or syntax fixes safe for a small model.",
  },
  agentic: {
    share: 0.2,
    rationale:
      "Assumes 20% of agentic turns are simple status checks or tool-output formatting (orchestrator tier).",
  },
  classification: {
    share: 0.25,
    rationale:
      "Assumes 25% of remaining non-small classification traffic is binary/simple tagging safe for the cheapest tier.",
  },
};

export function computeRawModelCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputM * model.inputPer1M + outputM * model.outputPer1M;
}

function computeCacheSavingsForSlice(
  model: ModelSpec,
  requestsInSlice: number,
  avgInputTokens: number,
  repeatedPrefixShare: number
): number {
  if (
    repeatedPrefixShare <= 0 ||
    model.cacheReadPer1M === null ||
    model.cacheWritePer1M === null
  ) {
    return 0;
  }
  const prefixTokensM =
    (requestsInSlice * avgInputTokens * repeatedPrefixShare) / 1_000_000;
  const standardPrefixCost = prefixTokensM * model.inputPer1M;
  const effectiveCacheRate =
    CACHE_WRITE_REFRESH_FRACTION * model.cacheWritePer1M +
    (1 - CACHE_WRITE_REFRESH_FRACTION) * model.cacheReadPer1M;
  const cachedPrefixCost = prefixTokensM * effectiveCacheRate;
  return Math.max(0, standardPrefixCost - cachedPrefixCost);
}

/**
 * Computes caching and batch savings on a single model slice without double-counting.
 * Respects provider-specific stacking rules (e.g. Groq batch does not stack with caching).
 */
export function computeCachingAndBatchForSlice(
  model: ModelSpec,
  requestsInSlice: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixShare: number,
  batchEligibleShare: number
): { cachingSavings: number; batchSavings: number; finalSliceCost: number } {
  const baseCost = computeRawModelCost(
    model,
    requestsInSlice,
    avgInputTokens,
    avgOutputTokens
  );

  if (baseCost <= 0) {
    return { cachingSavings: 0, batchSavings: 0, finalSliceCost: 0 };
  }

  const effectiveBatchShare = model.supportsBatch ? batchEligibleShare : 0;
  const effectiveBatchDiscount = model.supportsBatch ? model.batchDiscount : 0;

  if (model.batchStacksWithCache || effectiveBatchShare === 0) {
    // Caching applies across 100% of requests first; batch discounts the remaining post-cache cost.
    const cachingSavings = Math.min(
      baseCost,
      computeCacheSavingsForSlice(
        model,
        requestsInSlice,
        avgInputTokens,
        repeatedPrefixShare
      )
    );
    const afterCache = baseCost - cachingSavings;
    const batchSavings = afterCache * effectiveBatchShare * effectiveBatchDiscount;
    return {
      cachingSavings,
      batchSavings,
      finalSliceCost: Math.max(0, afterCache - batchSavings),
    };
  }

  // Non-stacking provider (e.g. Groq): batch slice gets flat batch discount;
  // caching applies only to the non-batch (real-time) slice.
  const realtimeShare = 1 - effectiveBatchShare;
  const realtimeBase = baseCost * realtimeShare;
  const batchBase = baseCost * effectiveBatchShare;

  const cachingSavings = Math.min(
    realtimeBase,
    computeCacheSavingsForSlice(
      model,
      requestsInSlice * realtimeShare,
      avgInputTokens,
      repeatedPrefixShare
    )
  );
  const batchSavings = batchBase * effectiveBatchDiscount;
  const finalSliceCost = Math.max(0, baseCost - cachingSavings - batchSavings);

  return { cachingSavings, batchSavings, finalSliceCost };
}

function buildTradeOffText(
  candidate: ModelSpec,
  currentModel: ModelSpec,
  taskType: TaskType,
  candidateCost: number,
  currentCost: number
): string {
  const tier = candidate.taskTiers[taskType];
  const tierText =
    tier === 1 ? "Tier 1 (Frontier)" : tier === 2 ? "Tier 2 (Strong)" : "Tier 3 (Fast)";
  if (candidate.id === currentModel.id) {
    return `${tierText} · Current baseline model.`;
  }
  const pctDiff =
    currentCost > 0 ? Math.round(((currentCost - candidateCost) / currentCost) * 100) : 0;
  const savingsLabel =
    pctDiff > 0 ? `${pctDiff}% cheaper base price` : `${Math.abs(pctDiff)}% higher base price`;
  return `${tierText} · ${savingsLabel}. ${candidate.tierRationale}`;
}

export function analyzeWorkloadLine(line: WorkloadLine): LineCostResult {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model ID: ${line.modelId}`);
  }

  const currentMonthlyCost = computeRawModelCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  const maxTier = getMaxAllowedTier(line.qualityRequirement);
  const eligibleModels = MODELS.filter(
    (m) => m.taskTiers[line.taskType] <= maxTier
  )
    .map((model) => ({
      model,
      rawCost: computeRawModelCost(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ),
    }))
    .sort((a, b) => a.rawCost - b.rawCost);

  // Step 1: Model downgrade (only replace if strictly cheaper)
  const cheapestEligible = eligibleModels[0];
  const recommendedModel =
    cheapestEligible && cheapestEligible.rawCost < currentMonthlyCost - 1e-6
      ? cheapestEligible.model
      : currentModel;

  const afterDowngradeCost =
    recommendedModel.id === currentModel.id
      ? currentMonthlyCost
      : cheapestEligible.rawCost;
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // Step 2: Smart routing (only if recommended model isn't already smallest tier)
  const routingConfig = ROUTING_EASY_SHARE_BY_TASK[line.taskType];
  const smallCandidates = MODELS.filter(
    (m) => m.scaleTier === "small" && m.taskTiers[line.taskType] <= 3
  )
    .map((model) => ({
      model,
      rawCost: computeRawModelCost(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ),
    }))
    .sort((a, b) => a.rawCost - b.rawCost);

  const cheapestSmall = smallCandidates[0];
  let easyShare = 0;
  let routerModel: ModelSpec | null = null;
  let routingSavings = 0;
  let routingRationale =
    "Workload already runs on a small-tier model; no further split needed.";

  if (
    recommendedModel.scaleTier !== "small" &&
    cheapestSmall &&
    cheapestSmall.model.id !== recommendedModel.id &&
    cheapestSmall.rawCost < afterDowngradeCost
  ) {
    easyShare = routingConfig.share;
    routerModel = cheapestSmall.model;
    const afterRoutingCost =
      (1 - easyShare) * afterDowngradeCost + easyShare * cheapestSmall.rawCost;
    routingSavings = Math.max(0, afterDowngradeCost - afterRoutingCost);
    routingRationale = routingConfig.rationale;
  }

  // Step 3 & 4: Prompt caching & Batch pricing applied to the post-routing model slices
  const primaryRequests = line.requestsPerMonth * (1 - easyShare);
  const primaryStats = computeCachingAndBatchForSlice(
    recommendedModel,
    primaryRequests,
    line.avgInputTokens,
    line.avgOutputTokens,
    line.repeatedPrefixShare,
    line.batchEligibleShare
  );

  const routedRequests = line.requestsPerMonth * easyShare;
  const routedStats =
    routerModel && routedRequests > 0
      ? computeCachingAndBatchForSlice(
          routerModel,
          routedRequests,
          line.avgInputTokens,
          line.avgOutputTokens,
          line.repeatedPrefixShare,
          line.batchEligibleShare
        )
      : { cachingSavings: 0, batchSavings: 0, finalSliceCost: 0 };

  const cachingSavings = primaryStats.cachingSavings + routedStats.cachingSavings;
  const batchSavings = primaryStats.batchSavings + routedStats.batchSavings;
  const selfServeOptimizedCost = Math.max(
    0,
    primaryStats.finalSliceCost + routedStats.finalSliceCost
  );

  // Step 5: Meterline flat 20% committed capacity discount on top of optimized spend
  const committedCapacitySavings =
    selfServeOptimizedCost * METERLINE_COMMITTED_DISCOUNT;
  const optimizedMonthlyCost = Math.max(
    0,
    selfServeOptimizedCost - committedCapacitySavings
  );

  const monthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);

  // Top 3 model options comparison
  const topOptions: ModelOptionSummary[] = eligibleModels
    .slice(0, 3)
    .map(({ model, rawCost }) => ({
      modelId: model.id,
      modelName: model.name,
      providerLabel: model.providerLabel,
      monthlyCost: rawCost,
      qualityTier: model.taskTiers[line.taskType],
      tradeOff: buildTradeOffText(
        model,
        currentModel,
        line.taskType,
        rawCost,
        currentMonthlyCost
      ),
    }));

  // One-sentence human-readable reason
  const reasonParts: string[] = [];
  if (recommendedModel.id !== currentModel.id) {
    reasonParts.push(
      `Switch from ${currentModel.name} to ${recommendedModel.name} (Tier ${recommendedModel.taskTiers[line.taskType]} for ${line.taskType})`
    );
  } else {
    reasonParts.push(`Keep ${currentModel.name} as your primary model`);
  }
  if (routerModel && routingSavings > 0) {
    reasonParts.push(
      `route ${Math.round(easyShare * 100)}% of easy turns to ${routerModel.name}`
    );
  }
  if (cachingSavings > 0) {
    reasonParts.push("enable prefix caching on repeated system context");
  }
  if (batchSavings > 0) {
    reasonParts.push("move delay-tolerant traffic to Batch API");
  }
  const reason = `${reasonParts.join(", ")}, plus Meterline's 20% committed capacity rate.`;

  return {
    lineId: line.id,
    label: line.label,
    taskType: line.taskType,
    currentModelId: currentModel.id,
    currentModelName: currentModel.name,
    currentProviderLabel: currentModel.providerLabel,
    recommendedModelId: recommendedModel.id,
    recommendedModelName: recommendedModel.name,
    recommendedProviderLabel: recommendedModel.providerLabel,
    currentMonthlyCost,
    selfServeOptimizedCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsBreakdown: {
      downgrade: downgradeSavings,
      routing: routingSavings,
      caching: cachingSavings,
      batch: batchSavings,
      committedCapacity: committedCapacitySavings,
    },
    routingDetail: {
      assumedEasyShare: easyShare,
      smallModelId: routerModel ? routerModel.id : null,
      smallModelName: routerModel ? routerModel.name : null,
      rationale: routingRationale,
    },
    reason,
    topOptions,
    cachingTipApplicable: cachingSavings > 0,
  };
}

export function analyzeWorkload(lines: WorkloadLine[]): PortfolioCostReport {
  const lineResults = lines.map(analyzeWorkloadLine);

  const currentMonthlySpend = lineResults.reduce(
    (sum, l) => sum + l.currentMonthlyCost,
    0
  );
  const selfServeMonthlySpend = lineResults.reduce(
    (sum, l) => sum + l.selfServeOptimizedCost,
    0
  );
  const optimizedMonthlySpend = lineResults.reduce(
    (sum, l) => sum + l.optimizedMonthlyCost,
    0
  );
  const monthlySavings = Math.max(0, currentMonthlySpend - optimizedMonthlySpend);
  const annualSavings = monthlySavings * 12;
  const savingsPercent =
    currentMonthlySpend > 0 ? (monthlySavings / currentMonthlySpend) * 100 : 0;

  const leverTotals = lineResults.reduce(
    (acc, l) => ({
      downgrade: acc.downgrade + l.savingsBreakdown.downgrade,
      routing: acc.routing + l.savingsBreakdown.routing,
      caching: acc.caching + l.savingsBreakdown.caching,
      batch: acc.batch + l.savingsBreakdown.batch,
      committedCapacity:
        acc.committedCapacity + l.savingsBreakdown.committedCapacity,
    }),
    {
      downgrade: 0,
      routing: 0,
      caching: 0,
      batch: 0,
      committedCapacity: 0,
    }
  );

  let tierRecommendation: PortfolioCostReport["tierRecommendation"] = "standard";
  if (monthlySavings >= 1000) {
    tierRecommendation = "meterline_cta";
  } else if (monthlySavings < 50) {
    tierRecommendation = "low_savings_honest";
  }

  return {
    currentMonthlySpend,
    selfServeMonthlySpend,
    optimizedMonthlySpend,
    monthlySavings,
    annualSavings,
    savingsPercent,
    leverTotals,
    tierRecommendation,
    lines: lineResults,
    leverOrderExplanation:
      "Levers are applied sequentially without double-counting: (1) Model downgrade selects the cheapest model meeting your task quality tier, (2) Smart routing shifts easy requests to a small model, (3) Prompt caching discounts repeated input prefixes on the active models, (4) Batch pricing discounts delay-tolerant requests (non-stacking on Groq, disabled on DeepSeek), and (5) Meterline applies a flat 20% committed-capacity discount on the remaining bill.",
  };
}
