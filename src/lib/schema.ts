import { z } from "zod";
import { MODELS } from "./models";

const validModelIds = new Set(MODELS.map((m) => m.id));

export const TaskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
]);

export const QualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1, "Give this workload a short name").max(100),
  modelId: z
    .string()
    .refine((id) => validModelIds.has(id), "Unsupported model ID"),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(200_000),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixShare: z.number().min(0).max(0.95),
  batchEligibleShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string()).optional(),
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const IntakeResponseSchema = z.object({
  lines: z.array(WorkloadLineSchema.omit({ id: true })).min(1).max(10),
  notes: z.string().max(300).optional(),
});

export const WorkloadAnalysisRequestSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(20),
});

export const MonthlySpendBandSchema = z.enum([
  "under_100",
  "100_1000",
  "1000_10000",
  "over_10000",
]);

export const LeadCaptureSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(180),
  companyName: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(80).optional().default(""),
  monthlySpendBand: MonthlySpendBandSchema.optional(),
  alertOnly: z.boolean().optional().default(false),
  lines: z.array(WorkloadLineSchema).min(1).max(20),
});

export type LeadCaptureInput = z.infer<typeof LeadCaptureSchema>;
