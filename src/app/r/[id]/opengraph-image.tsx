import { ImageResponse } from "next/og";
import { getPublicReportById } from "@/lib/db";

export const dynamic = "force-dynamic";
export const alt = "Meterme LLM Cost Audit Savings Card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function formatUsd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export default async function ReportOgImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  const annualSavings = record ? formatUsd(record.report.annualSavings) : "$0";
  const monthlySavings = record ? formatUsd(record.report.monthlySavings) : "$0";
  const currentMo = record ? formatUsd(record.report.currentMonthlySpend) : "$0";
  const optimizedMo = record
    ? formatUsd(record.report.optimizedMonthlySpend)
    : "$0";
  const pct = record ? Math.round(record.report.savingsPercent) : 0;
  const lineCount = record ? record.report.lines.length : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#10b981",
                color: "#022c22",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "24px",
              }}
            >
              M
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: "10px",
                fontSize: "26px",
                fontWeight: 700,
              }}
            >
              <span>Meterme</span>
              <span style={{ color: "#94a3b8", fontWeight: 400 }}>
                by Meterline
              </span>
            </div>
          </div>
          <div
            style={{
              fontSize: "18px",
              color: "#34d399",
              border: "1px solid #065f46",
              backgroundColor: "#064e3b",
              padding: "8px 16px",
              borderRadius: "999px",
            }}
          >
            LLM Cost Audit
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ fontSize: "24px", color: "#94a3b8" }}>
            Potential annual LLM API savings
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "88px",
              fontWeight: 800,
              color: "#34d399",
              lineHeight: 1.05,
            }}
          >
            {`${annualSavings}/yr`}
          </div>
          <div style={{ display: "flex", fontSize: "30px", color: "#e2e8f0" }}>
            {`${monthlySavings}/mo saved (${pct}% reduction across ${lineCount} ${
              lineCount === 1 ? "workload" : "workloads"
            })`}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "32px",
            borderTop: "1px solid #334155",
            paddingTop: "28px",
            fontSize: "22px",
            color: "#cbd5e1",
          }}
        >
          <div style={{ display: "flex", gap: "8px" }}>
            <span>Current spend:</span>
            <strong style={{ color: "#ffffff" }}>{`${currentMo}/mo`}</strong>
          </div>
          <div>→</div>
          <div style={{ display: "flex", gap: "8px" }}>
            <span>Optimized spend:</span>
            <strong style={{ color: "#34d399" }}>{`${optimizedMo}/mo`}</strong>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
