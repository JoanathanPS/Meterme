"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { analyzeWorkload, type PortfolioCostReport } from "@/lib/cost-engine";
import {
  MODELS,
  PROVIDERS,
  QUALITY_LABELS,
  TASK_TYPE_LABELS,
  type QualityRequirement,
  type TaskType,
} from "@/lib/models";
import {
  WorkloadAnalysisRequestSchema,
  type WorkloadLine,
} from "@/lib/schema";
import { FaqAndProof } from "./FaqAndProof";
import { ResultsView } from "./ResultsView";

const STORAGE_KEY = "meterme:workload:v1";

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: "default-1",
    label: "Support Chat Assistant",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.6,
    batchEligibleShare: 0,
  },
  {
    id: "default-2",
    label: "Nightly Ticket Tagger",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 200_000,
    avgInputTokens: 600,
    avgOutputTokens: 60,
    taskType: "classification",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixShare: 0.3,
    batchEligibleShare: 1,
  },
];

const EXAMPLE_PROMPTS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "Coding copilot on Claude Opus with 15k requests/mo, 4k input tokens, 900 output tokens, plus a RAG docs Q&A bot doing 80k queries/mo on Gemini Carbon.",
];

function createBlankLine(): WorkloadLine {
  return {
    id: `line-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    label: "New LLM Workload",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 25_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.3,
    batchEligibleShare: 0,
  };
}

export function MetermeApp() {
  const [plainText, setPlainText] = useState("");
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiBanner, setAiBanner] = useState<{
    type: "info" | "fallback";
    message: string;
  } | null>(null);

  const [showManualForm, setShowManualForm] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [report, setReport] = useState<PortfolioCostReport | null>(null);

  // Restore saved form state from localStorage across page reloads
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            plainText?: string;
            lines?: WorkloadLine[];
          };
          if (typeof parsed.plainText === "string") {
            setPlainText(parsed.plainText);
          }
          if (Array.isArray(parsed.lines) && parsed.lines.length > 0) {
            const check = WorkloadAnalysisRequestSchema.safeParse({
              lines: parsed.lines,
            });
            if (check.success) {
              setLines(check.data.lines);
            }
          }
        }
      } catch {
        // Ignore corrupt localStorage
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ plainText, lines }));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, plainText, lines]);

  async function handlePlainEnglishSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (plainText.trim().length < 10) {
      setAiBanner({
        type: "fallback",
        message:
          "Write at least a sentence about your workload, or edit the manual rows below.",
      });
      return;
    }

    setAiLoading(true);
    setAiBanner(null);
    setFormError(null);
    // Clear stale results so user reviews extracted/inferred values before calculating
    setReport(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plainText }),
      });

      const data = (await res.json()) as {
        lines?: WorkloadLine[];
        notes?: string | null;
        error?: string;
        fallbackToManual?: boolean;
      };

      if (!res.ok || !data.lines) {
        setShowManualForm(true);
        setAiBanner({
          type: "fallback",
          message:
            data.error ||
            "Could not parse with AI. Switched to the manual form below—all cost calculations still work.",
        });
        return;
      }

      setLines(data.lines);
      setShowManualForm(true);
      setAiBanner({
        type: "info",
        message: `Extracted ${data.lines.length} workload ${
          data.lines.length === 1 ? "line" : "lines"
        }. Review and adjust any fields marked "Inferred" below, then click Calculate savings.${
          data.notes ? ` (${data.notes})` : ""
        }`,
      });
    } catch {
      setShowManualForm(true);
      setAiBanner({
        type: "fallback",
        message:
          "Network error calling AI intake. Use the manual form below—no AI is needed for cost math.",
      });
    } finally {
      setAiLoading(false);
    }
  }

  function updateLine<K extends keyof WorkloadLine>(
    idx: number,
    field: K,
    value: WorkloadLine[K]
  ) {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const remainingInferred = (line.inferredFields ?? []).filter(
          (f) => f !== String(field)
        );
        return {
          ...line,
          [field]: value,
          inferredFields: remainingInferred,
        };
      })
    );
    setReport(null);
  }

  function removeLine(idx: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== idx));
    setReport(null);
  }

  function addLine() {
    if (lines.length >= 20) return;
    setLines((prev) => [...prev, createBlankLine()]);
    setShowManualForm(true);
    setReport(null);
  }

  function handleCalculate() {
    setFormError(null);
    const parsed = WorkloadAnalysisRequestSchema.safeParse({ lines });
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ||
          "Please check your workload numbers and try again."
      );
      return;
    }

    const computed = analyzeWorkload(parsed.data.lines);
    setReport(computed);
    setTimeout(() => {
      document
        .getElementById("results-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  const isInferred = (line: WorkloadLine, field: string) =>
    Boolean(line.inferredFields?.includes(field));

  return (
    <div className="space-y-8">
      {/* Step 1: Plain-English Intake */}
      <section
        aria-labelledby="intake-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="intake-heading"
              className="flex items-center gap-2 text-base font-semibold text-slate-900"
            >
              <Sparkles className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Describe your LLM API workload in plain English
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              AI only translates your text into editable rows. All cost math and
              model recommendations are 100% deterministic code.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowManualForm((v) => !v)}
            className="mt-2 self-start text-xs font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900 sm:mt-0"
          >
            {showManualForm ? "Hide manual rows" : "Skip AI — edit manually"}
          </button>
        </div>

        <form onSubmit={handlePlainEnglishSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="plain-english-input" className="sr-only">
              Describe your LLM workload
            </label>
            <textarea
              id="plain-english-input"
              rows={3}
              maxLength={1500}
              value={plainText}
              onChange={(e) => setPlainText(e.target.value)}
              placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Try an example:</span>
              {EXAMPLE_PROMPTS.map((ex, i) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setPlainText(ex)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Example {i + 1}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-400">
                {plainText.length}/1500
              </span>
              <button
                type="submit"
                disabled={aiLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {aiLoading ? "Extracting fields..." : "Extract workload"}
              </button>
            </div>
          </div>
        </form>

        {aiBanner && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex items-start gap-2.5 rounded-lg border p-3.5 text-sm ${
              aiBanner.type === "fallback"
                ? "border-amber-200 bg-amber-50 text-amber-950"
                : "border-emerald-200 bg-emerald-50 text-emerald-950"
            }`}
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{aiBanner.message}</span>
          </div>
        )}
      </section>

      {/* Step 2: Manual / Reviewable Workload Lines */}
      {showManualForm && (
        <section
          aria-labelledby="workload-form-heading"
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="workload-form-heading"
                className="text-base font-semibold text-slate-900"
              >
                Review & edit workload lines ({lines.length})
              </h2>
              <p className="text-xs text-slate-500">
                Saved automatically in your browser. Verify any{" "}
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-900">
                  Inferred
                </span>{" "}
                estimates before calculating.
              </p>
            </div>

            <button
              type="button"
              onClick={addLine}
              disabled={lines.length >= 20}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add workload line
            </button>
          </div>

          <div className="space-y-4">
            {lines.map((line, idx) => (
              <div
                key={line.id}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor={`label-${line.id}`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Workload #{idx + 1} name
                    </label>
                    <input
                      id={`label-${line.id}`}
                      type="text"
                      value={line.label}
                      onChange={(e) => updateLine(idx, "label", e.target.value)}
                      className="mt-1 w-full max-w-md rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900"
                    />
                  </div>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(idx)}
                      aria-label={`Remove ${line.label}`}
                      className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {/* Provider & Model */}
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`model-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                    >
                      Current provider & model
                      {isInferred(line, "modelId") && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Inferred
                        </span>
                      )}
                    </label>
                    <select
                      id={`model-${line.id}`}
                      value={line.modelId}
                      onChange={(e) =>
                        updateLine(idx, "modelId", e.target.value)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                    >
                      {PROVIDERS.map((p) => (
                        <optgroup key={p.id} label={p.label}>
                          {MODELS.filter((m) => m.provider === p.id).map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  {/* Task Type */}
                  <div>
                    <label
                      htmlFor={`task-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                    >
                      Task type
                      {isInferred(line, "taskType") && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Inferred
                        </span>
                      )}
                    </label>
                    <select
                      id={`task-${line.id}`}
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(idx, "taskType", e.target.value as TaskType)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                    >
                      {(Object.keys(TASK_TYPE_LABELS) as TaskType[]).map(
                        (key) => (
                          <option key={key} value={key}>
                            {TASK_TYPE_LABELS[key]}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  {/* Quality Requirement */}
                  <div>
                    <label
                      htmlFor={`quality-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                    >
                      Quality requirement
                      {isInferred(line, "qualityRequirement") && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Inferred
                        </span>
                      )}
                    </label>
                    <select
                      id={`quality-${line.id}`}
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(
                          idx,
                          "qualityRequirement",
                          e.target.value as QualityRequirement
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                    >
                      {(
                        Object.keys(QUALITY_LABELS) as QualityRequirement[]
                      ).map((key) => (
                        <option key={key} value={key}>
                          {QUALITY_LABELS[key]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Requests per month */}
                  <div>
                    <label
                      htmlFor={`reqs-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                    >
                      Requests / month
                      {isInferred(line, "requestsPerMonth") && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Inferred
                        </span>
                      )}
                    </label>
                    <input
                      id={`reqs-${line.id}`}
                      type="number"
                      min={1}
                      max={1_000_000_000}
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(
                          idx,
                          "requestsPerMonth",
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900"
                    />
                  </div>

                  {/* Avg input tokens */}
                  <div>
                    <label
                      htmlFor={`in-tok-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                    >
                      Avg input tokens / req
                      {isInferred(line, "avgInputTokens") && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Inferred
                        </span>
                      )}
                    </label>
                    <input
                      id={`in-tok-${line.id}`}
                      type="number"
                      min={1}
                      max={2_000_000}
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(
                          idx,
                          "avgInputTokens",
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900"
                    />
                  </div>

                  {/* Avg output tokens */}
                  <div>
                    <label
                      htmlFor={`out-tok-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                    >
                      Avg output tokens / req
                      {isInferred(line, "avgOutputTokens") && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Inferred
                        </span>
                      )}
                    </label>
                    <input
                      id={`out-tok-${line.id}`}
                      type="number"
                      min={1}
                      max={200_000}
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(
                          idx,
                          "avgOutputTokens",
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900"
                    />
                  </div>

                  {/* Repeated prefix share % */}
                  <div>
                    <label
                      htmlFor={`prefix-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                    >
                      Repeated prefix (%){" "}
                      {isInferred(line, "repeatedPrefixShare") && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Inferred
                        </span>
                      )}
                    </label>
                    <input
                      id={`prefix-${line.id}`}
                      type="number"
                      min={0}
                      max={95}
                      value={Math.round(line.repeatedPrefixShare * 100)}
                      onChange={(e) =>
                        updateLine(
                          idx,
                          "repeatedPrefixShare",
                          Math.min(0.95, Math.max(0, Number(e.target.value) / 100))
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900"
                    />
                  </div>

                  {/* Batch-eligible share % */}
                  <div>
                    <label
                      htmlFor={`batch-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                    >
                      Can wait 24h / batch (%)
                      {isInferred(line, "batchEligibleShare") && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Inferred
                        </span>
                      )}
                    </label>
                    <input
                      id={`batch-${line.id}`}
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.batchEligibleShare * 100)}
                      onChange={(e) =>
                        updateLine(
                          idx,
                          "batchEligibleShare",
                          Math.min(1, Math.max(0, Number(e.target.value) / 100))
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-slate-500">
              Supports 17 verified models across OpenAI, Anthropic, Google,
              Mistral, DeepSeek & Groq (prices checked Dec 16, 2026).
            </p>
            <button
              type="button"
              onClick={handleCalculate}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Calculate savings
            </button>
          </div>
        </section>
      )}

      {/* Step 3 & 4: Deterministic Cost Breakdown + Lead Capture */}
      {report && <ResultsView report={report} workload={lines} />}

      <FaqAndProof />
    </div>
  );
}
