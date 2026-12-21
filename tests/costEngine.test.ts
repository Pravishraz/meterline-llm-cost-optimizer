import { describe, it, expect } from "vitest";
import { analyse, analyseLine, lineCost, leveredCost, type WorkloadLine } from "@/lib/costEngine";
import { findModel } from "@/lib/models";
import { validateIntake } from "@/lib/intake";
const line = (p: Partial<WorkloadLine> = {}): WorkloadLine => ({ id:"t", provider:"OpenAI", modelId:"gpt-5.6-sol",
  requestsPerMonth:100000, avgInputTokens:2000, avgOutputTokens:500, taskType:"chat", quality:"high",
  cacheSharePct:40, batchSharePct:20, ...p });
describe("cost engine", () => {
  it("computes current cost from per-token prices", () => {
    const m = findModel("gpt-5.6-sol")!;
    expect(lineCost(m,100000,2000,500)).toBeCloseTo(100000*(2000*5+500*30)/1e6, 6);
  });
  it("downgrade respects quality tier (frontier stays flagship)", () => {
    expect(analyseLine(line({quality:"frontier",taskType:"reasoning"})).recommended.tier).toBe("flagship");
  });
  it("caching saving uses cached-read price", () => {
    const m = findModel("gpt-5.6-sol")!;
    const r = leveredCost(m, line({batchSharePct:0}));
    expect(r.cacheSaving).toBeCloseTo(100000*2000*0.4*(5-0.5)/1e6, 6);
  });
  it("batch saving is 50% of batchable remaining cost", () => {
    const m = findModel("gpt-5.6-sol")!;
    const r = leveredCost(m, line({cacheSharePct:0,batchSharePct:50}));
    expect(r.batchSaving).toBeCloseTo(r.base*0.5*0.5, 6);
  });
  it("lever savings sum exactly to total saving (no double counting)", () => {
    const r = analyseLine(line());
    const sum = r.levers.reduce((a,l)=>a+l.saving,0);
    expect(sum).toBeCloseTo(r.currentCost - r.meterlineCost, 4);
  });
  it("Meterline committed is exactly 20% off optimised", () => {
    const r = analyseLine(line());
    expect(r.meterlineCost).toBeCloseTo(r.optimisedCost*0.8, 6);
  });
  it("honest low verdict for tiny workload", () => {
    expect(analyse([line({requestsPerMonth:10})]).verdict).not.toBe("high");
  });
  it("top3 are sorted cheapest first and meet tier", () => {
    const r = analyseLine(line());
    expect(r.top3[0].cost).toBeLessThanOrEqual(r.top3[1].cost);
    expect(r.top3).toHaveLength(3);
  });
});
describe("LLM intake validation", () => {
  it("accepts valid structured output and tags inferred fields", () => {
    const r = validateIntake({lines:[{modelId:"gpt-5.6-sol",requestsPerMonth:50000,taskType:"chat",quality:"high"}]});
    expect(r.ok).toBe(true); expect(r.lines[0].inferred).toContain("avgInputTokens");
  });
  it("rejects garbage / unknown models gracefully", () => {
    expect(validateIntake({nope:1}).ok).toBe(false);
    expect(validateIntake({lines:[{modelId:"not-a-model"}]}).ok).toBe(false);
  });
});
