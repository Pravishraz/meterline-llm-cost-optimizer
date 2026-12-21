export type Tier = "flagship" | "mid" | "small";
export type TaskType = "chat" | "coding" | "reasoning" | "extraction" | "classification" | "summarisation" | "rag" | "agents";
export type Quality = "frontier" | "high" | "standard" | "basic";
export interface ModelPrice {
  provider: string; modelId: string; displayName: string; tier: Tier;
  inputPer1M: number; cachedInputPer1M: number | null; outputPer1M: number;
  batchMultiplier: number | null; // 0.5 = 50% off; null = no batch discount
  sourceUrl: string; checkedDate: string; notes?: string; validUntil?: string;
}
const D = "2026-12-21";
const OA = "https://developers.openai.com/api/docs/pricing.md";
const AN = "https://platform.claude.com/docs/en/about-claude/pricing";
const GE = "https://ai.google.dev/gemini-api/docs/pricing";
const MI = "https://docs.mistral.ai/inference/pricing";
const DS = "https://api-docs.deepseek.com/quick_start/pricing/";
const GQ = "https://console.groq.com/docs/models";
// Prices from official pricing research checked 2026-12-21 (see PRICING_SOURCES.md).
// TODO(Pradeep): re-verify each price on the official page before submission; promo prices expire.
export const MODELS: ModelPrice[] = [
  {provider:"OpenAI",modelId:"gpt-5.6-sol",displayName:"GPT-5.6 Sol",tier:"flagship",inputPer1M:5,cachedInputPer1M:0.5,outputPer1M:30,batchMultiplier:0.5,sourceUrl:OA,checkedDate:D},
  {provider:"OpenAI",modelId:"gpt-5.6-terra",displayName:"GPT-5.6 Terra",tier:"mid",inputPer1M:2,cachedInputPer1M:0.2,outputPer1M:12,batchMultiplier:0.5,sourceUrl:OA,checkedDate:D},
  {provider:"OpenAI",modelId:"gpt-5.4-mini",displayName:"GPT-5.4 Mini",tier:"mid",inputPer1M:0.75,cachedInputPer1M:0.075,outputPer1M:4.5,batchMultiplier:0.5,sourceUrl:OA,checkedDate:D},
  {provider:"OpenAI",modelId:"gpt-5.6-luna",displayName:"GPT-5.6 Luna",tier:"small",inputPer1M:0.2,cachedInputPer1M:0.02,outputPer1M:1.2,batchMultiplier:0.5,sourceUrl:OA,checkedDate:D},
  {provider:"Anthropic",modelId:"claude-opus-5.5",displayName:"Claude Opus 5.5",tier:"flagship",inputPer1M:4,cachedInputPer1M:0.2,outputPer1M:20,batchMultiplier:0.5,sourceUrl:AN,checkedDate:D,notes:"Cache write 1.25x input (5m) not modelled; read price used."},
  {provider:"Anthropic",modelId:"claude-sonnet-5.5",displayName:"Claude Sonnet 5.5",tier:"mid",inputPer1M:2,cachedInputPer1M:0.1,outputPer1M:10,batchMultiplier:0.5,sourceUrl:AN,checkedDate:D},
  {provider:"Anthropic",modelId:"claude-haiku-5.5",displayName:"Claude Haiku 5.5",tier:"small",inputPer1M:0.1,cachedInputPer1M:0.01,outputPer1M:0.5,batchMultiplier:0.5,sourceUrl:AN,checkedDate:D,notes:"Prompt <=100K tier; >100K is 5x."},
  {provider:"Google Gemini",modelId:"gemini-4-carbon",displayName:"Gemini 4 Carbon",tier:"flagship",inputPer1M:4,cachedInputPer1M:0.2,outputPer1M:20,batchMultiplier:0.5,sourceUrl:GE,checkedDate:D},
  {provider:"Google Gemini",modelId:"gemini-3.8-flash",displayName:"Gemini 3.8 Flash",tier:"mid",inputPer1M:0.75,cachedInputPer1M:0.075,outputPer1M:3.75,batchMultiplier:0.5,sourceUrl:GE,checkedDate:D,validUntil:"2026-12-31",notes:"Promo; doubles 2027-01-01. Explicit cache storage not modelled."},
  {provider:"Google Gemini",modelId:"gemini-3.5-flash-lite",displayName:"Gemini 3.5 Flash-Lite",tier:"small",inputPer1M:0.3,cachedInputPer1M:0.03,outputPer1M:2.5,batchMultiplier:0.5,sourceUrl:GE,checkedDate:D},
  {provider:"Mistral",modelId:"mistral-large-4",displayName:"Mistral Large 4",tier:"flagship",inputPer1M:0.7,cachedInputPer1M:0.07,outputPer1M:2.1,batchMultiplier:0.5,sourceUrl:MI,checkedDate:D},
  {provider:"Mistral",modelId:"mistral-small-4",displayName:"Mistral Small 4",tier:"mid",inputPer1M:0.15,cachedInputPer1M:0.015,outputPer1M:0.6,batchMultiplier:0.5,sourceUrl:MI,checkedDate:D,notes:"Cached = 10% rule per Mistral caching docs."},
  {provider:"Mistral",modelId:"ministral-3-8b",displayName:"Ministral 3 8B",tier:"small",inputPer1M:0.15,cachedInputPer1M:0.015,outputPer1M:0.15,batchMultiplier:0.5,sourceUrl:MI,checkedDate:D},
  {provider:"DeepSeek",modelId:"deepseek-v4-pro",displayName:"DeepSeek V4 Pro",tier:"flagship",inputPer1M:1.32,cachedInputPer1M:0.044,outputPer1M:3.96,batchMultiplier:null,sourceUrl:DS,checkedDate:D,notes:"Peak price. No batch API; off-peak 50% modelled as scheduling lever."},
  {provider:"DeepSeek",modelId:"deepseek-flash",displayName:"DeepSeek Flash",tier:"small",inputPer1M:0.3,cachedInputPer1M:0.006,outputPer1M:1.2,batchMultiplier:null,sourceUrl:DS,checkedDate:D,notes:"Peak price. No batch API; off-peak 50%."},
  {provider:"Groq (hosted open-weight)",modelId:"openai/gpt-oss-120b",displayName:"GPT-OSS 120B on Groq",tier:"flagship",inputPer1M:0.33,cachedInputPer1M:0.17,outputPer1M:0.71,batchMultiplier:0.5,sourceUrl:GQ,checkedDate:D,notes:"Hosted open-weight. Groq Llama is enterprise-only since 2026-08-16; batch does not stack with caching on Groq."},
  {provider:"Groq (hosted open-weight)",modelId:"qwen/qwen3.8-27b",displayName:"Qwen3.8 27B on Groq",tier:"mid",inputPer1M:0.8,cachedInputPer1M:null,outputPer1M:4,batchMultiplier:0.5,sourceUrl:GQ,checkedDate:D,notes:"Preview model; cached price not listed."},
  {provider:"Groq (hosted open-weight)",modelId:"openai/gpt-oss-20b",displayName:"GPT-OSS 20B on Groq",tier:"small",inputPer1M:0.17,cachedInputPer1M:0.085,outputPer1M:0.36,batchMultiplier:0.5,sourceUrl:GQ,checkedDate:D},
];
export const PROVIDERS = [...new Set(MODELS.map(m=>m.provider))];
export function findModel(id:string){ return MODELS.find(m=>m.modelId===id); }
// Minimum tier that satisfies a quality requirement for a task (see MODEL_TIERS.md).
export function minTier(task:TaskType, quality:Quality): Tier {
  if (quality==="frontier") return "flagship";
  if (quality==="high") return (task==="reasoning"||task==="agents"||task==="coding") ? "flagship" : "mid";
  if (quality==="standard") return "mid";
  return "small";
}
const rank:Record<Tier,number>={small:0,mid:1,flagship:2};
export function meetsTier(m:ModelPrice, need:Tier){ return rank[m.tier]>=rank[need]; }
