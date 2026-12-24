# Meterline — LLM Cost Optimizer
Free, no-login web app that shows a team what its LLM workload really costs, which cheaper models still meet its quality bar, and which pricing levers (caching, batch, routing, committed capacity) it is missing. Built for engineering leads who own an LLM bill and suspect they are overpaying.
Deployed URL: https://meterline-llm-cost-optimizer-pi.vercel.app Demo video: TODO add link.
Screenshots: TODO add 3+ screenshots (intake, results, shareable report) under docs/ and embed here.
## Quick start
`npm install && cp .env.example .env.local && npm run dev` — manual form works with no keys. Plain-English intake needs `GEMINI_API_KEY`.
## Environment variables
See `.env.example`: GEMINI_API_KEY, GEMINI_MODEL, LLM_DAILY_CALL_CAP, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, RESEND_FROM.
## Decisions (trade-offs)
1. Deterministic cost engine in code, LLM only extracts fields — maths must be auditable, not hallucinated.
2. Next.js App Router + plain CSS instead of a component kit — fewer deps, better Lighthouse, full control; trade-off is hand-written styling.
3. TypeScript strict — pricing/model data is exactly where type errors cost money.
4. Supabase optional with local-JSON fallback — zero-config demo, real backend in production; fallback is ephemeral on serverless and documented as such.
5. Sequential lever application — savings sum exactly and never double-count; trade-off is order-dependence, documented in ARCHITECTURE.md.

