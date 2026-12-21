export function FaqAndProof() {
  const faqs = [
    {
      q: "Is my data stored?",
      a: "While you calculate, nothing leaves your browser—workloads persist in localStorage. Data is written to Postgres only when you submit an email to create a shareable link, and both email and company name are stripped from the public URL.",
    },
    {
      q: "How accurate are the prices?",
      a: "Rates are pulled from official provider pricing pages (checked December 16, 2026) for OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq. Levers run sequentially in deterministic TypeScript so discounts never double-count.",
    },
    {
      q: "Does this cover Claude Pro or ChatGPT Plus?",
      a: "No. Meterme audits pay-as-you-go API token workloads inside apps and pipelines, not flat-rate IDE or chat subscriptions.",
    },
    {
      q: "Where is AI used?",
      a: "Only in the plain-English intake box to turn free text into structured, editable rows. Model selection, lever ordering, and dollar arithmetic are strictly deterministic code.",
    },
    {
      q: "What if my spend is under $50/month?",
      a: "We say so directly rather than fabricating savings. At that scale, staying on a low-cost API tier usually beats the hardware and maintenance cost of self-hosting.",
    },
  ];

  return (
    <section
      aria-labelledby="faq-heading"
      className="mt-16 border-t border-black/10 pt-10"
    >
      <h2
        id="faq-heading"
        className="text-lg font-medium tracking-[-0.02em] text-[#141413]"
      >
        Questions
      </h2>
      <dl className="mt-5 divide-y divide-black/10 border-t border-black/10">
        {faqs.map((faq) => (
          <div
            key={faq.q}
            className="grid gap-2 py-4 sm:grid-cols-[240px_1fr] sm:gap-8"
          >
            <dt className="text-sm font-medium text-[#141413]">{faq.q}</dt>
            <dd className="max-w-[68ch] text-sm leading-relaxed text-[#57534E]">
              {faq.a}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
