import type { PortfolioCostReport } from "@/lib/cost-engine";

function formatUsd(value: number): string {
  if (value >= 1000) return `$${Math.round(value).toLocaleString("en-US")}`;
  if (value >= 100) return `$${Math.round(value).toLocaleString("en-US")}`;
  return `$${value.toFixed(2)}`;
}

interface LeverChartProps {
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  leverTotals: PortfolioCostReport["leverTotals"];
  totalMonthlySavings: number;
  leverOrderExplanation: string;
}

/**
 * Sequential waterfall cost ledger showing spend stepping down from current
 * list prices to final optimized spend with zero double-counting.
 */
export function LeverChart({
  currentMonthlySpend,
  optimizedMonthlySpend,
  leverTotals,
  totalMonthlySavings,
  leverOrderExplanation,
}: LeverChartProps) {
  const base = Math.max(currentMonthlySpend, 1);

  const steps = [
    {
      key: "downgrade",
      label: "Model downgrade",
      note: "Cheapest model meeting your task tier",
      savings: leverTotals.downgrade,
    },
    {
      key: "routing",
      label: "Smart routing",
      note: "Easy requests shifted to a small model",
      savings: leverTotals.routing,
    },
    {
      key: "caching",
      label: "Prompt caching",
      note: "Repeated prefix hits on active models",
      savings: leverTotals.caching,
    },
    {
      key: "batch",
      label: "Batch pricing",
      note: "Delay-tolerant traffic (24h window)",
      savings: leverTotals.batch,
    },
    {
      key: "committedCapacity",
      label: "Meterline committed (20%)",
      note: "Flat 20% off remaining list spend",
      savings: leverTotals.committedCapacity,
    },
  ];

  // Compute remaining balance after each sequential lever for a true waterfall bar
  const computedSteps = steps.reduce<
    Array<(typeof steps)[number] & { startPct: number; widthPct: number }>
  >((acc, step) => {
    const prevSpent =
      acc.length === 0
        ? currentMonthlySpend
        : acc[acc.length - 1].startPct * base / 100;
    const after = Math.max(0, prevSpent - step.savings);
    const startPct = (after / base) * 100;
    const widthPct = step.savings <= 0 ? 0 : Math.max(0.8, (step.savings / base) * 100);
    acc.push({ ...step, startPct, widthPct });
    return acc;
  }, []);

  return (
    <section aria-labelledby="lever-chart-heading" className="border-t border-black/10 pt-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h3
          id="lever-chart-heading"
          className="text-lg font-medium tracking-[-0.02em] text-[#141413]"
        >
          Cost step-down by lever
        </h3>
        <p className="font-mono text-sm tabular-nums text-[#57534E]">
          Total cut:{" "}
          <span className="font-medium text-[#166534]">
            −{formatUsd(totalMonthlySavings)}/mo
          </span>
        </p>
      </div>

      <div className="mt-5 overflow-hidden rounded-lg border border-black/10 bg-[#FAF9F6]">
        {/* Baseline row */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-black/10 px-4 py-3 sm:grid-cols-[220px_1fr_110px]">
          <span className="text-sm font-medium text-[#141413]">Current bill</span>
          <div className="hidden h-2.5 w-full rounded-[2px] bg-[#141413]/10 sm:block">
            <div className="h-full w-full rounded-[2px] bg-[#141413]" />
          </div>
          <span className="text-right font-mono text-sm font-medium tabular-nums text-[#141413]">
            {formatUsd(currentMonthlySpend)}
          </span>
        </div>

        {/* Sequential lever cuts */}
        <div className="divide-y divide-black/6">
          {computedSteps.map((step) => {
            const sharePct =
              totalMonthlySavings > 0
                ? Math.round((step.savings / totalMonthlySavings) * 100)
                : 0;
            return (
              <div
                key={step.key}
                className="grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 sm:grid-cols-[220px_1fr_110px]"
              >
                <div className="min-w-0">
                  <div className="text-sm text-[#141413]">{step.label}</div>
                  <div className="truncate text-xs text-[#57534E]">{step.note}</div>
                </div>

                <div
                  className="relative hidden h-2.5 w-full rounded-[2px] bg-[#141413]/5 sm:block"
                  role="progressbar"
                  aria-label={`${step.label} reduction`}
                  aria-valuenow={Math.round(step.savings)}
                  aria-valuemin={0}
                  aria-valuemax={Math.round(base)}
                >
                  {step.widthPct > 0 && (
                    <div
                      className="absolute top-0 bottom-0 rounded-[2px] bg-[#57534E]"
                      style={{
                        left: `${step.startPct}%`,
                        width: `${step.widthPct}%`,
                      }}
                    />
                  )}
                </div>

                <div className="text-right font-mono text-sm tabular-nums text-[#141413]">
                  {step.savings > 0 ? `−${formatUsd(step.savings)}` : "$0.00"}
                  <span className="ml-1.5 text-xs text-[#57534E]">
                    {sharePct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Final optimized row */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-black/10 bg-[#F0FDF4]/60 px-4 py-3 sm:grid-cols-[220px_1fr_110px]">
          <span className="text-sm font-medium text-[#14532D]">
            Optimized bill
          </span>
          <div className="hidden h-2.5 w-full rounded-[2px] bg-[#14532D]/10 sm:block">
            <div
              className="h-full rounded-[2px] bg-[#166534]"
              style={{
                width: `${Math.max(1.5, (optimizedMonthlySpend / base) * 100)}%`,
              }}
            />
          </div>
          <span className="text-right font-mono text-sm font-semibold tabular-nums text-[#14532D]">
            {formatUsd(optimizedMonthlySpend)}
          </span>
        </div>
      </div>

      <p className="mt-3 max-w-[75ch] text-xs leading-relaxed text-[#57534E]">
        {leverOrderExplanation}
      </p>
    </section>
  );
}
