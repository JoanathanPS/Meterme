import type { PortfolioCostReport } from "./cost-engine";

function formatUsd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export async function sendReportEmail(params: {
  to: string;
  reportUrl: string;
  report: PortfolioCostReport;
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "Meterme <meterme@joanathan.in>";

  if (!apiKey) {
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  const savingsMo = formatUsd(params.report.monthlySavings);
  const savingsYr = formatUsd(params.report.annualSavings);
  const currentMo = formatUsd(params.report.currentMonthlySpend);
  const optimizedMo = formatUsd(params.report.optimizedMonthlySpend);

  const lineSummary = params.report.lines
    .map(
      (l) =>
        `• ${l.label}: ${l.currentModelName} (${formatUsd(l.currentMonthlyCost)}/mo) -> ${l.recommendedModelName} (${formatUsd(l.optimizedMonthlyCost)}/mo)`
    )
    .join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <h2 style="margin-bottom: 8px;">Your Meterme LLM Cost Audit</h2>
      <p style="color: #475569; margin-top: 0;">Here is the breakdown you generated with Meterme by Meterline.</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 16px 0;">
        <p style="margin: 0 0 6px;"><strong>Current spend:</strong> ${currentMo}/mo</p>
        <p style="margin: 0 0 6px;"><strong>Optimized spend:</strong> ${optimizedMo}/mo</p>
        <p style="margin: 0; color: #059669; font-size: 18px;"><strong>Potential savings: ${savingsMo}/mo (${savingsYr}/yr)</strong></p>
      </div>
      <p style="margin-bottom: 16px;">
        <a href="${params.reportUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600;">
          Open your shareable report →
        </a>
      </p>
      <p style="font-size: 13px; color: #475569; white-space: pre-line;">${lineSummary}</p>
      ${
        params.report.tierRecommendation === "meterline_cta"
          ? `<p style="font-size: 13px; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 12px; border-radius: 8px;">Saving over $1,000/month? Reply to this email to book a 15-minute Meterline committed-capacity & routing walkthrough.</p>`
          : ""
      }
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="font-size: 12px; color: #64748b;">Public link (email & company stripped): ${params.reportUrl}</p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: `Your Meterme LLM audit: ${savingsMo}/mo potential savings`,
        html,
        text: `Your Meterme LLM Cost Audit\n\nCurrent: ${currentMo}/mo\nOptimized: ${optimizedMo}/mo\nPotential savings: ${savingsMo}/mo (${savingsYr}/yr)\n\nView report: ${params.reportUrl}\n\n${lineSummary}`,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return { sent: false, error: `Resend ${res.status}: ${errText.slice(0, 120)}` };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Email delivery failed",
    };
  }
}
