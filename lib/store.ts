import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
// Backend storage: Supabase REST if env configured, else local JSON file fallback (dev/demo).
// On serverless, local file is ephemeral — set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in production.
const DIR = path.join(process.cwd(), ".data");
async function readJson<T>(name:string, fallback:T):Promise<T>{
  try{ return JSON.parse(await fs.readFile(path.join(DIR,name),"utf8")); }catch{ return fallback; }
}
async function writeJson(name:string, data:unknown){
  await fs.mkdir(DIR,{recursive:true});
  await fs.writeFile(path.join(DIR,name), JSON.stringify(data,null,2));
}
export interface StoredReport { id:string; createdAt:string; payload:unknown }
export interface Lead { email:string; company?:string; role?:string; spendBand?:string; reportId?:string; createdAt:string }
async function supabaseInsert(table:string, row:unknown){
  const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key) return false;
  const r=await fetch(`${url}/rest/v1/${table}`,{method:"POST",headers:{apikey:key,Authorization:`Bearer ${key}`,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(row)});
  return r.ok;
}
export async function saveReport(payload:unknown):Promise<string>{
  const id=crypto.randomBytes(6).toString("base64url");
  const row:StoredReport={id,createdAt:new Date().toISOString(),payload};
  if(await supabaseInsert("reports",row)) return id;
  const all=await readJson<StoredReport[]>("reports.json",[]); all.push(row); await writeJson("reports.json",all);
  return id;
}
export async function getReport(id:string):Promise<StoredReport|null>{
  const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(url&&key){
    const r=await fetch(`${url}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=*`,{headers:{apikey:key,Authorization:`Bearer ${key}`}});
    if(r.ok){ const rows=await r.json(); if(rows[0]) return rows[0]; }
  }
  const all=await readJson<StoredReport[]>("reports.json",[]);
  return all.find(r=>r.id===id)??null;
}
export async function saveLead(lead:Lead){
  if(await supabaseInsert("leads",lead)) return;
  const all=await readJson<Lead[]>("leads.json",[]); all.push(lead); await writeJson("leads.json",all);
}
// Simple in-memory rate limit + daily LLM spend cap (per instance; document in ARCHITECTURE).
const hits=new Map<string,{count:number,reset:number}>();
export function rateLimit(ip:string, limit=20, windowMs=60_000){
  const now=Date.now(); const cur=hits.get(ip);
  if(!cur||now>cur.reset){hits.set(ip,{count:1,reset:now+windowMs});return true;}
  cur.count++; return cur.count<=limit;
}
let llmDay="", llmCalls=0;
export function llmCapOk(){
  const today=new Date().toISOString().slice(0,10);
  if(today!==llmDay){llmDay=today;llmCalls=0;}
  const cap=Number(process.env.LLM_DAILY_CALL_CAP??200); // hard cap; each call is tiny, keeps spend << $5/day
  if(llmCalls>=cap) return false;
  llmCalls++; return true;
}
