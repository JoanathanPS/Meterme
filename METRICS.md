# Product Metrics

## North Star Metric
**Qualified High-Savings Reports Shared or Saved per Week** (specifically, completed audits showing $\ge\$1,000/\text{month}$ in recoverable savings where the user either saves the report via email or shares the public `/r/[id]` link).

*Why this and not Daily Active Users:* Engineers audit their LLM stack a few times a year (after a launch, an invoice shock, or a major model release), not every morning. Optimizing for DAU would incentivize noisy notifications or gimmicks. Meterline makes money when high-spend teams discover real savings, share the link with their CTO/founder to justify switching, and book a gateway/committed-capacity call.

## 3 Input Metrics That Drive the North Star
1. **Landing $\to$ Calculation Completion Rate (`>= 35%` target):** Measures whether the plain-English AI intake + manual form remove enough friction (especially token-count guesswork) for cold Hacker News / X visitors to actually finish an audit.
2. **Shareable Link Creation & Second-Viewer Rate (`>= 25%` of calculations saved, `>= 30%` of `/r/[id]` URLs opened by a second IP):** Measures trust in the deterministic math and organic internal distribution (engineers forwarding `/r/[id]` to budget owners).
3. **High-Savings Email $\to$ Call Booked Conversion Rate (`>= 20%` target on `>$1,000/mo` audits):** Measures whether Meterline’s 20% committed capacity + multi-provider fallback value proposition resonates once savings are proven.

## What We Would Instrument First
Before adding complex funnels, instrument four minimal, privacy-safe server/client events:
1. `intake_submitted` (`mode: "ai" | "manual"`, `fallback_triggered: boolean`)
2. `calculation_completed` (`line_count`, `savings_band: "<50" | "50_1000" | ">1000"`)
3. `report_saved` (`alert_only: boolean`, `email_sent: boolean`)
4. `public_report_viewed` (`report_id`, `is_unique_viewer`)

## The Number That Would Make Us Change Direction
If **Calculation Completion Rate drops below 15%** after 300+ visitors (meaning visitors bounce at the intake form), we would replace manual/plain-English entry with **direct OpenAI/Anthropic usage CSV upload and 1-click SDK header inspection** as the primary intake.

Conversely, if **High-Savings Email $\to$ Call Booked stays below 5%** across 50+ qualified leads, it signals teams trust the savings math enough to DIY downgrades/caching themselves rather than buying Meterline capacity—meaning we should pivot the product toward a self-serve **$5–$10/mo multi-provider rate-limit & fallback proxy** (directly matching the willingness-to-pay we heard from Aftan and Vijai in `CUSTOMER_CONVERSATIONS.md`).
