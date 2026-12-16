export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type ModelScaleTier = "flagship" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export type QualityTier = 1 | 2 | 3;

export interface ModelSpec {
  id: string;
  name: string;
  provider: ProviderId;
  providerLabel: string;
  scaleTier: ModelScaleTier;
  /** Standard input price in USD per 1M tokens */
  inputPer1M: number;
  /** Standard output price in USD per 1M tokens */
  outputPer1M: number;
  /** Prompt cache write price in USD per 1M tokens (null if no caching) */
  cacheWritePer1M: number | null;
  /** Prompt cache read price in USD per 1M tokens (null if no caching) */
  cacheReadPer1M: number | null;
  /** Whether provider supports Batch API discount */
  supportsBatch: boolean;
  /** Batch discount fraction (e.g. 0.5 = 50% off standard rates) */
  batchDiscount: number;
  /** Whether batch and prompt caching discounts can stack */
  batchStacksWithCache: boolean;
  /** Task-specific quality tier (1 = Frontier, 2 = Strong, 3 = Fast/Efficient) */
  taskTiers: Record<TaskType, QualityTier>;
  /** Short evidence note for UI tooltips */
  tierRationale: string;
  pricingUrl: string;
}

export const PROVIDERS: Array<{ id: ProviderId; label: string }> = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "google", label: "Google (Gemini)" },
  { id: "mistral", label: "Mistral" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "groq", label: "Groq (Open-Weight)" },
];

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / Assistant",
  classification: "Classification / Extraction",
  summarisation: "Summarisation",
  code: "Code Generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / Multi-step",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};

