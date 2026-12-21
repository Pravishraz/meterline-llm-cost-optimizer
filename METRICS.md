# Metrics (draft — Pradeep to personalise, 200-500 words)
North Star: qualified savings reports created per week (report with >$1,000/month identified savings and email captured) — it captures real value delivered, not vanity traffic.
Input metrics: visitor -> report completion rate, report -> email rate, report share rate. First instrumentation: privacy-friendly analytics events for intake_used, report_created, email_captured, report_shared, plus server logs for intake failure rate and LLM cost per report.
Direction-change trigger: if report completion is under 15% after 1,000 visitors, intake/form friction is the problem — simplify before adding features. If high-savings share is under 10%, targeting is wrong — go upmarket. TODO Pradeep add real numbers after deploy.
