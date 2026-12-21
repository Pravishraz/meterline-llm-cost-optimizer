import { MODELS } from "./models";
import type { WorkloadLine } from "./costEngine";
// Schema validation for LLM structured output. LLM never does maths; it only extracts fields.
const TASKS=["chat","coding","reasoning","extraction","classification","summarisation","rag","agents"];
const QUALITIES=["frontier","high","standard","basic"];
export interface IntakeResult { ok:boolean; lines:WorkloadLine[]; errors:string[] }
export function validateIntake(raw:unknown): IntakeResult {
  const errors:string[]=[]; const lines:WorkloadLine[]=[];
  const obj = raw as {lines?:unknown};
  if(!obj || !Array.isArray(obj.lines)) return {ok:false,lines,errors:["Response has no lines array"]};
  obj.lines.slice(0,10).forEach((item,i)=>{
    const l=item as Record<string,unknown>;
    const model=MODELS.find(m=>m.modelId===l.modelId) ?? MODELS.find(m=>m.displayName.toLowerCase()===String(l.model??"").toLowerCase());
    if(!model){errors.push(`Line ${i+1}: unknown model, skipped`);return;}
    const num=(k:string,def:number)=>{const v=Number(l[k]);return Number.isFinite(v)&&v>=0?v:def;};
    const inferred:string[]=[];
    const req=num("requestsPerMonth",0); if(!req) inferred.push("requestsPerMonth");
    const inTok=num("avgInputTokens",1000); if(l.avgInputTokens==null) inferred.push("avgInputTokens");
    const outTok=num("avgOutputTokens",500); if(l.avgOutputTokens==null) inferred.push("avgOutputTokens");
    lines.push({ id:`intake-${Date.now()}-${i}`, provider:model.provider, modelId:model.modelId,
      requestsPerMonth:req||10000, avgInputTokens:inTok, avgOutputTokens:outTok,
      taskType:(TASKS.includes(String(l.taskType))?l.taskType:"chat") as WorkloadLine["taskType"],
      quality:(QUALITIES.includes(String(l.quality))?l.quality:"standard") as WorkloadLine["quality"],
      cacheSharePct:Math.min(100,num("cacheSharePct",0)), batchSharePct:Math.min(100,num("batchSharePct",0)),
      inferred });
  });
  return { ok:lines.length>0, lines, errors };
}
export const INTAKE_PROMPT = `You extract LLM workload lines from a user's plain-English description.
Return ONLY JSON: {"lines":[{"modelId":"<one of MODEL_IDS>","requestsPerMonth":number,"avgInputTokens":number,"avgOutputTokens":number,"taskType":"chat|coding|reasoning|extraction|classification|summarisation|rag|agents","quality":"frontier|high|standard|basic","cacheSharePct":number,"batchSharePct":number}]}
Rules: never calculate costs or savings. If a value is not stated, omit the field instead of guessing. Map model names to the closest modelId. cacheSharePct = repeated system-prompt/prefix share. batchSharePct = share that can wait 24 hours.`;
export const MODEL_IDS = MODELS.map(m=>m.modelId);
