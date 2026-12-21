"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Calculator, Plus, Trash2 } from "lucide-react";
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
    label: "Support chat assistant",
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
    label: "Nightly ticket tagger",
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
    label: "New API workload",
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

  // Restore saved form state from localStorage across reloads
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
          "Describe your workload in a sentence or two, or edit the rows directly below.",
      });
      return;
    }

    setAiLoading(true);
    setAiBanner(null);
    setFormError(null);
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
      };

      if (!res.ok || !data.lines) {
        setShowManualForm(true);
        setAiBanner({
          type: "fallback",
          message:
            data.error ||
            "Could not parse with AI. Use the manual rows below—cost math still works.",
        });
        return;
      }

      setLines(data.lines);
      setShowManualForm(true);
      setAiBanner({
        type: "info",
        message: `Extracted ${data.lines.length} workload ${
          data.lines.length === 1 ? "line" : "lines"
        }. Review any fields marked "Inferred" below, then calculate.${
          data.notes ? ` ${data.notes}` : ""
        }`,
      });
    } catch {
      setShowManualForm(true);
      setAiBanner({
        type: "fallback",
        message:
          "Network error reaching AI intake. Use the manual rows below—no AI is needed for calculations.",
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
          "Check your workload values and try again."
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
    <div className="space-y-10">
      {/* Plain-English Intake */}
      <section aria-labelledby="intake-heading" className="border-t border-black/15 pt-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h2
              id="intake-heading"
              className="text-base font-medium text-[#141413]"
            >
              Describe your workload in plain English
            </h2>
            <p className="mt-0.5 text-sm text-[#57534E]">
              Used once to draft editable rows below. Cost math stays 100% deterministic.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowManualForm((v) => !v)}
            className="mt-1 cursor-pointer self-start text-xs font-medium text-[#57534E] underline underline-offset-4 hover:text-[#141413] sm:mt-0"
          >
            {showManualForm ? "Hide manual rows" : "Edit manually without AI"}
          </button>
        </div>

        <form onSubmit={handlePlainEnglishSubmit} className="mt-4 space-y-3">
          <label htmlFor="plain-english-input" className="sr-only">
            Plain-English LLM workload description
          </label>
          <textarea
            id="plain-english-input"
            rows={3}
            maxLength={1500}
            value={plainText}
            onChange={(e) => setPlainText(e.target.value)}
            placeholder="We run a support bot on GPT-4-class models, 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets."
            className="w-full rounded-md border border-black/15 bg-white px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A8A29E] focus:border-[#141413] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#57534E]">Load sample:</span>
              {EXAMPLE_PROMPTS.map((ex, i) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setPlainText(ex)}
                  className="cursor-pointer rounded border border-black/12 bg-[#FAF9F6] px-2.5 py-1 font-medium text-[#44403C] transition-colors hover:bg-white hover:text-[#141413]"
                >
                  {i === 0 ? "Support bot + tagger" : "Copilot + RAG"}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs tabular-nums text-[#78716C]">
                {plainText.length}/1500
              </span>
              <button
                type="submit"
                disabled={aiLoading}
                className="cursor-pointer rounded-md bg-[#141413] px-4 py-2 text-sm font-medium text-[#F6F5F1] transition-colors hover:bg-[#292524] disabled:opacity-60"
              >
                {aiLoading ? "Extracting..." : "Extract workload"}
              </button>
            </div>
          </div>
        </form>

        {aiBanner && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex items-start gap-2 rounded-md border px-3.5 py-2.5 text-sm ${
              aiBanner.type === "fallback"
                ? "border-[#D97706]/30 bg-[#FEF3C7]/60 text-[#78350F]"
                : "border-[#166534]/25 bg-[#F0FDF4] text-[#14532D]"
            }`}
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{aiBanner.message}</span>
          </div>
        )}
      </section>

      {/* Workload Ledger Rows */}
      {showManualForm && (
        <section aria-labelledby="workload-form-heading" className="border-t border-black/15 pt-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2
                id="workload-form-heading"
                className="text-base font-medium text-[#141413]"
              >
                Workload ledger ({lines.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#57534E]">
                Saved automatically in your browser. Verify any{" "}
                <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 font-medium text-[#92400E]">
                  Inferred
                </span>{" "}
                values before calculating.
              </p>
            </div>

            <button
              type="button"
              onClick={addLine}
              disabled={lines.length >= 20}
              className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-md border border-black/15 bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#141413] transition-colors hover:bg-white disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              Add row
            </button>
          </div>

          <div className="mt-4 divide-y divide-black/10 rounded-lg border border-black/12 bg-[#FAF9F6]">
            {lines.map((line, idx) => (
              <div key={line.id} className="p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <label
                      htmlFor={`label-${line.id}`}
                      className="block text-xs text-[#57534E]"
                    >
                      Workload name
                    </label>
                    <input
                      id={`label-${line.id}`}
                      type="text"
                      value={line.label}
                      onChange={(e) => updateLine(idx, "label", e.target.value)}
                      className="mt-1 w-full max-w-sm rounded-md border border-black/12 bg-white px-2.5 py-1.5 text-sm font-medium text-[#141413]"
                    />
                  </div>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(idx)}
                      aria-label={`Remove ${line.label}`}
                      className="cursor-pointer rounded-md p-2 text-[#57534E] transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`model-${line.id}`}
                      className="flex items-center gap-1.5 text-xs text-[#57534E]"
                    >
                      Current provider & model
                      {isInferred(line, "modelId") && (
                        <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
                          Inferred
                        </span>
                      )}
                    </label>
                    <select
                      id={`model-${line.id}`}
                      value={line.modelId}
                      onChange={(e) => updateLine(idx, "modelId", e.target.value)}
                      className="mt-1 w-full rounded-md border border-black/12 bg-white px-2.5 py-1.5 text-sm text-[#141413]"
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

                  <div>
                    <label
                      htmlFor={`task-${line.id}`}
                      className="flex items-center gap-1.5 text-xs text-[#57534E]"
                    >
                      Task type
                      {isInferred(line, "taskType") && (
                        <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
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
                      className="mt-1 w-full rounded-md border border-black/12 bg-white px-2.5 py-1.5 text-sm text-[#141413]"
                    >
                      {(Object.keys(TASK_TYPE_LABELS) as TaskType[]).map((key) => (
                        <option key={key} value={key}>
                          {TASK_TYPE_LABELS[key]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`quality-${line.id}`}
                      className="flex items-center gap-1.5 text-xs text-[#57534E]"
                    >
                      Quality bar
                      {isInferred(line, "qualityRequirement") && (
                        <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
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
                      className="mt-1 w-full rounded-md border border-black/12 bg-white px-2.5 py-1.5 text-sm text-[#141413]"
                    >
                      {(Object.keys(QUALITY_LABELS) as QualityRequirement[]).map(
                        (key) => (
                          <option key={key} value={key}>
                            {QUALITY_LABELS[key]}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`reqs-${line.id}`}
                      className="flex items-center gap-1.5 text-xs text-[#57534E]"
                    >
                      Requests / month
                      {isInferred(line, "requestsPerMonth") && (
                        <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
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
                      className="mt-1 w-full rounded-md border border-black/12 bg-white px-2.5 py-1.5 font-mono text-sm tabular-nums text-[#141413]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`in-tok-${line.id}`}
                      className="flex items-center gap-1.5 text-xs text-[#57534E]"
                    >
                      Avg input tokens
                      {isInferred(line, "avgInputTokens") && (
                        <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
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
                      className="mt-1 w-full rounded-md border border-black/12 bg-white px-2.5 py-1.5 font-mono text-sm tabular-nums text-[#141413]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`out-tok-${line.id}`}
                      className="flex items-center gap-1.5 text-xs text-[#57534E]"
                    >
                      Avg output tokens
                      {isInferred(line, "avgOutputTokens") && (
                        <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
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
                      className="mt-1 w-full rounded-md border border-black/12 bg-white px-2.5 py-1.5 font-mono text-sm tabular-nums text-[#141413]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor={`prefix-${line.id}`}
                        className="flex items-center gap-1 text-xs text-[#57534E]"
                      >
                        Prefix %
                        {isInferred(line, "repeatedPrefixShare") && (
                          <span className="rounded bg-[#FEF3C7] px-1 py-0.5 text-[10px] font-medium text-[#92400E]">
                            ?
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
                        className="mt-1 w-full rounded-md border border-black/12 bg-white px-2 py-1.5 font-mono text-sm tabular-nums text-[#141413]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`batch-${line.id}`}
                        className="flex items-center gap-1 text-xs text-[#57534E]"
                      >
                        Batch %
                        {isInferred(line, "batchEligibleShare") && (
                          <span className="rounded bg-[#FEF3C7] px-1 py-0.5 text-[10px] font-medium text-[#92400E]">
                            ?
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
                        className="mt-1 w-full rounded-md border border-black/12 bg-white px-2 py-1.5 font-mono text-sm tabular-nums text-[#141413]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {formError && (
            <p role="alert" className="mt-3 text-xs font-medium text-[#B91C1C]">
              {formError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#57534E]">
              17 verified models across OpenAI, Anthropic, Google Gemini,
              Mistral, DeepSeek & Groq (prices checked Dec 16, 2026)
            </p>
            <button
              type="button"
              onClick={handleCalculate}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#166534] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#14532D]"
            >
              <Calculator className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Calculate savings
            </button>
          </div>
        </section>
      )}

      {/* Results */}
      {report && <ResultsView report={report} workload={lines} />}

      <FaqAndProof />
    </div>
  );
}
