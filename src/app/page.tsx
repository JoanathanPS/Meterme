import { MetermeApp } from "@/components/MetermeApp";
import { MetermeLogo } from "@/components/MetermeLogo";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-black/10 bg-[#F6F5F1]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <MetermeLogo size={26} />
          <span className="text-xs text-[#57534E]">
            Free · No login required
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <section className="mb-10 max-w-2xl">
          <h1 className="text-[32px] font-medium leading-[1.15] tracking-[-0.03em] text-[#141413] sm:text-[42px]">
            Find what your LLM API bill should actually cost.
          </h1>
          <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[#57534E]">
            Audit production API workloads across six providers using model
            downgrades, smart routing, prompt caching, and batch pricing—with
            deterministic math and zero double-counting. Built for metered APIs,
            not flat-rate IDE subscriptions.
          </p>
        </section>

        <MetermeApp />
      </main>

      <footer className="border-t border-black/10 bg-[#F6F5F1]">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-6 text-xs text-[#57534E] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <MetermeLogo size={20} showSub />
          <p>
            Official provider prices checked Dec 16, 2026 · Deterministic
            cost engine
          </p>
        </div>
      </footer>
    </div>
  );
}
