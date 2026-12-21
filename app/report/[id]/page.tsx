import { getReport } from "@/lib/store";
import { analyse, fmtUSD } from "@/lib/costEngine";
import type { Metadata } from "next";
export const dynamic = "force-dynamic";
async function load(id: string) {
  const r = await getReport(id);
  if (!r) return null;
  const payload = r.payload as { lines: Parameters<typeof analyse>[0] };
  return analyse(payload.lines);
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params; const result = await load(id);
  const title = result ? `We could save ${fmtUSD(result.annualSavings)}/year on LLM costs` : "Meterline report";
  return { title, description: "LLM cost optimisation report by Meterline.",
    openGraph: { title, description: "Current vs optimised LLM spend, by lever.", type: "website" },
    twitter: { card: "summary_large_image", title, description: "LLM cost optimisation report by Meterline." } };
}
export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const result = await load(id);
  if (!result) return <div><h1>Report not found</h1><p>It may have expired. <a href="/">Create a new report</a>.</p></div>;
  return <div><h1>LLM cost report</h1>
    <div className="grid">
      <div>Current monthly<div className="big">{fmtUSD(result.currentMonthly)}</div></div>
      <div>Optimised monthly<div className="big">{fmtUSD(result.optimisedMonthly)}</div></div>
      <div>Annual savings<div className="big save">{fmtUSD(result.annualSavings)}</div></div>
    </div>
    {result.lines.map(r => <div className="card" key={r.line.id}>
      <strong>{r.currentModel.displayName} → {r.recommended.displayName}</strong>
      <p>{r.line.requestsPerMonth.toLocaleString()} requests/mo · {r.line.avgInputTokens} in / {r.line.avgOutputTokens} out tokens · save {fmtUSD(r.savings)}/mo. {r.reason}</p>
    </div>)}
    <p><a href="/">Run your own workload →</a></p></div>;
}
