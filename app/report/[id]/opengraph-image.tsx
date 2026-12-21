import { ImageResponse } from "next/og";
import { getReport } from "@/lib/store";
import { analyse, fmtUSD } from "@/lib/costEngine";
export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Meterline LLM savings report";
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let headline = "Meterline LLM Cost Optimizer";
  const r = await getReport(id).catch(() => null);
  if (r) { const result = analyse((r.payload as { lines: Parameters<typeof analyse>[0] }).lines);
    headline = `Save ${fmtUSD(result.annualSavings)}/year on LLM costs`; }
  return new ImageResponse(
    <div style={{ display:"flex", flexDirection:"column", justifyContent:"center", width:"100%", height:"100%",
      background:"#0d2b23", color:"#fff", padding:80, fontFamily:"sans-serif" }}>
      <div style={{ fontSize:36, color:"#7ee2b8", fontWeight:800 }}>Meterline</div>
      <div style={{ fontSize:72, fontWeight:800, lineHeight:1.1, marginTop:24 }}>{headline}</div>
      <div style={{ fontSize:30, marginTop:24 }}>Current vs optimised LLM spend, lever by lever.</div>
    </div>, size);
}
