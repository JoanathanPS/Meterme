"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  Info,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import type { PortfolioCostReport } from "@/lib/cost-engine";
import { TASK_TYPE_LABELS } from "@/lib/models";
import type { WorkloadLine } from "@/lib/schema";
import { LeverChart } from "./LeverChart";

function formatUsd(n: number): string {
  if (n >= 1000) return `$${Math.round(n).toLocaleString("en-US")}`;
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
    <div className="space-y-6" id="results-section">
      {/* Headline Metrics */}
      <section
        aria-label="Cost savings summary"
        className="grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Current monthly spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {formatUsd(report.currentMonthlySpend)}
            <span className="text-sm font-normal text-slate-500">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Published list prices, unoptimized
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Optimized monthly spend
          </p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {formatUsd(report.optimizedMonthlySpend)}
            <span className="text-sm font-normal text-slate-500">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Self-serve: {formatUsd(report.selfServeMonthlySpend)}/mo ·{" "}
            <span className="font-medium text-slate-800">
              {Math.round(report.savingsPercent)}% total cut
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-800">
            Potential annual savings
          </p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-emerald-700">
            {formatUsd(report.annualSavings)}
            <span className="text-sm font-normal text-emerald-700">/yr</span>
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-800">
            {formatUsd(report.monthlySavings)}/mo saved across {report.lines.length}{" "}
            {report.lines.length === 1 ? "workload" : "workloads"}
          </p>
        </div>
      </section>

      {/* Conditional Tier Callout: >$1,000/mo OR <$50/mo */}
      {isHighSavings && (
        <section className="rounded-xl border border-slate-900 bg-slate-900 p-6 text-white shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Over $1,000/mo in recoverable spend
              </div>
              <h2 className="text-lg font-semibold">
                Capture this with Meterline’s Committed Capacity & Routing Gateway
              </h2>
              <p className="max-w-2xl text-sm text-slate-300">
                At your volume, Meterline adds a flat{" "}
                <strong className="text-white">20% committed-use discount</strong>{" "}
                on top of model routing—plus automatic rate-limit fallback across
                providers so one provider outage or quota spike never breaks your
                app.
              </p>
            </div>
            {!isPublicShare && (
              <a
                href="#save-report-card"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                Save report & book call
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </section>
      )}

      {isLowSavings && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-slate-900">
                Honest assessment: your stack is already lean (under $50/mo savings)
              </h2>
              <p className="text-sm leading-relaxed text-slate-700">
                We won’t invent fake savings. At under $50/month of headroom,
                paying for a routing gateway or buying dedicated hardware for
                self-hosting (like Ollama on a dedicated workstation) rarely pays
                back the setup time. Keep your current lean API setup—and leave
                your email below if you want a{" "}
                <strong>price-drop alert</strong> when providers cut rates on
                your stack.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Savings Breakdown Chart */}
      <LeverChart
        leverTotals={report.leverTotals}
        totalMonthlySavings={report.monthlySavings}
        leverOrderExplanation={report.leverOrderExplanation}
      />

      {/* Per-line Breakdown */}
      <section aria-labelledby="line-breakdown-heading" className="space-y-4">
        <h2
          id="line-breakdown-heading"
          className="text-lg font-semibold text-slate-900"
        >
          Per-workload recommendations
        </h2>

        {report.lines.map((line) => (
          <article
            key={line.lineId}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {line.label}
                  </h3>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {TASK_TYPE_LABELS[line.taskType]}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{line.reason}</p>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <p className="font-mono text-sm text-slate-500">
                  {line.currentModelName}{" "}
                  <span className="font-semibold text-slate-800">
                    ({formatUsd(line.currentMonthlyCost)}/mo)
                  </span>{" "}
                  → {line.recommendedModelName}{" "}
                  <span className="font-semibold text-emerald-700">
                    ({formatUsd(line.optimizedMonthlyCost)}/mo)
                  </span>
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-sm font-semibold text-emerald-700">
                  <TrendingDown className="h-4 w-4" aria-hidden="true" />
                  Save {formatUsd(line.monthlySavings)}/mo (
                  {formatUsd(line.annualSavings)}/yr)
                </p>
              </div>
            </div>

            {/* Routing & Caching operational tips */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">
                  Routing split ({Math.round(line.routingDetail.assumedEasyShare * 100)}
                  %):
                </span>{" "}
                {line.routingDetail.rationale}
              </div>
              {line.cachingTipApplicable ? (
                <div className="rounded-lg bg-sky-50 p-3 text-xs text-sky-950">
                  <span className="font-semibold">Prompt caching tip:</span>{" "}
                  Keep your static system prompt and shared context at the{" "}
                  <strong>very beginning</strong> of your messages array so cache
                  prefixes hit consistently.
                </div>
              ) : (
                <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    Batch & cache note:
                  </span>{" "}
                  Savings strictly reflect provider rules (DeepSeek offers off-peak
                  instead of Batch API; Groq batch does not stack with caching).
                </div>
              )}
            </div>

            {/* Top 3 model options */}
            <div className="mt-5">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Top 3 eligible model options
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 pr-4 font-medium">Model</th>
                      <th className="py-2 pr-4 font-medium">Quality tier</th>
                      <th className="py-2 pr-4 font-medium">Base cost / mo</th>
                      <th className="py-2 font-medium">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {line.topOptions.map((opt, idx) => (
                      <tr key={opt.modelId}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          {opt.modelName}
                          {idx === 0 && (
                            <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                              Best fit
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-slate-600">
                          Tier {opt.qualityTier}
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-900">
                          {formatUsd(opt.monthlyCost)}
                        </td>
                        <td className="py-2.5 text-xs text-slate-600">
                          {opt.tradeOff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Public share CTA or Lead Capture Form */}
      {isPublicShare ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Shareable Meterme Audit
              </h2>
              <p className="text-sm text-slate-600">
                Personal details (email and company name) are stripped from public
                report URLs.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {savedResult?.reportUrl && (
                <button
                  type="button"
                  onClick={() => handleCopy(savedResult.reportUrl)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied ? "Copied link" : "Copy link"}
                </button>
              )}
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Audit your own stack
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section
          id="save-report-card"
          aria-labelledby="lead-capture-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          {savedResult ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-emerald-100 p-2 text-emerald-700">
                  <Check className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="lead-capture-heading"
                    className="text-base font-semibold text-slate-900"
                  >
                    Report saved & public link ready
                  </h2>
                  <p className="text-sm text-slate-600">
                    {savedResult.emailNote} Email and company name are stripped
                    from the public URL below.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  readOnly
                  aria-label="Shareable public report URL"
                  value={savedResult.reportUrl}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-800"
                />
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(savedResult.reportUrl)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <Link
                    href={savedResult.reportUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Open public link
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveReport} className="space-y-4">
              <div>
                <h2
                  id="lead-capture-heading"
                  className="text-base font-semibold text-slate-900"
                >
                  {isLowSavings
                    ? "Tell me when prices drop for my stack"
                    : isHighSavings
                    ? "Save your report & request a Meterline routing walkthrough"
                    : "Save & share this report (free public link + email copy)"}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                  <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Your email is only used to send this report; the public link
                  hides your email and company name.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lead-email"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Work or personal email *
                  </label>
                  <input
                    id="lead-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lead-company"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Company name (optional, stripped from public URL)
                  </label>
                  <input
                    id="lead-company"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Acme AI"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lead-role"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Role (optional)
                  </label>
                  <input
                    id="lead-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Founder, Staff Engineer, Eng Lead..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lead-spend-band"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Total monthly LLM spend band (optional)
                  </label>
                  <select
                    id="lead-spend-band"
                    value={monthlySpendBand}
                    onChange={(e) => setMonthlySpendBand(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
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
                  className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {submitting
                  ? "Saving & emailing report..."
                  : isLowSavings
                  ? "Notify me on price drops"
                  : "Email & generate shareable link"}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
