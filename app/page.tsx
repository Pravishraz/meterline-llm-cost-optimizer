"use client";
import { useEffect, useMemo, useState } from "react";
import { MODELS, PROVIDERS } from "@/lib/models";
import { analyse, fmtUSD, type WorkloadLine } from "@/lib/costEngine";

const blank = (): WorkloadLine => ({ id: Math.random().toString(36).slice(2), provider: "OpenAI", modelId: "gpt-5.6-sol",
  requestsPerMonth: 100000, avgInputTokens: 2000, avgOutputTokens: 500, taskType: "chat", quality: "high", cacheSharePct: 40, batchSharePct: 0 });
const KEY = "meterline-lines-v1";

export default function Home() {
  const [lines, setLines] = useState<WorkloadLine[]>([blank()]);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [reportUrl, setReportUrl] = useState("");
  const [lead, setLead] = useState({ email: "", company: "", role: "", spendBand: "$1k–$10k/mo" });
  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) setLines(JSON.parse(s)); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch {} }, [lines]);
  const result = useMemo(() => analyse(lines), [lines]);
  const upd = (i: number, patch: Partial<WorkloadLine>) => setLines(ls => ls.map((l, j) => j === i ? { ...l, ...patch } : l));

  async function intake() {
    setMsg("Reading your description…");
    const r = await fetch("/api/intake", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
    const d = await r.json();
    if (!r.ok) { setMsg(d.error ?? "Intake failed — manual form below works."); return; }
    setLines(d.lines); setMsg("Extracted below — please review/edit before trusting the numbers. Inferred fields are tagged.");
  }
  async function share() {
    const r = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines }) });
    const d = await r.json(); if (r.ok) setReportUrl(location.origin + d.url); else setMsg(d.error);
  }
  async function submitLead(e: React.FormEvent) {
    e.preventDefault();
    const id = reportUrl.split("/report/")[1] ?? "";
    const r = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...lead, reportId: id }) });
    setMsg(r.ok ? "Saved. We will email your report link." : "Could not save — check email.");
  }
  const maxLever = Math.max(1, ...result.leverTotals.map(l => l.saving));
  return <div>
    <h1>What is your LLM bill really buying?</h1>
    <p>Describe your workload. See current spend, cheaper suitable models, missed pricing levers, and honest monthly/annual savings. Free, no login. Email only after results.</p>

    <section className="card" aria-label="Plain English intake">
      <h2>Describe it in plain English</h2>
      <label htmlFor="desc">Example: “We run 200k support chats a month on GPT-5.6 Sol, about 2k input and 400 output tokens, half the prompt is the same system prompt, nothing can wait.”</label>
      <textarea id="desc" rows={4} maxLength={2000} value={text} onChange={e => setText(e.target.value)} />
      <p><button onClick={intake}>Extract workload</button></p>
      {msg && <p role="status">{msg}</p>}
    </section>

    <section aria-label="Workload lines">
      <h2>Your workload</h2>
      {lines.map((l, i) => <div className="card" key={l.id}>
        <strong>Line {i + 1}</strong>{l.inferred?.length ? <span className="tag">inferred: {l.inferred.join(", ")}</span> : null}
        <div className="grid">
          <div><label>Provider</label><select value={l.provider} onChange={e => { const p = e.target.value; const m = MODELS.find(x => x.provider === p)!; upd(i, { provider: p, modelId: m.modelId }); }}>
            {PROVIDERS.map(p => <option key={p}>{p}</option>)}</select></div>
          <div><label>Current model</label><select value={l.modelId} onChange={e => upd(i, { modelId: e.target.value })}>
            {MODELS.filter(m => m.provider === l.provider).map(m => <option key={m.modelId} value={m.modelId}>{m.displayName} ({m.tier})</option>)}</select></div>
          <div><label>Requests / month</label><input type="number" min={0} value={l.requestsPerMonth} onChange={e => upd(i, { requestsPerMonth: +e.target.value })} /></div>
          <div><label>Avg input tokens</label><input type="number" min={0} value={l.avgInputTokens} onChange={e => upd(i, { avgInputTokens: +e.target.value })} /></div>
          <div><label>Avg output tokens</label><input type="number" min={0} value={l.avgOutputTokens} onChange={e => upd(i, { avgOutputTokens: +e.target.value })} /></div>
          <div><label>Task type</label><select value={l.taskType} onChange={e => upd(i, { taskType: e.target.value as WorkloadLine["taskType"] })}>
            {["chat","coding","reasoning","extraction","classification","summarisation","rag","agents"].map(t => <option key={t}>{t}</option>)}</select></div>
          <div><label>Quality requirement</label><select value={l.quality} onChange={e => upd(i, { quality: e.target.value as WorkloadLine["quality"] })}>
            {["frontier","high","standard","basic"].map(t => <option key={t}>{t}</option>)}</select></div>
          <div><label>Repeated prefix (cache) %</label><input type="number" min={0} max={100} value={l.cacheSharePct} onChange={e => upd(i, { cacheSharePct: +e.target.value })} /></div>
          <div><label>Can wait 24h (batch) %</label><input type="number" min={0} max={100} value={l.batchSharePct} onChange={e => upd(i, { batchSharePct: +e.target.value })} /></div>
        </div>
        {lines.length > 1 && <p><button className="secondary" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove line</button></p>}
      </div>)}
      <button className="secondary" onClick={() => setLines([...lines, blank()])}>+ Add workload line</button>
    </section>

    <section className="card" aria-label="Results">
      <h2>Results</h2>
      <div className="grid">
        <div>Current monthly spend<div className="big">{fmtUSD(result.currentMonthly)}</div></div>
        <div>Optimised monthly<div className="big">{fmtUSD(result.optimisedMonthly)}</div></div>
        <div>With Meterline committed<div className="big save">{fmtUSD(result.meterlineMonthly)}</div></div>
        <div>Annual savings<div className="big save">{fmtUSD(result.annualSavings)}</div></div>
      </div>
      {result.verdict === "high" && <p><strong>You could save {fmtUSD(result.monthlySavings)}/month.</strong> Book a Meterline call below — this is exactly the spend we optimise.</p>}
      {(result.verdict === "low" || result.verdict === "efficient") && <p>Honest answer: your setup is already fairly efficient — savings are under $50/month, so we will not invent a bigger number. Join the price-drop list below instead.</p>}
      <h3>Savings by lever</h3>
      {result.leverTotals.map(l => <div className="bar-row" key={l.lever}><span>{l.lever}</span>
        <div className="bar" style={{ width: `${Math.max(1, l.saving / maxLever * 100)}%` }} aria-hidden="true" /><span>{fmtUSD(l.saving)}/mo</span></div>)}
      <p className="muted">Levers applied in order — downgrade, routing, caching, batch, committed — so savings never double-count.</p>
      {result.lines.map(r => <div key={r.line.id}>
        <h3>{r.currentModel.displayName} → {r.recommended.displayName}: save {fmtUSD(r.savings)}/mo</h3>
        <p>{r.reason}</p>
        <table><thead><tr><th>Top 3 suitable models</th><th>Monthly (with cache/batch)</th></tr></thead>
        <tbody>{r.top3.map(t => <tr key={t.model.modelId}><td>{t.model.displayName} ({t.model.provider})</td><td>{fmtUSD(t.cost)}</td></tr>)}</tbody></table>
      </div>)}
      <p><button onClick={share}>Create shareable report link</button></p>
      {reportUrl && <p>Share: <a href={reportUrl}>{reportUrl}</a> (public version hides email/company)</p>}
    </section>

    <section className="card" aria-label="Lead capture">
      <h2>{result.verdict === "high" ? "Get this report + a Meterline call" : "Email me this report / price-drop alerts"}</h2>
      <form onSubmit={submitLead}><div className="grid">
        <div><label>Email</label><input type="email" required value={lead.email} onChange={e => setLead({ ...lead, email: e.target.value })} /></div>
        <div><label>Company (optional)</label><input value={lead.company} onChange={e => setLead({ ...lead, company: e.target.value })} /></div>
        <div><label>Role (optional)</label><input value={lead.role} onChange={e => setLead({ ...lead, role: e.target.value })} /></div>
        <div><label>Monthly LLM spend</label><select value={lead.spendBand} onChange={e => setLead({ ...lead, spendBand: e.target.value })}>
          {["Under $1k/mo","$1k–$10k/mo","$10k–$50k/mo","$50k+/mo"].map(s => <option key={s}>{s}</option>)}</select></div>
      </div><p><button type="submit">Send my report</button></p></form>
    </section>
  </div>;
}
