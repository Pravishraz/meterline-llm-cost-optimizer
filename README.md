# Meterline — LLM Cost Optimizer

**Live app:** https://meterline-llm-cost-optimizer-pi.vercel.app

Free, no-login web app that shows a team what its LLM workload really costs, which cheaper models still meet its quality bar, and which pricing levers (caching, batch, routing, committed capacity) it is missing. Built for engineering leads who own an LLM bill and suspect they are overpaying.

## Screenshots

![Intake](docs/intake.jpg)
![Results](docs/results.jpg)
![Report](docs/report.jpg)

## Try it in 30 seconds

1. Open the live app.
2. Describe your workload in plain English, or fill the manual form.
3. See current monthly cost, optimised cost, annual savings, and savings by lever.
4. Share the public report link. Email is asked only after results.

## Features

- Multiple workload lines across 6 providers: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq hosted open-weight models.
- Plain-English intake with schema validation, review/edit, and manual fallback.
- Deterministic cost engine: downgrade, routing, prompt caching, batch/off-peak, committed capacity. No double-counting.
- Honest results: low spend or already-efficient workloads get no invented savings.
- Shareable public report URL with dynamic preview image, email/company stripped.
- Lead capture after results, with rate limits and daily LLM spend cap.

## Quick start

`npm install && cp .env.example .env.local && npm run dev`

Manual form works with no keys. Plain-English intake needs `GEMINI_API_KEY`.

## Environment variables

See `.env.example`: GEMINI_API_KEY, GEMINI_MODEL, LLM_DAILY_CALL_CAP, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, RESEND_FROM.

## Tests

`npm test` — cost-engine and intake validation tests.

## Decisions (trade-offs)

1. Deterministic cost engine in code, LLM only extracts fields — maths must be auditable, not hallucinated.
2. Next.js App Router + plain CSS instead of a component kit — fewer deps, better Lighthouse, full control; trade-off is hand-written styling.
3. TypeScript strict — pricing/model data is exactly where type errors cost money.
4. Supabase optional with local-JSON fallback — zero-config demo, real backend in production; fallback is ephemeral on serverless and documented as such.
5. Sequential lever application — savings sum exactly and never double-count; trade-off is order-dependence, documented in ARCHITECTURE.md.
