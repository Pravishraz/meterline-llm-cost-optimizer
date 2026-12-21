import { NextRequest, NextResponse } from "next/server";
import { validateIntake, INTAKE_PROMPT, MODEL_IDS } from "@/lib/intake";
import { rateLimit, llmCapOk } from "@/lib/store";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(ip, 10)) return NextResponse.json({ error: "Rate limit exceeded. Use the manual form." }, { status: 429 });
  const { text } = await req.json().catch(() => ({}));
  if (!text || typeof text !== "string" || text.length > 2000)
    return NextResponse.json({ error: "Describe your workload in up to 2000 characters, or use the manual form." }, { status: 400 });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json({ error: "Plain-English intake is not configured (GEMINI_API_KEY missing). Manual form works fully." }, { status: 503 });
  if (!llmCapOk()) return NextResponse.json({ error: "Daily AI intake cap reached to bound cost. Manual form works fully." }, { status: 429 });
  try {
    const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: `${INTAKE_PROMPT}\nMODEL_IDS: ${MODEL_IDS.join(", ")}\n\nUser description:\n${text}` }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0, maxOutputTokens: 1024 } }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error(`Gemini ${r.status}`);
    const data = await r.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = JSON.parse(rawText);
    const result = validateIntake(parsed);
    if (!result.ok) return NextResponse.json({ error: "Could not extract a workload. Please review the manual form.", errors: result.errors }, { status: 422 });
    return NextResponse.json({ lines: result.lines, errors: result.errors });
  } catch {
    return NextResponse.json({ error: "AI intake failed or timed out. Manual form is ready below." }, { status: 502 });
  }
}
