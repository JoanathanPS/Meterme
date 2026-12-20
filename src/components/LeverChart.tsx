import type { PortfolioCostReport } from "@/lib/cost-engine";

function formatUsd(value: number): string {
  if (value >= 1000) {
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
  return `$${value.toFixed(2)}`;
}

interface LeverChartProps {
  leverTotals: PortfolioCostReport["leverTotals"];
  totalMonthlySavings: number;
  leverOrderExplanation: string;
}

export function LeverChart({
  leverTotals,
  totalMonthlySavings,
  leverOrderExplanation,
}: LeverChartProps) {
  const levers = [
    {
      key: "downgrade",
      label: "Model downgrade",
      sub: "Cheapest model meeting your task tier",
      value: leverTotals.downgrade,
      color: "bg-emerald-600",
    },
    {
      key: "routing",
      label: "Smart routing",
      sub: "Easy requests routed to a small model",
      value: leverTotals.routing,
      color: "bg-teal-600",
    },
    {
      key: "caching",
      label: "Prompt caching",
      sub: "Repeated system/context prefix hits",
      value: leverTotals.caching,
      color: "bg-sky-600",
    },
    {
      key: "batch",
      label: "Batch pricing",
      sub: "Delay-tolerant traffic (up to 24h)",
      value: leverTotals.batch,
      color: "bg-indigo-600",
    },
    {
      key: "committedCapacity",
      label: "Meterline 20% committed",
      sub: "Flat 20% off remaining list spend",
      value: leverTotals.committedCapacity,
      color: "bg-slate-900",
    },
  ];

  const maxVal = Math.max(...levers.map((l) => l.value), 1);

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h3
            id="lever-chart-heading"
            className="text-base font-semibold text-slate-900"
          >
            Monthly savings by optimization lever
          </h3>
          <p className="text-sm text-slate-600">
            Sequential, non-overlapping attribution totaling{" "}
            <span className="font-mono font-semibold text-emerald-700">
              {formatUsd(totalMonthlySavings)}/mo
            </span>
            .
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {levers.map((lever) => {
          const widthPct =
            lever.value <= 0
              ? 0
              : Math.max(4, Math.round((lever.value / maxVal) * 100));
          const sharePct =
            totalMonthlySavings > 0
              ? Math.round((lever.value / totalMonthlySavings) * 100)
              : 0;

          return (
            <div key={lever.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <div>
                  <span className="font-medium text-slate-900">
                    {lever.label}
                  </span>
                  <span className="ml-2 text-xs text-slate-500">
                    {lever.sub}
                  </span>
                </div>
                <div className="shrink-0 font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {formatUsd(lever.value)}
                  <span className="ml-1.5 text-xs font-normal text-slate-500">
                    ({sharePct}%)
                  </span>
                </div>
              </div>
              <div
                className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={`${lever.label} savings`}
                aria-valuenow={Math.round(lever.value)}
                aria-valuemin={0}
                aria-valuemax={Math.round(maxVal)}
              >
                <div
                  className={`h-full rounded-full ${lever.color} transition-all duration-300`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-5 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
        <strong className="font-semibold text-slate-800">
          Why order matters:
        </strong>{" "}
        {leverOrderExplanation}
      </p>
    </section>
  );
}
