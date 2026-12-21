# Pricing Sources
All prices USD per 1M tokens, standard tier, checked 21 December 2026 on official provider pages. TODO Pradeep re-verify each cell before submission; Gemini 3.8 Flash promo doubles 2027-01-01.
| Provider | Official source | Batch | Caching notes |
|---|---|---|---|
| OpenAI | https://developers.openai.com/api/docs/pricing.md | 50% | Cached read ~10% input; cache writes on newer models not modelled |
| Anthropic | https://platform.claude.com/docs/en/about-claude/pricing | 50% | Cache read 5-10% input; write 1.25x/2x not modelled |
| Google Gemini | https://ai.google.dev/gemini-api/docs/pricing | 50% | Explicit cache storage/hr not modelled; promo expiry noted in dataset |
| Mistral | https://docs.mistral.ai/inference/pricing | 50% | Cached billed 10% input per caching docs |
| DeepSeek | https://api-docs.deepseek.com/quick_start/pricing/ | none | No batch API; off-peak 50% modelled as scheduling; cache hit ~2% |
| Groq hosted open-weight | https://console.groq.com/docs/models | 50% | GPT-OSS caching 50% off cached input; batch does not stack with caching on Groq. Llama on Groq is enterprise-only since 2026-08-16 (Contact Sales), so GPT-OSS/Qwen hosted open-weight models are used instead of stale Llama prices |
Dataset with per-model prices, source URL and checked date: lib/models.ts.
