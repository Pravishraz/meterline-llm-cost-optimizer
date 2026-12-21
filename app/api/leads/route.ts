import { NextRequest, NextResponse } from "next/server";
import { saveLead, rateLimit } from "@/lib/store";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(ip, 10)) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const email = String(b.email ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  await saveLead({ email, company: String(b.company ?? "").slice(0,120), role: String(b.role ?? "").slice(0,80),
    spendBand: String(b.spendBand ?? "").slice(0,40), reportId: String(b.reportId ?? ""), createdAt: new Date().toISOString() });
  // Transactional email: Resend if configured (free tier), else stored only.
  if (process.env.RESEND_API_KEY && b.reportId) {
    const origin = req.nextUrl.origin;
    await fetch("https://api.resend.com/emails", { method:"POST",
      headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json"},
      body: JSON.stringify({ from: process.env.RESEND_FROM ?? "Meterline <onboarding@resend.dev>", to:[email],
        subject:"Your Meterline LLM cost report", text:`Your report: ${origin}/report/${b.reportId}` }) }).catch(()=>null);
  }
  return NextResponse.json({ ok: true });
}
