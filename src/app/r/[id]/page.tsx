import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MetermeLogo } from "@/components/MetermeLogo";
import { ResultsView } from "@/components/ResultsView";
import { getPublicReportById } from "@/lib/db";

export const dynamic = "force-dynamic";

function formatUsd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return { title: "Report not found — Meterme" };
  }

  const savingsMo = formatUsd(record.report.monthlySavings);
  const savingsYr = formatUsd(record.report.annualSavings);
  const currentMo = formatUsd(record.report.currentMonthlySpend);
  const optMo = formatUsd(record.report.optimizedMonthlySpend);

  const title = `Meterme audit: Save ${savingsMo}/mo (${savingsYr}/yr)`;
  const description = `Cut LLM API spend from ${currentMo}/mo to ${optMo}/mo across ${record.report.lines.length} workload(s) via downgrades, caching, batching, and routing.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    notFound();
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://meterme.joanathan.in"
  ).replace(/\/+$/, "");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-black/10 bg-[#F6F5F1]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="inline-flex items-center">
            <MetermeLogo size={26} />
          </Link>
          <Link
            href="/"
            className="rounded-md bg-[#141413] px-3.5 py-1.5 text-xs font-medium text-[#F6F5F1] transition-colors hover:bg-[#292524]"
          >
            Run your own audit
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <div className="mb-8 space-y-1.5">
          <h1 className="text-2xl font-medium tracking-[-0.03em] text-[#141413] sm:text-3xl">
            LLM API savings breakdown
          </h1>
          <p className="text-sm text-[#57534E]">
            Report{" "}
            <span className="font-mono text-xs text-[#141413]">{record.id}</span>{" "}
            · Generated{" "}
            {new Date(record.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}{" "}
            · Email and company name are hidden on public links.
          </p>
        </div>

        <ResultsView
          report={record.report}
          workload={record.workload}
          isPublicShare
          shareUrl={`${baseUrl}/r/${record.id}`}
        />
      </main>
    </div>
  );
}
