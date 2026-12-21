import { ImageResponse } from "next/og";

export const alt = "Meterme — LLM API Cost & Routing Audit";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function RootOgImage() {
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
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <svg
            width="42"
            height="42"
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
              gap: "12px",
              fontSize: "30px",
              fontWeight: 600,
            }}
          >
            <span>Meterme</span>
            <span style={{ color: "#57534E", fontWeight: 400, fontSize: "22px" }}>
              by Meterline
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "62px",
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
            }}
          >
            Find what your LLM API bill should actually cost.
          </div>
          <div style={{ display: "flex", fontSize: "26px", color: "#57534E" }}>
            Deterministic savings math across OpenAI, Anthropic, Gemini, Mistral,
            DeepSeek, and Groq.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            borderTop: "1px solid rgba(20,20,19,0.14)",
            paddingTop: "24px",
            fontSize: "21px",
            color: "#166534",
            fontWeight: 500,
          }}
        >
          Free · No login required · Zero double-counting
        </div>
      </div>
    ),
    { ...size }
  );
}
