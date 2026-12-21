import { NextRequest, NextResponse } from "next/server";
import { saveReport, rateLimit } from "@/lib/store";
import { analyse } from "@/lib/costEngine";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(ip, 20)) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  if (!Array.isArray(b.lines) || b.lines.length === 0 || b.lines.length > 20)
    return NextResponse.json({ error: "lines required (max 20)" }, { status: 400 });
  // Recompute server-side with deterministic engine; never trust client totals.
  // Public payload contains models/volumes/savings only — no email/company.
  const result = analyse(b.lines);
  const id = await saveReport({ lines: b.lines, summary: {
    currentMonthly: result.currentMonthly, optimisedMonthly: result.optimisedMonthly,
    meterlineMonthly: result.meterlineMonthly, monthlySavings: result.monthlySavings,
    annualSavings: result.annualSavings, verdict: result.verdict } });
  return NextResponse.json({ id, url: `/report/${id}` });
}
