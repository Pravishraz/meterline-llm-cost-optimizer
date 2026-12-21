import { MODELS, ModelPrice, TaskType, Quality, findModel, minTier, meetsTier } from "./models";

export interface WorkloadLine {
  id: string; provider: string; modelId: string;
  requestsPerMonth: number; avgInputTokens: number; avgOutputTokens: number;
  taskType: TaskType; quality: Quality;
  cacheSharePct: number;   // repeated-prefix share of input tokens, 0-100
  batchSharePct: number;   // share that can wait up to 24h, 0-100
  inferred?: string[];     // fields inferred by plain-English intake
}
export interface LeverSaving { lever: string; saving: number; note: string }
export interface LineResult {
  line: WorkloadLine; currentModel: ModelPrice; currentCost: number;
  recommended: ModelPrice; optimisedCost: number; // before Meterline committed discount
  meterlineCost: number; savings: number; annualSavings: number;
  levers: LeverSaving[]; top3: { model: ModelPrice; cost: number }[];
  reason: string;
}
export interface ReportResult {
  lines: LineResult[]; currentMonthly: number; optimisedMonthly: number;
  meterlineMonthly: number; monthlySavings: number; annualSavings: number;
  leverTotals: LeverSaving[]; verdict: "high" | "medium" | "low" | "efficient";
}
export const EASY_ROUTING_SHARE = 0.6; // stated assumption: 60% of requests are "easy"
export const METERLINE_DISCOUNT = 0.2;

