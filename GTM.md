# Go-To-Market Plan

## Target User
**Staff / Founding Engineers and VPs of Engineering at Seed-to-Series B B2B SaaS companies (10–80 employees)** running production LLM features—such as customer support copilots, document extraction pipelines, or code/SQL assistants—spending **$2,000–$25,000/month** across OpenAI, Anthropic, or Google APIs. They own gross margin and latency SLAs, not hobbyists on flat-rate IDE plans.

## The Trigger Moment
The founder or finance lead forwards last month’s OpenAI/Anthropic invoice—usually after an agent retry loop or feature launch doubled token spend—and asks: *"Why did our AI bill jump 2.4x, and why is our gross margin dropping?"* That night, the engineering lead searches: *"reduce OpenAI API bill without hurting quality"*, *"prompt caching vs batch API savings"*, or *"when to switch from Opus/Astra to Haiku/Flash."*

## Where They Spend Time Online
- **Reddit:** `r/SaaS`, `r/LangChain`, `r/LocalLLaMA`, `r/ExperiencedDevs`
- **Newsletters & Aggregators:** Hacker News (`Show HN`), *Latent Space*, *Ben’s Bites*, *TLDR AI*
- **Discord & Slack:** Latent Space Discord, LangChain Discord, MLOps Community Slack, YC Startup School / founder Slack groups
- **X Lists:** Applied AI engineering practitioners (Simon Willison, Hamel Husain, swyx, Jason Liu, Shreya Shankar)

## Getting the First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–7 — Launch Posts with Real Audit Receipts:** Ship a `Show HN` post (*"Show HN: Meterme — deterministic LLM cost & routing audit across 6 providers"*) and a 5-tweet X thread dissecting 3 realistic SaaS workloads (showing exact caching + batch + routing math, not generic advice). Target: 45–60 visitors trying the calculator.
2. **Days 8–18 — Pain-Point Replies in Niche Communities:** Monitor `r/SaaS`, `r/LangChain`, and MLOps Slack daily for engineers asking how to cut token bills or debug context bloat. Reply with a genuinely helpful breakdown of their prompt/batch setup and attach a pre-filled public `/r/[id]` Meterme report link tailored to their numbers. Target: 25–30 users.
3. **Days 19–30 — Open-Source Pricing Repo & Newsletter Pitches:** Publish Meterme’s verified `PRICING_SOURCES.md` + `MODEL_TIERS.md` dataset as a lightweight JSON feed on GitHub and pitch 3 developer-focused newsletters (*Latent Space*, *TLDR AI*, *Pointer.io*) with a 1-paragraph benchmark insight on non-stacking caching/batch rules. Target: 20–30 users.

## One Distribution Channel Only Meterline Can Use
**Meterline’s Existing Gateway & Waitlist Shadow Logs:** Meterline already sits in the request path or onboarding pipeline for teams testing committed-use capacity. Offering Meterme as a zero-login **"pre-flight shadow audit"**—letting prospects paste 24 hours of aggregate request volume or sample traffic shapes to see exact guaranteed 20% committed savings *plus* routing gains before signing a contract—creates a zero-CAC, high-intent funnel no generic blog calculator can replicate.

## What Good Week-1 Numbers Look Like
- **350+** unique visitors
- **120+** completed workload calculations (`>= 34%` visitor-to-calculation rate)
- **30+** saved/emailed reports (`>= 25%` calculation-to-email rate)
- **6+** qualified Meterline calls booked from `>$1,000/mo` savings reports
- **8+** public `/r/[id]` share links opened by a second visitor (colleague/CTO forwarding)
