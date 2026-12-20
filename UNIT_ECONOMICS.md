# Unit Economics

## Customer Lifetime Value (LTV) to Meterline
Meterline sells **committed-use LLM API capacity** (at a flat 20% discount off provider list prices) and operates a **smart routing gateway**.

Assumptions for a typical qualified lead captured by Meterme (`>$1,000/mo` recoverable savings implies roughly `~$3,500–$10,000/mo` current spend):
- **Average post-optimization customer spend through Meterline:** **$4,000/month** ($48,000/year gross API volume)
- **Meterline net margin:**
  - Wholesale committed capacity arbitrage + routing fee: **15% gross margin** on routed/committed volume $\to$ **$600/month** gross profit per customer ($7,200/year)
  - Optional gateway reliability / monitoring SaaS add-on (validated at $5–$10/mo for small devs, ~$99/mo for teams) adds ~$1,188/year, but keeping it conservative at pure usage margin = **$600/mo gross profit**
- **Average customer retention:** **18 months** (API routing & committed capacity are sticky once integrated into production SDKs)
- **Conservative LTV:** $\$600 \times 18 = \mathbf{\$10,800}$ gross profit per converted customer.

## Customer Acquisition Cost (CAC) by GTM Channel
- **Channel 1 — `Show HN`, X & Community Threads ($0 ad spend):**
  - Founder/intern engineering time: ~20 hours/month at $50/hr = $1,000/mo.
  - Hosting + Neon + Resend + Gemini intake: ~$25/mo (capped at $\le\$5/\text{day}$ LLM intake).
  - If this drives 200 calculations $\to$ 3 paying customers/month, **Blended CAC $\approx$ $342**.
- **Channel 2 — Meterline Pre-Flight Shadow Audit (Outbound / Existing Pipeline):**
  - Sales/SDR time: ~10 hours/month ($600/mo) emailing prospects with personalized `/r/[id]` reports.
  - If it converts 2 customers/month, **CAC $\approx$ $300**.
- **LTV : CAC Ratio:** $\$10,800 / \$342 \approx \mathbf{31.6\text{x}}$ (healthy even if true LTV drops to $3,600 on 6-month retention: still $>10\text{x}$).

## Conversion Funnel Needed for Profitability
Suppose Meterme spends **$1,025/month** (time + infra) and processes **400 reports/month**:
- **Report $\to$ Email Captured:** 25% (`100` emails)
- **Email $\to$ High-Savings Qualified (`>$1,000/mo`):** 25% (`25` qualified leads)
- **Qualified Report $\to$ Call Booked:** 25% (`6.25` calls/month)
- **Call Booked $\to$ Paying Customer:** 25% (`1.56` new customers/month)
- **End-to-End Report $\to$ Paying Customer Rate:** $0.25 \times 0.25 \times 0.25 = \mathbf{1.56\%}$ (or **6.25%** of all saved-email leads).
- **Break-even check:** Just **1 new customer every 10 months** covers the $1,025/mo cost over an 18-month LTV ($10,800 vs $10,250). At 1.56 customers/month, payback period on $342 CAC is **< 1 month**.

## Path to $1M ARR in 18 Months
Note that **$1M ARR** for Meterline means **$1M in annualized net gross profit** (or $1M net revenue; assuming $1M annualized net revenue/margin at $600/mo = **$7,200/yr per customer**):
- **Customers needed:** $\$1,000,000 / \$7,200 \approx \mathbf{139\text{ active paying customers}}$ (or ~85 customers if average customer spend is $6,500/mo).
- **Monthly acquisition pace over 18 months:** Accounting for ~2%/mo churn, Meterline needs **~9 new paying customers per month**.
- **What must be true for Meterme alone to drive 9 customers/month:**
  1. At a 1.5% report-to-customer conversion rate, Meterme needs **~600 completed audits/month** (20/day)—reachable via recurring SEO (*"[model] vs [model] API cost"*), open-source pricing JSON embeds, and CTO report forwarding (`/r/[id]` viral loop).
  2. Self-serve **CSV usage import** + **1-click Meterline gateway drop-in** (same OpenAI-compatible base URL) so call-to-production takes < 1 day instead of a 4-week enterprise procurement cycle.
  3. Up-market mix: landing just **10 mid-market customers spending $20k/mo+** cuts total customer count required by more than half.