export const MODELS: ModelSpec[] = [
  // OpenAI
  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "openai",
    providerLabel: "OpenAI",
    scaleTier: "flagship",
    inputPer1M: 8.0,
    outputPer1M: 40.0,
    cacheWritePer1M: 10.0,
    cacheReadPer1M: 0.4,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 1,
      classification: 1,
      summarisation: 1,
      code: 1,
      rag: 1,
      agentic: 1,
    },
    tierRationale: "Top Intelligence Index v5 & Terminal-Bench 4.1 frontier tier.",
    pricingUrl: "https://openai.com/api/pricing",
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
    providerLabel: "OpenAI",
    scaleTier: "mid",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cacheWritePer1M: 2.5,
    cacheReadPer1M: 0.1,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 1,
      classification: 1,
      summarisation: 1,
      code: 2,
      rag: 1,
      agentic: 2,
    },
    tierRationale: "Frontier-grade chat/RAG at 4x lower cost than Astra; Tier 2 for complex agentic coding.",
    pricingUrl: "https://openai.com/api/pricing",
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "openai",
    providerLabel: "OpenAI",
    scaleTier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cacheWritePer1M: 0.125,
    cacheReadPer1M: 0.01,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 3,
      classification: 1,
      summarisation: 2,
      code: 3,
      rag: 2,
      agentic: 3,
    },
    tierRationale: "High-volume OpenAI budget tier; Tier 1 accuracy on structured classification/extraction.",
    pricingUrl: "https://openai.com/api/pricing",
  },

  // Anthropic
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    scaleTier: "flagship",
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cacheWritePer1M: 5.0,
    cacheReadPer1M: 0.2,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 1,
      classification: 1,
      summarisation: 1,
      code: 1,
      rag: 1,
      agentic: 1,
    },
    tierRationale: "Anthropic flagship for deep code synthesis and multi-step agent harnesses.",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    scaleTier: "mid",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cacheWritePer1M: 2.5,
    cacheReadPer1M: 0.1,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 1,
      classification: 1,
      summarisation: 1,
      code: 1,
      rag: 1,
      agentic: 2,
    },
    tierRationale: "Workhorse Tier 1 coding and chat model at half Opus pricing.",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    scaleTier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cacheWritePer1M: 0.125,
    cacheReadPer1M: 0.01,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 2,
      classification: 1,
      summarisation: 2,
      code: 3,
      rag: 2,
      agentic: 3,
    },
    tierRationale: "Fast, low-cost Anthropic model; ideal for extraction, routing, and concise chat.",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },

  // Google (Gemini)
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    provider: "google",
    providerLabel: "Google (Gemini)",
    scaleTier: "flagship",
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cacheWritePer1M: 5.0,
    cacheReadPer1M: 0.2,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 1,
      classification: 1,
      summarisation: 1,
      code: 1,
      rag: 1,
      agentic: 1,
    },
    tierRationale: "Google flagship reasoning model with 95% cache read discount.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    provider: "google",
    providerLabel: "Google (Gemini)",
    scaleTier: "mid",
    inputPer1M: 1.5,
    outputPer1M: 7.5,
    cacheWritePer1M: 1.875,
    cacheReadPer1M: 0.075,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 1,
      classification: 1,
      summarisation: 1,
      code: 2,
      rag: 1,
      agentic: 2,
    },
    tierRationale: "High-speed Gemini 4 Flash tier; strong Tier 1 chat/RAG and 95% cache savings.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "gemini-2.5-flash-lite",
    name: "Gemini 2.5 Flash-Lite",
    provider: "google",
    providerLabel: "Google (Gemini)",
    scaleTier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    cacheWritePer1M: 0.1,
    cacheReadPer1M: 0.01,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 3,
      classification: 1,
      summarisation: 2,
      code: 3,
      rag: 2,
      agentic: 3,
    },
    tierRationale: "Lowest-cost Google tier ($0.10/$0.40) for high-volume classification and summarisation.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },

  // Mistral
  {
    id: "mistral-large-4",
    name: "Mistral Large 4",
    provider: "mistral",
    providerLabel: "Mistral",
    scaleTier: "flagship",
    inputPer1M: 1.36,
    outputPer1M: 4.18,
    cacheWritePer1M: 1.36,
    cacheReadPer1M: 0.14,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 2,
      classification: 1,
      summarisation: 1,
      code: 2,
      rag: 2,
      agentic: 2,
    },
    tierRationale: "Mistral 1M-context flagship; Tier 1 summarisation and Tier 2 general reasoning.",
    pricingUrl: "https://docs.mistral.ai/en/inference/pricing",
  },
  {
    id: "mistral-small-4",
    name: "Mistral Small 4",
    provider: "mistral",
    providerLabel: "Mistral",
    scaleTier: "mid",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheWritePer1M: 0.15,
    cacheReadPer1M: 0.015,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 3,
      classification: 1,
      summarisation: 2,
      code: 3,
      rag: 2,
      agentic: 3,
    },
    tierRationale: "Compact 256K-context model for structured extraction and lightweight RAG.",
    pricingUrl: "https://docs.mistral.ai/en/inference/pricing",
  },
  {
    id: "ministral-3b-2512",
    name: "Ministral 3 (3B)",
    provider: "mistral",
    providerLabel: "Mistral",
    scaleTier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    cacheWritePer1M: 0.1,
    cacheReadPer1M: 0.01,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    taskTiers: {
      chat: 3,
      classification: 2,
      summarisation: 3,
      code: 3,
      rag: 3,
      agentic: 3,
    },
    tierRationale: "Ultra-low output cost ($0.10/1M) for high-volume simple routing and tagging.",
    pricingUrl: "https://docs.mistral.ai/en/inference/pricing",
  },

  // DeepSeek
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    scaleTier: "flagship",
    inputPer1M: 0.66,
    outputPer1M: 1.98,
    cacheWritePer1M: 0.66,
    cacheReadPer1M: 0.022,
    supportsBatch: false,
    batchDiscount: 0,
    batchStacksWithCache: false,
    taskTiers: {
      chat: 1,
      classification: 1,
      summarisation: 1,
      code: 1,
      rag: 1,
      agentic: 2,
    },
    tierRationale: "Off-peak list pricing; competitive Tier 1 coding/reasoning with 96.7% cache hit discount.",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  {
    id: "deepseek-flash",
    name: "DeepSeek Flash (V4.1)",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    scaleTier: "small",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheWritePer1M: 0.15,
    cacheReadPer1M: 0.003,
    supportsBatch: false,
    batchDiscount: 0,
    batchStacksWithCache: false,
    taskTiers: {
      chat: 2,
      classification: 1,
      summarisation: 2,
      code: 2,
      rag: 2,
      agentic: 3,
    },
    tierRationale: "Off-peak list pricing; ultra-cheap $0.003/1M cache reads for repeated prompts.",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },

  // Groq (Hosted Open-Weight)
  {
    id: "openai/gpt-oss-120b",
    name: "GPT-OSS 120B (Groq)",
    provider: "groq",
    providerLabel: "Groq (Open-Weight)",
    scaleTier: "flagship",
    inputPer1M: 0.33,
    outputPer1M: 0.71,
    cacheWritePer1M: 0.33,
    cacheReadPer1M: 0.165,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    taskTiers: {
      chat: 2,
      classification: 1,
      summarisation: 2,
      code: 2,
      rag: 2,
      agentic: 2,
    },
    tierRationale: "500 tok/s hosted open-weight flagship on Groq; strong Tier 2 all-rounder.",
    pricingUrl: "https://console.groq.com/docs/models",
  },
  {
    id: "llama-4-maverick-17b-128e-instruct",
    name: "Llama 4 Maverick (Groq)",
    provider: "groq",
    providerLabel: "Groq (Open-Weight)",
    scaleTier: "mid",
    inputPer1M: 0.2,
    outputPer1M: 0.6,
    cacheWritePer1M: 0.2,
    cacheReadPer1M: 0.1,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    taskTiers: {
      chat: 2,
      classification: 1,
      summarisation: 2,
      code: 2,
      rag: 2,
      agentic: 3,
    },
    tierRationale: "17B-active/128-expert MoE open-weight model for fast RAG and classification.",
    pricingUrl: "https://groq.com/pricing/",
  },
  {
    id: "llama-4-scout-17b-16e-instruct",
    name: "Llama 4 Scout (Groq)",
    provider: "groq",
    providerLabel: "Groq (Open-Weight)",
    scaleTier: "small",
    inputPer1M: 0.11,
    outputPer1M: 0.34,
    cacheWritePer1M: 0.11,
    cacheReadPer1M: 0.055,
    supportsBatch: true,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    taskTiers: {
      chat: 3,
      classification: 1,
      summarisation: 2,
      code: 3,
      rag: 2,
      agentic: 3,
    },
    tierRationale: "Lightweight MoE open-weight tier; strong price-performance on extraction & summaries.",
    pricingUrl: "https://groq.com/pricing/",
  },
];

export function getModelById(id: string): ModelSpec | undefined {
  return MODELS.find((m) => m.id === id);
}

export function getMaxAllowedTier(req: QualityRequirement): QualityTier {
  switch (req) {
    case "must_stay_frontier":
      return 1;
    case "good_enough":
      return 2;
    case "cheapest_that_works":
      return 3;
  }
}
