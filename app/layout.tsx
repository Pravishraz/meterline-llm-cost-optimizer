import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Meterline — LLM Cost Optimizer",
  description: "See what your LLM workload really costs and where you are overpaying. Free, no login." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>
    <header className="top"><a href="/" className="brand">Meterline</a><span>LLM Cost Optimizer</span></header>
    <main>{children}</main>
    <footer className="foot">Estimates from published list prices checked 21 Dec 2026. Validate quality with your own evals before switching models.</footer>
  </body></html>;
}