const clampPct = (n:number)=>Math.min(100,Math.max(0,Number.isFinite(n)?n:0));
export function lineCost(m:ModelPrice, req:number, inTok:number, outTok:number){
  return req*(inTok*m.inputPer1M + outTok*m.outputPer1M)/1e6;
}
// Cost after caching + batch levers for a given model (sequential, no double count).
export function leveredCost(m:ModelPrice, line:WorkloadLine){
  const req=Math.max(0,line.requestsPerMonth), inTok=Math.max(0,line.avgInputTokens), outTok=Math.max(0,line.avgOutputTokens);
  const base = lineCost(m,req,inTok,outTok);
  // 1) Prompt caching on repeated-prefix share of input.
  let afterCache = base, cacheSaving = 0;
  if (m.cachedInputPer1M!=null){
    const cachedTokens = req*inTok*clampPct(line.cacheSharePct)/100;
    cacheSaving = cachedTokens*(m.inputPer1M-m.cachedInputPer1M)/1e6;
    afterCache = base - cacheSaving;
  }
  // 2) Batch (or DeepSeek off-peak scheduling) on batchable share of remaining cost.
  const mult = m.batchMultiplier ?? 0.5; // DeepSeek: off-peak = 50% of peak
  const batchSaving = afterCache * clampPct(line.batchSharePct)/100 * (1-mult);
  const afterBatch = afterCache - batchSaving;
  return { base, cacheSaving, batchSaving, final: afterBatch,
    batchLabel: m.batchMultiplier==null ? "Off-peak scheduling (DeepSeek has no batch API)" : "Batch pricing (24h)" };
}
export function cheapestMeeting(line:WorkloadLine): ModelPrice {
  const need = minTier(line.taskType, line.quality);
  const candidates = MODELS.filter(m=>meetsTier(m,need));
  return candidates.reduce((best,m)=> leveredCost(m,line).final < leveredCost(best,line).final ? m : best, candidates[0]);
}
export function analyseLine(line:WorkloadLine): LineResult {
  const current = findModel(line.modelId) ?? MODELS[0];
  const currentCost = lineCost(current,line.requestsPerMonth,line.avgInputTokens,line.avgOutputTokens);
  const recommended = cheapestMeeting(line);
  // Sequential levers so savings sum exactly (no double counting):
  // A downgrade+routing, B caching, C batch, D Meterline committed (shown separately in total).
  const need = minTier(line.taskType, line.quality);
  const small = MODELS.filter(m=>m.tier==="small").reduce((b,m)=>leveredCost(m,line).final<leveredCost(b,line).final?m:b);
  // Routing: easy share to cheapest small model only if quality allows basic/standard tasks.
  const routingAllowed = line.quality==="basic" || line.quality==="standard";
  const recBase = lineCost(recommended,line.requestsPerMonth,line.avgInputTokens,line.avgOutputTokens);
  let routedBase = recBase, routingSaving = 0;
  if (routingAllowed && small.modelId!==recommended.modelId){
    const easyLine = {...line, requestsPerMonth: line.requestsPerMonth*EASY_ROUTING_SHARE};
    const hardLine = {...line, requestsPerMonth: line.requestsPerMonth*(1-EASY_ROUTING_SHARE)};
    const routed = lineCost(small,easyLine.requestsPerMonth,line.avgInputTokens,line.avgOutputTokens)
                 + lineCost(recommended,hardLine.requestsPerMonth,line.avgInputTokens,line.avgOutputTokens);
    if (routed < recBase){ routedBase = routed; routingSaving = recBase - routed; }
  }
  const downgradeSaving = Math.max(0, currentCost - recBase);
  // Caching + batch computed on recommended model, scaled to routed base proportion.
  const lev = leveredCost(recommended, line);
  const scale = recBase>0 ? routedBase/recBase : 1;
  const cacheSaving = lev.cacheSaving*scale;
  const batchSaving = lev.batchSaving*scale;
  const optimisedCost = Math.max(0, routedBase - cacheSaving - batchSaving);
  const meterlineCost = optimisedCost*(1-METERLINE_DISCOUNT);
  const levers: LeverSaving[] = [
    {lever:"Model downgrade", saving:downgradeSaving, note:`Cheapest model meeting ${need} tier for ${line.taskType}/${line.quality}: ${recommended.displayName}.`},
    {lever:"Routing easy requests", saving:routingSaving, note: routingAllowed?`Assumes ${EASY_ROUTING_SHARE*100}% of requests are easy and can go to ${small.displayName}; validate with evals.`:"Not applied: quality requirement too high for small-model routing."},
    {lever:"Prompt caching", saving:cacheSaving, note:`${clampPct(line.cacheSharePct)}% repeated prefix billed at cached-read price. Cache write/storage costs excluded.`},
    {lever:lev.batchLabel, saving:batchSaving, note:`${clampPct(line.batchSharePct)}% of remaining cost at 50% batch/off-peak rate.`},
    {lever:"Meterline committed capacity", saving:optimisedCost-meterlineCost, note:"Flat 20% off list on final optimised cost, shown separately."},
  ];
  const top3 = MODELS.filter(m=>meetsTier(m,need))
    .map(m=>({model:m,cost:leveredCost(m,line).final}))
    .sort((a,b)=>a.cost-b.cost).slice(0,3);
  const savings = currentCost - meterlineCost;
  const reason = recommended.modelId===current.modelId
    ? `Already on a cost-efficient model for this tier; savings come from caching/batch/committed pricing.`
    : `Switch ${current.displayName} → ${recommended.displayName} (meets ${need} tier) and apply caching/batch where possible.`;
  return { line, currentModel:current, currentCost, recommended, optimisedCost, meterlineCost,
    savings, annualSavings:savings*12, levers, top3, reason };
}
export function analyse(lines:WorkloadLine[]): ReportResult {
  const results = lines.filter(l=>l.requestsPerMonth>0).map(analyseLine);
  const sum=(f:(r:LineResult)=>number)=>results.reduce((a,r)=>a+f(r),0);
  const currentMonthly=sum(r=>r.currentCost), optimisedMonthly=sum(r=>r.optimisedCost), meterlineMonthly=sum(r=>r.meterlineCost);
  const monthlySavings=currentMonthly-meterlineMonthly;
  const leverMap=new Map<string,LeverSaving>();
  for(const r of results) for(const l of r.levers){
    const key=l.lever.startsWith("Batch")||l.lever.startsWith("Off-peak")?"Batch / off-peak":l.lever;
    const cur=leverMap.get(key)??{lever:key,saving:0,note:l.note}; cur.saving+=l.saving; leverMap.set(key,cur);
  }
  const verdict = monthlySavings>1000?"high":monthlySavings>=50?"medium":monthlySavings>0?"low":"efficient";
  return { lines:results, currentMonthly, optimisedMonthly, meterlineMonthly, monthlySavings,
    annualSavings:monthlySavings*12, leverTotals:[...leverMap.values()].sort((a,b)=>b.saving-a.saving), verdict };
}
export const fmtUSD=(n:number)=>"$"+n.toLocaleString("en-US",{maximumFractionDigits:n<100?2:0});
