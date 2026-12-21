"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Mail } from "lucide-react";
import type { PortfolioCostReport } from "@/lib/cost-engine";
import { TASK_TYPE_LABELS } from "@/lib/models";
import type { WorkloadLine } from "@/lib/schema";
import { LeverChart } from "./LeverChart";

function formatUsd(n: number): string {
  if (n >= 100) return `$${Math.round(n).toLocaleString("en-US")}`;
  return `$${n.toFixed(2)}`;
}

interface ResultsViewProps {
  report: PortfolioCostReport;
  workload: WorkloadLine[];
  isPublicShare?: boolean;
  shareUrl?: string;
}

export function ResultsView({
  report,
  workload,
  isPublicShare = false,
  shareUrl: initialShareUrl,
}: ResultsViewProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    reportUrl: string;
    emailSent: boolean;
    emailNote: string;
  } | null>(
    initialShareUrl
      ? { reportUrl: initialShareUrl, emailSent: false, emailNote: "" }
      : null
  );
  const [copied, setCopied] = useState(false);

  const isLowSavings = report.tierRecommendation === "low_savings_honest";
  const isHighSavings = report.tierRecommendation === "meterline_cta";

  async function handleSaveReport(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName,
          role,
          monthlySpendBand: monthlySpendBand || undefined,
          alertOnly: isLowSavings,
          lines: workload,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        reportUrl?: string;
        emailSent?: boolean;
        emailNote?: string;
      };
      if (!res.ok || !data.reportUrl) {
        setSubmitError(data.error || "Could not save report. Please try again.");
      } else {
        setSavedResult({
          reportUrl: data.reportUrl,
          emailSent: Boolean(data.emailSent),
          emailNote: data.emailNote || "Report saved.",
        });
      }
    } catch {
      setSubmitError("Network error while saving report.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy(urlToCopy: string) {
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  }

  return (
    <div className="space-y-10" id="results-section">
      {/* Headline Ledger Summary */}
      <section
        aria-label="Cost savings summary"
        className="grid border-y border-black/15 sm:grid-cols-3 sm:divide-x sm:divide-black/10"
      >
        <div className="py-6 sm:pr-6">
          <p className="text-sm text-[#57534E]">Current monthly spend</p>
          <p className="mt-1.5 font-mono text-3xl font-medium tabular-nums tracking-[-0.02em] text-[#141413]">
            {formatUsd(report.currentMonthlySpend)}
            <span className="ml-1 text-sm font-normal text-[#57534E]">/mo</span>
          </p>
          <p className="mt-1 text-xs text-[#57534E]">
            Published list prices, unoptimized
          </p>
        </div>

        <div className="border-t border-black/10 py-6 sm:border-t-0 sm:px-6">
          <p className="text-sm text-[#57534E]">Optimized monthly spend</p>
          <p className="mt-1.5 font-mono text-3xl font-medium tabular-nums tracking-[-0.02em] text-[#141413]">
            {formatUsd(report.optimizedMonthlySpend)}
            <span className="ml-1 text-sm font-normal text-[#57534E]">/mo</span>
          </p>
          <p className="mt-1 text-xs text-[#57534E]">
            Self-serve {formatUsd(report.selfServeMonthlySpend)}/mo ·{" "}
            {Math.round(report.savingsPercent)}% lower vs current
          </p>
        </div>

        <div className="border-t border-black/10 py-6 sm:border-t-0 sm:pl-6">
          <p className="text-sm text-[#14532D]">Projected annual savings</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums tracking-[-0.02em] text-[#166534]">
            {formatUsd(report.annualSavings)}
            <span className="ml-1 text-sm font-normal text-[#166534]">/yr</span>
          </p>
          <p className="mt-1 text-xs text-[#14532D]">
            {formatUsd(report.monthlySavings)}/mo across {report.lines.length}{" "}
            {report.lines.length === 1 ? "workload" : "workloads"}
          </p>
        </div>
      </section>

      {/* High-savings Meterline band OR honest low-savings note */}
      {isHighSavings && (
        <section className="rounded-lg bg-[#141413] px-6 py-5 text-[#F6F5F1]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl space-y-1">
              <h2 className="text-base font-medium">
                Over $1,000/month in recoverable spend
              </h2>
              <p className="text-sm leading-relaxed text-[#D6D3D1]">
                Meterline adds a flat 20% committed-capacity discount on top of
                routing—plus automatic fallback across providers when rate limits
                or outages hit.
              </p>
            </div>
            {!isPublicShare && (
              <a
                href="#save-report-card"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-[#F6F5F1] px-4 py-2 text-sm font-medium text-[#141413] transition-colors hover:bg-white"
              >
                Save report & book call
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </a>
            )}
          </div>
        </section>
      )}

      {isLowSavings && (
        <section className="rounded-lg border border-[#D97706]/25 bg-[#FEF3C7]/45 px-5 py-4">
          <h2 className="text-sm font-medium text-[#141413]">
            Your stack is already lean (under $50/mo headroom)
          </h2>
          <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-[#57534E]">
            We do not invent savings. At under $50/month, paying for a routing
            gateway or running dedicated hardware for local self-hosting (such as
            Ollama on a workstation) rarely pays back the effort. Leave your email
            below if you want an alert when providers cut prices on your models.
          </p>
        </section>
      )}

      {/* Waterfall Lever Chart */}
      <LeverChart
        currentMonthlySpend={report.currentMonthlySpend}
        optimizedMonthlySpend={report.optimizedMonthlySpend}
        leverTotals={report.leverTotals}
        totalMonthlySavings={report.monthlySavings}
        leverOrderExplanation={report.leverOrderExplanation}
      />

      {/* Per-line Breakdown */}
      <section aria-labelledby="line-breakdown-heading" className="border-t border-black/10 pt-8">
        <h2
          id="line-breakdown-heading"
          className="text-lg font-medium tracking-[-0.02em] text-[#141413]"
        >
          Per-workload recommendations
        </h2>

        <div className="mt-4 divide-y divide-black/10 border-t border-black/10">
          {report.lines.map((line) => (
            <article key={line.lineId} className="py-7">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="text-base font-medium text-[#141413]">
                      {line.label}
                    </h3>
                    <span className="text-xs text-[#57534E]">
                      {TASK_TYPE_LABELS[line.taskType]}
                    </span>
                  </div>
                  <p className="max-w-[70ch] text-sm leading-relaxed text-[#44403C]">
                    {line.reason}
                  </p>
                </div>

                <div className="shrink-0 text-left font-mono text-sm tabular-nums sm:text-right">
                  <div className="text-[#57534E]">
                    {line.currentModelName} ({formatUsd(line.currentMonthlyCost)}) →{" "}
                    <span className="text-[#141413]">
                      {line.recommendedModelName} (
                      {formatUsd(line.optimizedMonthlyCost)})
                    </span>
                  </div>
                  <div className="mt-0.5 font-medium text-[#166534]">
                    Save {formatUsd(line.monthlySavings)}/mo (
                    {formatUsd(line.annualSavings)}/yr)
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 text-xs leading-relaxed text-[#57534E] sm:flex-row sm:gap-8">
                <p className="max-w-[55ch]">
                  <span className="font-medium text-[#141413]">
                    Routing split ({Math.round(line.routingDetail.assumedEasyShare * 100)}%):
                  </span>{" "}
                  {line.routingDetail.rationale}
                </p>
                <p className="max-w-[55ch]">
                  {line.cachingTipApplicable ? (
                    <>
                      <span className="font-medium text-[#141413]">
                        Caching note:
                      </span>{" "}
                      Place static system prompts and shared context at the start
                      of the prompt prefix to hit cache consistently.
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-[#141413]">
                        Provider billing rule:
                      </span>{" "}
                      DeepSeek uses off-peak scheduling rather than a Batch API;
                      Groq batch does not stack with prompt caching.
                    </>
                  )}
                </p>
              </div>

              {/* Top 3 eligible model options */}
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-black/10 text-xs font-medium text-[#57534E]">
                      <th className="py-2 pr-4 font-medium">Model option</th>
                      <th className="py-2 pr-4 font-medium">Quality tier</th>
                      <th className="py-2 pr-4 text-right font-medium">
                        Base cost/mo
                      </th>
                      <th className="py-2 pl-4 font-medium">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/6">
                    {line.topOptions.map((opt, idx) => (
                      <tr key={opt.modelId}>
                        <td className="py-2.5 pr-4 font-medium text-[#141413]">
                          {opt.modelName}
                          {idx === 0 && (
                            <span className="ml-2 text-xs font-normal text-[#166534]">
                              Selected
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-[#57534E]">
                          Tier {opt.qualityTier}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#141413]">
                          {formatUsd(opt.monthlyCost)}
                        </td>
                        <td className="py-2.5 pl-4 text-xs text-[#57534E]">
                          {opt.tradeOff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Public share footer OR Lead Capture */}
      {isPublicShare ? (
        <section className="flex flex-col gap-4 border-t border-black/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-medium text-[#141413]">
              Shared Meterme report
            </h2>
            <p className="text-sm text-[#57534E]">
              Email address and company name are stripped from public URLs.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {savedResult?.reportUrl && (
              <button
                type="button"
                onClick={() => handleCopy(savedResult.reportUrl)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-black/15 bg-[#FAF9F6] px-4 py-2 text-sm font-medium text-[#141413] transition-colors hover:bg-white"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[#166534]" strokeWidth={1.5} />
                ) : (
                  <Copy className="h-4 w-4" strokeWidth={1.5} />
                )}
                {copied ? "Copied link" : "Copy link"}
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-md bg-[#166534] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#14532D]"
            >
              Audit your own stack
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <section
          id="save-report-card"
          aria-labelledby="lead-capture-heading"
          className="rounded-lg border border-black/12 bg-[#FAF9F6] p-6"
        >
          {savedResult ? (
            <div className="space-y-4">
              <div>
                <h2
                  id="lead-capture-heading"
                  className="text-base font-medium text-[#141413]"
                >
                  Report saved and ready to share
                </h2>
                <p className="mt-1 text-sm text-[#57534E]">
                  {savedResult.emailNote} Email and company name are stripped
                  from the public URL below.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  readOnly
                  aria-label="Shareable public report URL"
                  value={savedResult.reportUrl}
                  className="w-full rounded-md border border-black/15 bg-white px-3 py-2 font-mono text-sm text-[#141413]"
                />
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(savedResult.reportUrl)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-black/15 bg-white px-3.5 py-2 text-sm font-medium text-[#141413] hover:bg-[#F6F5F1]"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-[#166534]" strokeWidth={1.5} />
                    ) : (
                      <Copy className="h-4 w-4" strokeWidth={1.5} />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <Link
                    href={savedResult.reportUrl}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#141413] px-3.5 py-2 text-sm font-medium text-[#F6F5F1] hover:bg-[#292524]"
                  >
                    Open link
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveReport} className="space-y-4">
              <div>
                <h2
                  id="lead-capture-heading"
                  className="text-base font-medium text-[#141413]"
                >
                  {isLowSavings
                    ? "Get notified when prices drop for your stack"
                    : isHighSavings
                    ? "Save this report and request a Meterline walkthrough"
                    : "Save and share this report"}
                </h2>
                <p className="mt-1 text-xs text-[#57534E]">
                  Your email receives the link only; the public URL hides your
                  email and company name.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lead-email"
                    className="block text-xs font-medium text-[#44403C]"
                  >
                    Email address
                  </label>
                  <input
                    id="lead-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm text-[#141413] placeholder:text-[#A8A29E]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lead-company"
                    className="block text-xs font-medium text-[#44403C]"
                  >
                    Company (optional, hidden publicly)
                  </label>
                  <input
                    id="lead-company"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Company name"
                    className="mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm text-[#141413] placeholder:text-[#A8A29E]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lead-role"
                    className="block text-xs font-medium text-[#44403C]"
                  >
                    Role (optional)
                  </label>
                  <input
                    id="lead-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Founder, Staff Engineer, Tech Lead"
                    className="mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm text-[#141413] placeholder:text-[#A8A29E]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lead-spend-band"
                    className="block text-xs font-medium text-[#44403C]"
                  >
                    Monthly LLM spend band (optional)
                  </label>
                  <select
                    id="lead-spend-band"
                    value={monthlySpendBand}
                    onChange={(e) => setMonthlySpendBand(e.target.value)}
                    className="mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm text-[#141413]"
                  >
                    <option value="">Prefer not to say</option>
                    <option value="under_100">Under $100 / mo</option>
                    <option value="100_1000">$100 – $1,000 / mo</option>
                    <option value="1000_10000">$1,000 – $10,000 / mo</option>
                    <option value="over_10000">Over $10,000 / mo</option>
                  </select>
                </div>
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#B91C1C]"
                >
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#166534] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#14532D] disabled:opacity-60"
              >
                <Mail className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                {submitting
                  ? "Saving report..."
                  : isLowSavings
                  ? "Notify me on price drops"
                  : "Email report & create public link"}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
