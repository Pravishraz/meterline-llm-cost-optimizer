# Architecture
```mermaid
flowchart LR
  U[Visitor] --> UI[Next.js page: intake + workload form]
  UI -->|plain English| API1[/api/intake server route/]
  API1 -->|structured JSON, schema-validated| GEM[Gemini API]
  UI --> ENG[Deterministic cost engine lib/costEngine.ts]
  UI -->|create report| API2[/api/reports recompute server-side/]
  UI -->|email after results| API3[/api/leads/]
  API2 --> DB[(Supabase or local JSON fallback)]
  API3 --> DB
  API3 --> RES[Resend email]
  DB --> REP[/report/id public page + OG image/]
```
Data flow: form state persists in localStorage; results compute client-side instantly and are recomputed server-side when a shareable report is created (client totals never trusted). Public report payload contains models/volumes/savings only, never email/company.
Stack rationale: Next.js App Router (SSR report pages, OG image route, API routes in one deploy), TypeScript, plain CSS for Lighthouse/accessibility. Tailwind was feasible but unnecessary weight for this UI.
LLM bounds: intake only, max 2000 chars in, 1024 tokens out, temperature 0, 15s timeout, per-IP rate limit, daily call cap env (default 200) keeping spend far under $5/day; cap-hit and failure fall back to manual form with a clear message.
Scaling to 10,000 reports/day: stateless API routes scale horizontally on Vercel; move storage to Supabase Postgres with indexed id; rate limiting and daily cap move to Redis/Upstash; OG images cached at edge; pricing dataset versioned in repo and updated by PR.
Lever order (no double-counting): model downgrade -> routing easy share (60% assumption, stated in UI) -> prompt caching on repeated prefix -> batch/off-peak on remaining cost -> Meterline committed 20% shown separately. Each lever saving = cost before - cost after, so they sum exactly to total saving (unit-tested).
