import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://meterme.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "Meterme by Meterline — Cut Your LLM API Bill Without Guessing",
  description:
    "Audit your LLM API spend across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq. Deterministic savings from model downgrades, prompt caching, batching, and routing.",
  openGraph: {
    title: "Meterme — LLM API Cost Optimizer by Meterline",
    description:
      "Describe your LLM workload in plain English and get an instant, source-backed cost breakdown across 6 providers.",
    type: "website",
    siteName: "Meterme",
  },
  twitter: {
    card: "summary_large_image",
    title: "Meterme — LLM API Cost Optimizer by Meterline",
    description:
      "See how much you can save on LLM API tokens with deterministic math across 6 providers.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900 font-sans selection:bg-emerald-100 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}
