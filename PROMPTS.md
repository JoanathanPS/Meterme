# Prompts & Structured Intake Design

AI is used in **exactly one place** in Meterme: `POST /api/intake` (`src/lib/intake.ts`), translating messy plain-English descriptions into structured workload rows that the user reviews and edits before deterministic calculation.

## Model Configuration
- **Model:** `gemini-3.5-flash-lite`
- **Temperature:** `0.1` (deterministic extraction, minimal hallucination)
- **Response MIME Type:** `application/json`
- **Max Output Tokens:** `1400`
- **Timeout:** `9000ms` (`AbortSignal.timeout`)

## Full System Prompt (`INTAKE_SYSTEM_PROMPT` in `src/lib/intake.ts`)

```text
You are a workload parser for Meterme, an LLM API cost optimizer.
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
- "gpt-6.3-astra" (GPT-6.3 Astra, OpenAI, flagship)
- "gpt-6.2-sol" (GPT-6.2 Sol, OpenAI, mid)
- "gpt-6-luna" (GPT-6 Luna, OpenAI, small)
- "claude-opus-5-5" (Claude Opus 5.5, Anthropic, flagship)
- "claude-sonnet-5-5" (Claude Sonnet 5.5, Anthropic, mid)
- "claude-haiku-5-5" (Claude Haiku 5.5, Anthropic, small)
- "gemini-4-carbon" (Gemini 4 Carbon, Google (Gemini), flagship)
- "gemini-4-hydrogen" (Gemini 4 Hydrogen, Google (Gemini), mid)
- "gemini-2.5-flash-lite" (Gemini 2.5 Flash-Lite, Google (Gemini), small)
- "mistral-large-4" (Mistral Large 4, Mistral, flagship)
- "mistral-small-4" (Mistral Small 4, Mistral, mid)
- "ministral-3b-2512" (Ministral 3 (3B), Mistral, small)
- "deepseek-v4-pro" (DeepSeek V4 Pro, DeepSeek, flagship)
- "deepseek-flash" (DeepSeek Flash (V4.1), DeepSeek, small)
- "openai/gpt-oss-120b" (GPT-OSS 120B (Groq), Groq (Open-Weight), flagship)
- "llama-4-maverick-17b-128e-instruct" (Llama 4 Maverick (Groq), Groq (Open-Weight), mid)
- "llama-4-scout-17b-16e-instruct" (Llama 4 Scout (Groq), Groq (Open-Weight), small)

Rules:
1. Map informal model references (e.g. "GPT-4", "GPT-4o", "Claude Sonnet", "Gemini Pro", "Llama") to the closest current modelId in the allowed list and include "modelId" in inferredFields.
2. When token counts are not explicitly given, infer realistic defaults by task type (e.g. chat: ~1500 in / ~350 out; classification: ~600 in / ~60 out; summarisation: ~3500 in / ~400 out; code: ~2500 in / ~800 out; rag: ~3000 in / ~400 out; agentic: ~4000 in / ~700 out) and mark "avgInputTokens" and "avgOutputTokens" in inferredFields.
3. If the user says "long system prompt" or "shared docs", set repeatedPrefixShare around 0.5–0.75; if unmentioned, use 0.2 and mark "repeatedPrefixShare" inferred.
4. If the user says "nightly", "offline", or "batch", set batchEligibleShare to 1.0 (or partial if mixed); if real-time chat, use 0 and mark "batchEligibleShare" inferred unless clearly stated.
5. Output ONLY valid JSON. Do not calculate prices or savings.
```

## Output Validation Schema (`src/lib/schema.ts`)

`parseAndValidateIntakeJson()` strips accidental Markdown fences, parses JSON, and validates strictly against `IntakeResponseSchema` (Zod):
- `lines`: 1–10 items
- `modelId`: checked against the `Set` of valid catalog IDs in `MODELS`
- `requestsPerMonth`: integer `1 .. 1,000,000,000`
- `avgInputTokens`: integer `1 .. 2,000,000`
- `avgOutputTokens`: integer `1 .. 200,000`
- `repeatedPrefixShare`: `0 .. 0.95`
- `batchEligibleShare`: `0 .. 1`

## Why Written This Way & What Failed Earlier

1. **Injecting exact catalog IDs dynamically (`MODEL_MENU_TEXT`):** Early prompts simply asked for "OpenAI or Anthropic model names," which caused the model to emit legacy or display names like `"GPT-4o"` or `"Claude 3.5 Sonnet"` that failed strict catalog lookup. Injecting the exact allowlisted IDs plus explicit mapping rule #1 fixed schema rejection.
2. **Task-specific token priors:** Without concrete priors in rule #2, vague descriptions like `"a nightly job that tags 200k tickets"` produced wildly inconsistent token estimates (sometimes 100 tokens, sometimes 4,000) or returned `null`. Providing per-task baselines and requiring `inferredFields` keeps estimates grounded while signaling uncertainty to the user.
3. **Explicitly banning price math in the prompt:** Even with `responseMimeType: "application/json"`, early prompt drafts occasionally appended commentary or estimated dollar fields inside `"notes"`. Adding `"Do not calculate prices or savings"` keeps all financial arithmetic cleanly isolated in deterministic TypeScript.
