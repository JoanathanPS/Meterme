# Pricing Sources

All per-token rates below are in **USD per 1M tokens** and were checked against official provider documentation on **2026-12-16**.

## OpenAI
- `gpt-6.3-astra` (flagship): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- `gpt-6.2-sol` (mid-tier): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- `gpt-6-luna` (smallest): input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Prompt caching (`gpt-6.3-astra`, 30m TTL): write $10.00 / read $0.40 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Prompt caching (`gpt-6.2-sol`, 30m TTL): write $2.50 / read $0.10 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Prompt caching (`gpt-6-luna`, 30m TTL): write $0.125 / read $0.01 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Batch API (24h window): flat 50% discount on standard input and output rates across all three models — https://openai.com/api/pricing — checked 2026-12-16

## Anthropic
- `claude-opus-5-5` (flagship): input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-sonnet-5-5` (mid-tier): input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-haiku-5-5` (smallest, prompts <= 100K tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching (`claude-opus-5-5`, 5-min TTL): write $5.00 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching (`claude-sonnet-5-5`, 5-min TTL): write $2.50 / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching (`claude-haiku-5-5`, 5-min TTL): write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Message Batches API: flat 50% discount on standard input and output rates; stacks with prompt caching — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16

## Google (Gemini)
- `gemini-4-carbon` (flagship): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-4-hydrogen` (mid-tier): input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-2.5-flash-lite` (smallest): input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Prompt caching (`gemini-4-carbon`, 5-min explicit TTL): write $5.00 (1.25x) / read $0.20 (0.05x) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Prompt caching (`gemini-4-hydrogen`, 5-min explicit TTL): write $1.875 (1.25x) / read $0.075 (0.05x) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Prompt caching (`gemini-2.5-flash-lite`): write $0.10 (no write surcharge on implicit cache) / read $0.01 (0.10x) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Batch API (24h window): flat 50% discount on standard input and output rates — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16

## Mistral
- `mistral-large-4` (flagship, public preview): input $1.36 / output $4.18 per 1M tokens — https://docs.mistral.ai/en/inference/pricing — checked 2026-12-16
- `mistral-small-4` (mid-tier, `mistral-small-latest`): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/en/inference/pricing — checked 2026-12-16
- `ministral-3b-2512` (smallest, Ministral 3 3B): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/en/inference/pricing — checked 2026-12-16
- Prompt caching (automatic prefix matching, no write surcharge): read $0.14 (`mistral-large-4`), $0.015 (`mistral-small-4`), $0.01 (`ministral-3b-2512`) per 1M tokens — https://docs.mistral.ai/en/inference/pricing — checked 2026-12-16
- Batch API: flat 50% discount on standard list rates — https://docs.mistral.ai/en/inference/pricing — checked 2026-12-16

## DeepSeek
- Note: As of December 2026, DeepSeek retired legacy `deepseek-chat` and `deepseek-reasoner` aliases and consolidated into two API models (`deepseek-v4-pro` and `deepseek-flash`), with Peak (2x, Mon–Fri 01:00–04:00 & 06:00–10:00 UTC) vs. Off-Peak schedules. In the cost engine we model `deepseek-v4-pro` at standard Peak/Off-Peak rates (using Off-Peak as the default baseline and noting Peak 2x in the UI) and do not invent a third DeepSeek SKU.
- `deepseek-v4-pro` (flagship, Off-Peak): input $0.66 / output $1.98 per 1M tokens (Peak: $1.32 / $3.96) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- `deepseek-flash` (smallest/fast, `DeepSeek-V4.1-Flash`, Off-Peak): input $0.15 / output $0.60 per 1M tokens (Peak: $0.30 / $1.20) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Prompt caching (automatic context cache, no write surcharge): cache hit $0.022 (`deepseek-v4-pro` Off-Peak) / $0.003 (`deepseek-flash` Off-Peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Batch API: Not offered as a separate 24h Batch SKU (off-peak scheduling provides the 50% discount instead; `supportsBatch: false` in engine).

## Groq (Hosted Open-Weight)
- `openai/gpt-oss-120b` (flagship open-weight on Groq): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
- `llama-4-maverick-17b-128e-instruct` (mid-tier open-weight on Groq): input $0.20 / output $0.60 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-16
- `llama-4-scout-17b-16e-instruct` (smallest open-weight on Groq): input $0.11 / output $0.34 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-16
- Prompt caching (automatic prefix caching, 2h idle TTL, no write surcharge): 50% off cached input ($0.165 / $0.10 / $0.055 per 1M tokens) — https://groq.com/pricing/ — checked 2026-12-16
- Batch API (24h–7d window): 50% off standard input and output rates; **does not stack with prompt caching** per Groq billing rules — https://groq.com/pricing/ — checked 2026-12-16
