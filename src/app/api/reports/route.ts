import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { analyzeWorkload } from "@/lib/cost-engine";
import { isDatabaseConfigured, saveReport } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { enforceRateLimit, extractClientIp } from "@/lib/guardrails";
import { LeadCaptureSchema } from "@/lib/schema";

function getBaseUrl(request: Request): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const ip = extractClientIp(request);
  const rate = await enforceRateLimit("lead", ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many report saves from this IP. Please try again later." },
      { status: 429 }
    );
  }

  const parsed = LeadCaptureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid form data." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Report storage database is not configured." },
      { status: 503 }
    );
  }

  // Always re-run deterministic calculation on the server
  const report = analyzeWorkload(parsed.data.lines);
  const id = randomBytes(7).toString("base64url").slice(0, 10);

  await saveReport({
    id,
    email: parsed.data.email,
    companyName: parsed.data.companyName,
    role: parsed.data.role,
    monthlySpendBand: parsed.data.monthlySpendBand,
    alertOnly: parsed.data.alertOnly,
    workload: parsed.data.lines,
    report,
  });

  const baseUrl = getBaseUrl(request);
  const reportUrl = `${baseUrl}/r/${id}`;

  const emailResult = await sendReportEmail({
    to: parsed.data.email,
    reportUrl,
    report,
  });

  return NextResponse.json({
    id,
    reportUrl,
    emailSent: emailResult.sent,
    emailNote: emailResult.sent
      ? "Report link emailed."
      : "Report saved! Shareable URL is ready below.",
  });
}
