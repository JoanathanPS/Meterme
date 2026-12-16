# Customer Conversations

## 1. Vijai Kottesh — Software Developer

- **Role:** Software Developer
- **Company & Stage:** Zoho Corporation (Established enterprise)
- **Approximate monthly LLM spend:** ₹2,000/month (~$22 USD) on Claude Pro (company-sponsored); no personal pay-as-you-go API spend yet.

**Workflow & Pain Points**
Vijai uses Claude Code CLI daily with a multi-agent setup: Haiku handles orchestration, Sonnet executes core coding tasks, and `/opusplan` is reserved for complex planning. His main bottleneck is hitting Claude Pro's weekly usage caps on heavy tasks, forcing him to request extra credits or Max-tier access through his organization. He wouldn't pay for a standalone optimizer for his IDE subscription, but would pay $5–10/month (₹450–₹900) for an API-integrated tool when building his own apps.

**Direct quotes**
- "I do subagents so Haiku and Sonnet is used."
- "Haiku is an orchestrator."
- "Sometimes /opusplan mode."

**Most surprising thing he said**
Even while regularly hitting weekly usage caps, he sees no need for a separate model-optimizer for coding because subagent tiers inside Claude Code already handle routing for him—the gap only appears when wiring LLM APIs into production apps.

**What it changed in Meterme**
Clarified right on the intake hero that Meterme audits **pay-as-you-go API token workloads** (not flat-rate IDE subscriptions), and highlighted **orchestrator vs. worker routing splits** inside the Results breakdown.

---

## 2. Austin Jayaraj — Software Developer Intern

- **Role:** Software Developer Intern
- **Company & Stage:** Zoho Corporation (Established enterprise)
- **Approximate monthly LLM spend:** ChatGPT Codex Plus subscription (flat-rate plan); $0 on Ollama via local/work hardware.

**Workflow & Pain Points**
Austin develops with ChatGPT Codex Plus (using subagents across different model tiers) and tests application ideas locally with Ollama so he can swap models freely without per-token bills. Because local model latency depends heavily on hardware, he runs Ollama on a Mac Studio at work and exposes it over a web tunnel for remote testing. Like Vijai, he wouldn't pay to optimize a personal local workflow, though he would pay up to $10/month for an experimentation/API-integration tool in his own apps.

**Direct quotes**
- "Ollama is dependent on resources and performance."
- "I have a Mac Studio at work to compensate for it."
- "I can do multiple models as I wish in Ollama."

**Most surprising thing he said**
His main cost-control lever isn't picking a cheaper cloud API—it's running a Mac Studio over a private web tunnel to avoid metered API billing altogether during prototyping.

**What it changed in Meterme**
Added an honest low-spend note on the Results page for workloads under $50/month: instead of pushing paid optimization, Meterme notes when sub-$50 cloud APIs remain cheaper than dedicated local hardware or self-hosting.

---

## 3. Aftan Faiz — Software Developer

- **Role:** Software Developer
- **Company & Stage:** Independent / early-stage builder
- **Approximate monthly LLM spend:** Mostly free tiers plus Google AI Pro and occasional ad-hoc Claude or ChatGPT Codex purchases when free quotas run out.

**Workflow & Pain Points**
Aftan routes tasks across multiple tools—T3 Code for free-tier models, Antigravity for heavier coding, and paid Claude or Codex when tasks get hard—and has explored FreeLLMAPI and OmniRoute. His biggest headache isn't token price alone; it is free-tier caps expiring mid-task, varying rate limits across providers, and tracking remaining credits manually across dashboards. He expressed willingness to pay around $5/month (~₹450) for a single layer that automates provider switching, rate-limit fallback, and usage tracking.

**Direct quotes**
- "T3 Code only has specific models."
- "Free models only have lower usage limits and run out."
- "When I run out, I just use Antigravity or buy Claude or ChatGPT Codex for that task."

**Most surprising thing he said**
His willingness to pay ($5/month) wasn't triggered by saving pennies on tokens—it was triggered by avoiding the friction of hitting rate limits and manually juggling multiple provider accounts.

**What it changed in Meterme**
Expanded the Meterline routing recommendation copy on the Results page to explain **provider fallback and multi-model routing reliability**, not just list-price savings.
