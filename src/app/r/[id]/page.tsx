import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
    return {
      title: "Report not found — Meterme",
    };
  }

  const savingsMo = formatUsd(record.report.monthlySavings);
  const savingsYr = formatUsd(record.report.annualSavings);
  const currentMo = formatUsd(record.report.currentMonthlySpend);
  const optMo = formatUsd(record.report.optimizedMonthlySpend);

  const title = `Meterme Audit: Save ${savingsMo}/mo (${savingsYr}/yr) on LLM APIs`;
  const description = `Cut LLM spend from ${currentMo}/mo to ${optMo}/mo across ${record.report.lines.length} workload(s) via model downgrades, caching, batching & routing.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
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
    process.env.NEXT_PUBLIC_APP_URL || "https://meterme.vercel.app"
  ).replace(/\/+$/, "");

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 font-mono text-sm font-bold text-emerald-400">
              M
            </span>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                Meterme
              </span>
              <span className="ml-1.5 text-xs font-medium text-slate-500">
                by Meterline
              </span>
            </div>
          </Link>
          <Link
            href="/"
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Run your own audit
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Shared Public Cost Report · ID {record.id}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            LLM API Savings Breakdown
          </h1>
          <p className="text-sm text-slate-600">
            Generated {new Date(record.createdAt).toLocaleDateString("en-US", {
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
