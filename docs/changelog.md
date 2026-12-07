# Changelog

## 2026-12-07 - v2 Full Production Overhaul & Live Proof Audit

### Security & Governance
- Archived all 3 unauthenticated Testing utilities (`ecoWise Test Runner`, `ecoWise Config Setter`, `ecoWise Lead Field Setter`), closing the unauthenticated Twenty CRM admin webhook vulnerability.
- Unpublished all 8 legacy independent cron workflows and consolidated scheduling into a single `ecoWise Leads - Daily Orchestrator` (`hqvlwkPwoqrZ1msK`, 06:00 WAT).
- Created and published `ecoWise Leads - Error Monitor` (`luflRG7nS0XawSOE`) and wired `settings.errorWorkflow` across all 9 pipeline workflows.
- Created 3 dedicated n8n Data Tables: `ecowise_leads_observability`, `ecowise_leads_source_hashes`, and `ecowise_leads_suppression`.

### Data Schema & Storage
- Wiped and rebuilt Google Sheets (`ecoWise Developer Leads`) to a clean 50-column `leads` schema (`A:AX`) with zero duplicate columns, zero leaked internal columns, frozen headers, 10 dropdown validations, and a new `suppression` tab.
- Cleaned legacy test records and deleted the duplicate custom `State` field in Twenty CRM.

### Cost Economics & Architecture (Rule 0)
- Migrated all 4 AI workflows (`Developer Leads`, `Lead Research`, `Crawl4AI Enrich`, `Draft Outreach`) from paid Anthropic Claude Haiku / bloated AI Agent v3.1 to free `GeminiFreeTier` (`models/gemini-3.1-flash-lite-preview`) using lean `chainLlm` + `outputParserStructured` (`autoFix: true`).
- Added native `Crypto` SHA-256 content-hash caching (`ecowise_leads_source_hashes`) to `ecoWise Developer Leads`, cutting unchanged-page LLM calls to 0 (live-proven: 6/6 cache hits in `exec 886`).
- Fixed `Crawl4AI Enrich` queue starvation via `enriched_at` + `enrich_recheck_days=30` (live-proven: `exec 889` enriched websites, `exec 891` skipped all enriched rows in 7.8s).
- Added Rule-0 fast-path Gemini decision-maker + `company_about` extraction in `Crawl4AI Enrich`, blocking WordPress/theme agency social links and normalizing Nigerian phones to strict E.164 (`'+234...`).

### Lead Quality, Copywriting & Deliverability
- Fixed `Outreach Sender` P0 bugs: eliminated `$json.lead_id` spam-loop and `$json.public_email` post-write crash by consolidating into a single safe path using named-node references, fixed QEV `disposable`/`accept_all` dead code, disabled `retryOnFail` on Gmail Send, added auto-suppression of invalid emails to Data Table, and enforced `allow_role_inbox_send=FALSE` and `send_daily_cap=15`.
- Overhauled `Draft Outreach` to generate plain-text 3-touch sequences (`draft_subject`, `draft_body_text`, `draft_followup_2`, `draft_followup_3`) with accurate Segment A/B/C routing (interconnected mini-grids -> Segment B), real ecoWise GS23750 / SustainCERT proof points (`$8,500/yr`, `IRR 2.1% -> 4.2%`, zero upfront fee, virtual API telemetry), and deterministic anti-dash / anti-cliche scrubbing.
- Rebuilt `CRM Sync Approved` with true idempotent Find-or-Create for Companies and named People (`crm_sync_create_placeholder_person=FALSE`), live-proven across back-to-back runs (`exec 894` + `exec 895`, 1 company, 0 duplicates, 0 placeholder people).
- Programmatic audit across all 10 live workflows: **0 MUST FIX, 0 SHOULD FIX**.

### 2026-12-07 - Branded sending
- Outreach Sender now uses the `vectarMail` Gmail credential, sends light HTML with an ecoWise logo signature, CCs every address in config `sender_cc_emails` (semicolon list), and sets reply-to and sender name from config.
