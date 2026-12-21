# Prompts
Full intake prompt is in lib/intake.ts (INTAKE_PROMPT). Summary: extract workload lines as JSON only, modelId from allowed list, omit unknown fields instead of guessing, never calculate costs/savings, map cacheSharePct to repeated prefix and batchSharePct to 24h-wait share.
Output schema: {lines:[{modelId,requestsPerMonth,avgInputTokens,avgOutputTokens,taskType,quality,cacheSharePct,batchSharePct}]} validated in validateIntake(); unknown models skipped, missing numeric fields defaulted and tagged inferred in UI, invalid response falls back to manual form.
Rationale: LLM is good at extraction, bad at arithmetic; deterministic engine owns all maths. Temperature 0, JSON mime type, max 1024 output tokens.
Unsuccessful attempts: TODO Pradeep record real prompt iterations during testing (e.g. free-text answers, invented models) and fixes.
