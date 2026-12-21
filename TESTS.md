# Tests
Run: `npm test` (Vitest). CI runs lint/typecheck + tests on every push to main.
| Test | File | Covers |
|---|---|---|
| current cost from per-token prices | tests/costEngine.test.ts | lineCost maths |
| downgrade respects quality tier | tests/costEngine.test.ts | frontier stays flagship |
| caching saving uses cached-read price | tests/costEngine.test.ts | cache lever |
| batch saving 50% of batchable remainder | tests/costEngine.test.ts | batch lever |
| lever savings sum exactly, no double-counting | tests/costEngine.test.ts | sequential levers |
| Meterline committed exactly 20% off | tests/costEngine.test.ts | committed lever |
| honest low verdict tiny workload | tests/costEngine.test.ts | no invented savings |
| top3 sorted and tier-meeting | tests/costEngine.test.ts | comparison |
| intake accepts valid JSON, tags inferred | tests/costEngine.test.ts | LLM output validation |
| intake rejects garbage/unknown model | tests/costEngine.test.ts | LLM failure fallback |
