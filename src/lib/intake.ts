import { MODELS } from "./models";
import { IntakeResponseSchema, type WorkloadLine } from "./schema";

export const INTAKE_MODEL_ID = "gemini-3.5-flash-lite";

const MODEL_MENU_TEXT = MODELS.map(
  (m) => `- "${m.id}" (${m.name}, ${m.providerLabel}, ${m.scaleTier})`
).join("\n");

export const INTAKE_SYSTEM_PROMPT = `You are a workload parser for Meterme, an LLM API cost optimizer.
Convert the user's plain-English description of their LLM API usage into a strict JSON object matching this schema:
{
  "lines": [
    {
      "label": string (short name for this workload, e.g. "Support chat bot"),
      "modelId": string (MUST be one of the exact IDs listed below),
      "requestsPerMonth": integer (>= 1),
      "avgInputTokens": integer (>= 1),
      "avgOutputTokens": integer (>= 1),
      "taskType": "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic",
      "qualityRequirement": "must_stay_frontier" | "good_enough" | "cheapest_that_works",
      "repeatedPrefixShare": number between 0 and 0.95 (share of input that is a repeated system prompt or shared context),
      "batchEligibleShare": number between 0 and 1 (share of requests that can wait up to 24 hours),
      "inferredFields": string[] (names of fields you had to estimate because the user did not state exact numbers, chosen from: ["modelId", "requestsPerMonth", "avgInputTokens", "avgOutputTokens", "taskType", "qualityRequirement", "repeatedPrefixShare", "batchEligibleShare"])
    }
  ],
  "notes": string (optional 1-sentence clarification of key assumptions)
}

Allowed modelId values:
${MODEL_MENU_TEXT}

Rules:
1. Map informal model references (e.g. "GPT-4", "GPT-4o", "Claude Sonnet", "Gemini Pro", "Llama") to the closest current modelId in the allowed list and include "modelId" in inferredFields.
2. When token counts are not explicitly given, infer realistic defaults by task type (e.g. chat: ~1500 in / ~350 out; classification: ~600 in / ~60 out; summarisation: ~3500 in / ~400 out; code: ~2500 in / ~800 out; rag: ~3000 in / ~400 out; agentic: ~4000 in / ~700 out) and mark "avgInputTokens" and "avgOutputTokens" in inferredFields.
3. If the user says "long system prompt" or "shared docs", set repeatedPrefixShare around 0.5–0.75; if unmentioned, use 0.2 and mark "repeatedPrefixShare" inferred.
4. If the user says "nightly", "offline", or "batch", set batchEligibleShare to 1.0 (or partial if mixed); if real-time chat, use 0 and mark "batchEligibleShare" inferred unless clearly stated.
5. Output ONLY valid JSON. Do not calculate prices or savings.`;

export interface ParsedIntakeResult {
  lines: WorkloadLine[];
  notes?: string;
}

export function parseAndValidateIntakeJson(
  rawText: string
): { ok: true; data: ParsedIntakeResult } | { ok: false; error: string } {
  const trimmed = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: "Model output was not valid JSON." };
  }

  const validated = IntakeResponseSchema.safeParse(parsedUnknown);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    return {
      ok: false,
      error: `Invalid workload schema: ${firstIssue?.path.join(".") || "root"} — ${firstIssue?.message || "validation failed"}`,
    };
  }

  const linesWithIds: WorkloadLine[] = validated.data.lines.map((line, idx) => ({
    ...line,
    id: `intake-${idx + 1}-${Math.random().toString(36).slice(2, 7)}`,
    inferredFields: Array.from(new Set(line.inferredFields ?? [])),
  }));

  return {
    ok: true,
    data: {
      lines: linesWithIds,
      notes: validated.data.notes,
    },
  };
}

export async function runGeminiIntake(description: string): Promise<{
  ok: true;
  data: ParsedIntakeResult;
  promptTokens: number;
  outputTokens: number;
} | {
  ok: false;
  error: string;
  promptTokens: number;
  outputTokens: number;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      error: "AI intake is not configured on this server.",
      promptTokens: 0,
      outputTokens: 0,
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${INTAKE_MODEL_ID}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(9000),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: INTAKE_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: description }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1400,
          responseMimeType: "application/json",
        },
      }),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return {
      ok: false,
      error: isTimeout
        ? "AI intake timed out. Please use the manual form."
        : "Could not reach the AI intake service.",
      promptTokens: 0,
      outputTokens: 0,
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: `AI intake unavailable (status ${response.status}). Use the manual form below.`,
      promptTokens: 0,
      outputTokens: 0,
    };
  }

  const json = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
    };
  };

  const promptTokens = Number(json.usageMetadata?.promptTokenCount ?? 500);
  const outputTokens = Number(json.usageMetadata?.candidatesTokenCount ?? 300);
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

  if (!rawText) {
    return {
      ok: false,
      error: "AI intake returned an empty response.",
      promptTokens,
      outputTokens,
    };
  }

  const validated = parseAndValidateIntakeJson(rawText);
  if (!validated.ok) {
    return {
      ok: false,
      error: validated.error,
      promptTokens,
      outputTokens,
    };
  }

  return {
    ok: true,
    data: validated.data,
    promptTokens,
    outputTokens,
  };
}
