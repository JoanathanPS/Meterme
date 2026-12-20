import { MetermeApp } from "@/components/MetermeApp";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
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
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
            Free · No login required
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <section className="mb-8 max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            LLM API Cost & Routing Audit
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Stop paying flagship prices for routine LLM calls.
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Describe your production API workloads in plain English and get a
            deterministic breakdown across{" "}
            <strong className="font-medium text-slate-900">
              6 providers
            </strong>
            —covering model downgrades, prompt caching, batch pricing, and smart
            routing. Built for pay-as-you-go APIs, not flat-rate IDE plans.
          </p>
        </section>

        <MetermeApp />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Meterme by Meterline · Model prices verified Dec 16, 2026 against
            official provider docs.
          </p>
          <p>Deterministic cost math · Zero double-counting.</p>
        </div>
      </footer>
    </div>
  );
}
