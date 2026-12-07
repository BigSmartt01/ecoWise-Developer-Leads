# ecoWise Developer Leads: Improvements & Phase Status

Last updated: 2026-12-07

| Phase / Initiative | Status | Notes / Proof |
|---|---|---|
| Archive unauthenticated Testing utilities (SSRF/token leak) | `done` | Archived `LAl1RQzlRBTaVRwr`, `zsdBLuE2V87p8q85`, `1qPc56VXH0Cviy5V` |
| Dedicated Error Monitor + Observability Data Table | `done` | `luflRG7nS0XawSOE` published; wired to all 9 workflows |
| Clean 50-col Sheets schema + `suppression` tab + Twenty cleanup | `done` | Zero duplicate/leaked columns; custom `State` field deleted |
| Single Daily Orchestrator (06:00 WAT) replacing broken 6-field crons | `done` | `hqvlwkPwoqrZ1msK` (`exec 896`) |
| SHA-256 content-hash Data Table cache in `Developer Leads` | `done` | `exec 885` (9 leads) -> `exec 886` (6/6 cache hits, 0 LLM calls) |
| Migrate paid Haiku / Agent v3.1 to free `GeminiFreeTier` (`gemini-3.1-flash-lite-preview`) | `done` | Live-verified across `Research`, `Developer Leads`, `Enrich`, `Draft` |
| Fix `Crawl4AI Enrich` queue starvation + decision-maker extraction | `done` | `exec 889` (enriched) -> `exec 891` (7.8s, 0 re-crawls) |
| Plain-text 3-touch outreach drafts with GS23750 economics & Segment A/B/C | `done` | `exec 892` (8 clean 3-touch sequences, 0 em-dashes) |
| Idempotent Twenty CRM Find-or-Create + no `(auto)` placeholders | `done` | `exec 894` + `exec 895` (1 company, 0 duplicates, 0 placeholders) |
| Fix `Outreach Sender` `$json` spam-loop/crash bugs & QEV dead code | `done` | Unified named-node path, auto-suppression, `exec 878` (`skipped_disabled`) |
| Connect warmed secondary sending domain & enable live sending | `pending_user` | Reconnect expired Gmail/SMTP credential, then flip `sender_enabled=TRUE` |
| Publish `ecoWise Leads - Daily Orchestrator` | `pending_user` | Publish `hqvlwkPwoqrZ1msK` once Ayodele approves go-live |
