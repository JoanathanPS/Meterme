export function FaqAndProof() {
  const sampleTestimonials = [
    {
      quote:
        "We had every classification job hardcoded to our flagship chat model. Moving 200k nightly tickets and turning on prefix caching cut our API invoice by 64% in one afternoon.",
      author: "Sample Eng Lead · Series A B2B SaaS (Mocked example)",
    },
    {
      quote:
        "Having the exact benchmark tier and non-double-counted math in one shareable URL made it trivial to get sign-off from our CTO.",
      author: "Sample Founding Engineer · AI Support Tool (Mocked example)",
    },
  ];

  const faqs = [
    {
      q: "Is my data stored?",
      a: "No workload data leaves your browser while you calculate—your form stays in localStorage. Data is saved to Postgres only if you submit your email to generate a shareable public URL, and your email and company name are always stripped from the public link.",
    },
    {
      q: "How accurate is this?",
      a: "All prices come directly from official provider pricing pages (checked December 16, 2026) across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq. Savings levers run sequentially in deterministic TypeScript so caching, routing, and batch discounts never double-count.",
    },
    {
      q: "Does this work for Claude Pro or ChatGPT Plus subscriptions?",
      a: "No—Meterme audits pay-as-you-go LLM API token workloads used in apps and pipelines, not flat-rate coding subscriptions.",
    },
    {
      q: "Why does the plain-English box use AI, while the math does not?",
      a: "Extracting structured token guesses from messy English text is a language problem; calculating bills and ranking models is arithmetic. Keeping the math 100% deterministic guarantees repeatable, auditable numbers.",
    },
    {
      q: "What if I run small workloads under $50/month?",
      a: "We tell you honestly instead of inventing savings. At low spend, staying on a cheap API tier usually beats the engineering or hardware overhead of self-hosting.",
    },
  ];

  return (
    <div className="mt-14 space-y-12 border-t border-slate-200 pt-10">
      {/* Mocked social proof block (explicitly labeled as mocked) */}
      <section aria-labelledby="proof-heading">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="proof-heading"
            className="text-sm font-semibold uppercase tracking-wider text-slate-500"
          >
            Illustrative team outcomes
          </h2>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Mocked sample quotes
          </span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {sampleTestimonials.map((item) => (
            <blockquote
              key={item.author}
              className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700 shadow-xs"
            >
              <p className="leading-relaxed">“{item.quote}”</p>
              <footer className="mt-3 text-xs font-medium text-slate-500">
                — {item.author}
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading">
        <h2
          id="faq-heading"
          className="text-xl font-semibold tracking-tight text-slate-900"
        >
          Frequently asked questions
        </h2>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          {faqs.map((faq) => (
            <div
              key={faq.q}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <dt className="text-sm font-semibold text-slate-900">{faq.q}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {faq.a}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
