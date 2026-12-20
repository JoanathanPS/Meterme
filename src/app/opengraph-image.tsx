import { ImageResponse } from "next/og";

export const alt = "Meterme — LLM API Cost Optimizer by Meterline";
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
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "46px",
              height: "46px",
              borderRadius: "10px",
              backgroundColor: "#10b981",
              color: "#022c22",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: "26px",
            }}
          >
            M
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "10px",
              fontSize: "28px",
              fontWeight: 700,
            }}
          >
            <span>Meterme</span>
            <span style={{ color: "#94a3b8", fontWeight: 400 }}>
              by Meterline
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "64px", fontWeight: 800, lineHeight: 1.1 }}>
            Stop paying flagship prices for routine LLM calls.
          </div>
          <div style={{ fontSize: "28px", color: "#94a3b8" }}>
            Deterministic cost math across OpenAI, Anthropic, Gemini, Mistral,
            DeepSeek & Groq.
          </div>
        </div>

        <div style={{ fontSize: "22px", color: "#34d399" }}>
          Free · No login required · Model downgrade · Caching · Batch · Routing
        </div>
      </div>
    ),
    { ...size }
  );
}
