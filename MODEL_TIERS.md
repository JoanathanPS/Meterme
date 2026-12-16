# Model Quality Tiers by Task Type

Every model in Meterme's catalog is assigned a quality tier (**Tier 1 — Frontier**, **Tier 2 — Strong / Mid-tier**, **Tier 3 — Fast / Efficient**) for each of the six supported task types. The deterministic cost engine uses these tiers to ensure recommendations strictly respect the user's quality requirement:

- `"must stay frontier"` -> Eligible models: **Tier 1 only**
- `"good enough is fine"` -> Eligible models: **Tier 1 or Tier 2**
- `"cheapest that works"` -> Eligible models: **Tier 1, Tier 2, or Tier 3**

## Primary Benchmark & Documentation Sources (checked 2026-12-16)
- **Artificial Analysis Intelligence Index v5 & Coding Agent Index:** https://artificialanalysis.ai/
- **LMSYS Chatbot Arena (LMArena):** https://lmarena.ai/
- **OpenAI GPT-6 Model Documentation:** https://openai.com/api/pricing
- **Anthropic Claude 5.5 Documentation:** https://platform.claude.com/docs/en/about-claude/pricing
- **Google Gemini 4 Documentation:** https://ai.google.dev/gemini-api/docs/pricing
- **Mistral Model & Pricing Docs:** https://docs.mistral.ai/en/inference/pricing
- **DeepSeek V4 API Docs:** https://api-docs.deepseek.com/quick_start/pricing
- **Groq Models & Open-Weight Benchmarks:** https://console.groq.com/docs/models

---

## Tier Placement Matrix

| Model | Chat | Classification / Extraction | Summarisation | Code Generation | RAG / Q&A | Agentic / Multi-step |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `gpt-6.3-astra` | 1 | 1 | 1 | 1 | 1 | 1 |
| `gpt-6.2-sol` | 1 | 1 | 1 | 2 | 1 | 2 |
| `gpt-6-luna` | 3 | 1 | 2 | 3 | 2 | 3 |
| `claude-opus-5-5` | 1 | 1 | 1 | 1 | 1 | 1 |
| `claude-sonnet-5-5` | 1 | 1 | 1 | 1 | 1 | 2 |
| `claude-haiku-5-5` | 2 | 1 | 2 | 3 | 2 | 3 |
| `gemini-4-carbon` | 1 | 1 | 1 | 1 | 1 | 1 |
| `gemini-4-hydrogen` | 1 | 1 | 1 | 2 | 1 | 2 |
| `gemini-2.5-flash-lite` | 3 | 1 | 2 | 3 | 2 | 3 |
| `mistral-large-4` | 2 | 1 | 1 | 2 | 2 | 2 |
| `mistral-small-4` | 3 | 1 | 2 | 3 | 2 | 3 |
| `ministral-3b-2512` | 3 | 2 | 3 | 3 | 3 | 3 |
| `deepseek-v4-pro` | 1 | 1 | 1 | 1 | 1 | 2 |
| `deepseek-flash` | 2 | 1 | 2 | 2 | 2 | 3 |
| `openai/gpt-oss-120b` (Groq) | 2 | 1 | 2 | 2 | 2 | 2 |
| `llama-4-maverick-17b-128e-instruct` (Groq) | 2 | 1 | 2 | 2 | 2 | 3 |
| `llama-4-scout-17b-16e-instruct` (Groq) | 3 | 1 | 2 | 3 | 2 | 3 |

---

## Justification & Where Engineering Judgment Was Applied

1. **Classification / Extraction (`Tier 1` for almost all models except ultra-tiny 3B edge models):**
   Structured labeling, sentiment routing, and JSON field extraction are high-precision pattern tasks where modern small models (`gpt-6-luna`, `claude-haiku-5-5`, `gemini-2.5-flash-lite`, `deepseek-flash`, `llama-4-scout`) achieve near-ceiling accuracy when paired with schema enforcement. *Judgment call:* We kept `ministral-3b-2512` at Tier 2 for classification/extraction because multi-label schemas with subtle edge cases occasionally need >3B capacity.
2. **Code Generation & Agentic / Multi-step (Strict Tier 1 gating):**
   Per Artificial Analysis's Coding Agent Index and Terminal-Bench evaluations (`gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`, `claude-sonnet-5-5`, and `deepseek-v4-pro` for code), long-horizon tool calling and multi-file edits degrade sharply on smaller models due to cascading reasoning errors. *Judgment call:* `gpt-6.2-sol` and `gemini-4-hydrogen` are placed at Tier 2 for coding and agentic tasks even though they perform at Tier 1 on general chat/RAG—preventing Meterme from aggressively downgrading complex coding agents when the user selected `"must stay frontier"`.
3. **Mistral Large 4 vs. Proprietary Flagships:**
   On Artificial Analysis Intelligence Index v5, `mistral-large-4` scores ~26 vs. the mid-60s range of `gpt-6.3-astra` and `gemini-4-carbon`. *Judgment call:* We assign `mistral-large-4` Tier 1 for summarisation and classification, and Tier 2 for open-ended chat, code generation, RAG, and agentic tasks so `"must stay frontier"` users aren't routed down to a significantly lower intelligence-index tier.
4. **Open-Weight Models on Groq (`gpt-oss-120b`, `llama-4-maverick`, `llama-4-scout`):**
   Hosted MoE open-weight models offer ultra-fast inference (500+ tok/s) and strong instruction following on RAG/summarisation/extraction, but trail top closed-frontier models on multi-step tool chains. Placing `gpt-oss-120b` at Tier 2 across chat/code/RAG/agentic makes it a high-value `"good enough is fine"` recommendation without risking quality regressions for frontier-only tasks.
