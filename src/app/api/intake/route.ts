import { NextResponse } from "next/server";
import { z } from "zod";
import {
  INTAKE_MAX_CHARS,
  canSpendOnLlm,
  enforceRateLimit,
  extractClientIp,
  trackLlmSpend,
} from "@/lib/guardrails";
import { runGeminiIntake } from "@/lib/intake";

const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Describe your workload in at least 10 characters.")
    .max(
      INTAKE_MAX_CHARS,
      `Keep your description under ${INTAKE_MAX_CHARS} characters.`
    ),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", fallbackToManual: true },
      { status: 400 }
    );
  }

  const parsed = IntakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid input.",
        fallbackToManual: false,
      },
      { status: 400 }
    );
  }

  const ip = extractClientIp(request);
  const rate = await enforceRateLimit("intake", ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many AI intake requests from your IP. Please use the manual form below—no AI needed.",
        fallbackToManual: true,
      },
      { status: 429 }
    );
  }

  const cap = await canSpendOnLlm();
  if (!cap.allowed) {
    return NextResponse.json(
      {
        error:
          "Daily AI intake spend cap ($5.00/day) reached. Switched to the manual form below—all cost calculations still work offline.",
        fallbackToManual: true,
      },
      { status: 429 }
    );
  }

  const result = await runGeminiIntake(parsed.data.description);
  if (result.promptTokens > 0 || result.outputTokens > 0) {
    await trackLlmSpend(result.promptTokens, result.outputTokens);
  }

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        fallbackToManual: true,
      },
      { status: 422 }
    );
  }

  return NextResponse.json({
    lines: result.data.lines,
    notes: result.data.notes ?? null,
  });
}
