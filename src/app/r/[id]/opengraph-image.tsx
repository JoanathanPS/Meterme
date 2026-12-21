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
          backgroundColor: "#F6F5F1",
          color: "#141413",
          padding: "60px 72px",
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
            <svg
              width="38"
              height="38"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="1"
                y="1"
                width="26"
                height="26"
                rx="6"
                stroke="#141413"
                strokeWidth="1.75"
              />
              <path
                d="M7 18.5A7.5 7.5 0 0 1 21 18.5"
                stroke="#141413"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <line
                x1="14"
                y1="18.5"
                x2="10.2"
                y2="13.6"
                stroke="#166534"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="14" cy="18.5" r="1.75" fill="#141413" />
            </svg>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: "10px",
                fontSize: "26px",
                fontWeight: 600,
              }}
            >
              <span>Meterme</span>
              <span style={{ color: "#57534E", fontWeight: 400, fontSize: "20px" }}>
                by Meterline
              </span>
            </div>
          </div>
          <div style={{ display: "flex", fontSize: "18px", color: "#57534E" }}>
            {`Report ${id}`}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", fontSize: "24px", color: "#57534E" }}>
            Projected annual LLM API savings
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "88px",
              fontWeight: 600,
              color: "#166534",
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
            }}
          >
            {`${annualSavings}/yr`}
          </div>
          <div style={{ display: "flex", fontSize: "28px", color: "#44403C" }}>
            {`${monthlySavings}/mo lower (${pct}% cut across ${lineCount} ${
              lineCount === 1 ? "workload" : "workloads"
            })`}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "32px",
            borderTop: "1px solid rgba(20,20,19,0.14)",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#57534E",
          }}
        >
          <div style={{ display: "flex", gap: "8px" }}>
            <span>Current bill:</span>
            <strong style={{ color: "#141413" }}>{`${currentMo}/mo`}</strong>
          </div>
          <div>→</div>
          <div style={{ display: "flex", gap: "8px" }}>
            <span>Optimized bill:</span>
            <strong style={{ color: "#166534" }}>{`${optimizedMo}/mo`}</strong>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
