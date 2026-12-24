import type { Metadata } from "next";
import { IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://meterme.joanathan.in";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "Meterme — LLM API Cost & Routing Audit",
  description:
    "Find what your LLM API bill should actually cost across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq using deterministic pricing math.",
  openGraph: {
    title: "Meterme — LLM API Cost & Routing Audit",
    description:
      "Describe your LLM API workload in plain English and get a deterministic, source-backed cost breakdown across six providers.",
    type: "website",
    siteName: "Meterme",
  },
  twitter: {
    card: "summary_large_image",
    title: "Meterme — LLM API Cost & Routing Audit",
    description:
      "Deterministic LLM API cost math across six providers—zero guesswork, no login required.",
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
      className={`${ibmPlexSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F5F1] text-[#141413] font-sans">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
