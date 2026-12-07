# ecoWise Developer Leads: Live State (v2 Production Overhaul)

Last verified: 2026-12-07 (Contabo n8n, Google Sheets, Twenty CRM)

## Infrastructure IDs

- **n8n Project:** `6axhe6NiXWWhDlxD`
- **Production Folder (`Leads`):** `BC3nXkEZIRMIxzcx`
- **Google Sheets Workbook (`ecoWise Developer Leads`):** `1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4`
  - Tabs: `leads` (`637505617`), `sources` (`561940245`), `sources_log` (`54441019`), `config` (`930692917`), `suppression` (`865586311`)
- **Twenty CRM:** `https://crm.62.171.144.94.sslip.io` (Company object `35a7ce62-8a68-496d-b8c6-3db12aca156d`)
- **Self-hosted Crawl4AI:** `http://crawl4ai:11235/crawl`

## Dedicated n8n Data Tables

| Table | ID | Purpose |
|---|---|---|
| `ecowise_leads_observability` | `AdMeiCF8YXNtKxeP` | Structured failure alerts from Error Monitor + orchestrator run records |
| `ecowise_leads_source_hashes` | `r6rvjWGR3EpuNsdB` | SHA-256 content hashes per crawled `sourceUrl` to skip unchanged pages (0 LLM calls) |
| `ecowise_leads_suppression` | `ILqilSB8EKfA8UU7` | Auto-suppressed invalid/disposable emails + baseline blocked domains |

## Live Workflows (10 Total in `Leads` Folder)

| Workflow | ID | Status | Role | Verified Exec |
|---|---|---|---|---|
| `ecoWise Leads - Error Monitor` | `luflRG7nS0XawSOE` | **Published** | Catches unhandled failures across all 9 workflows -> Data Table + `sources_log` | Active |
| `ecoWise Leads - Daily Orchestrator` | `hqvlwkPwoqrZ1msK` | **Published** (06:00 WAT) | Single 06:00 WAT daily trigger running stages 1-8 sequentially with fault isolation | `exec 896` |
| `ecoWise Developer Leads` | `xc2ywAuGsGgiPy0n` | Published (sub-workflow, no schedule) | Curated Crawl4AI + SHA-256 Data Table cache + Gemini 3.1 Flash-Lite extraction | `exec 885` (9 leads), `exec 886` (6/6 cache hits) |
| `ecoWise Lead Research` | `zmb74Y2JZ0hVQwMI` | Published (sub-workflow, no schedule) | Rotating Exa semantic search + Gemini 3.1 Flash-Lite structured ICP classification | `exec 863` (3 clean leads) |
| `ecoWise Maps Leads` | `AINonShEKSPMZHJl` | Published (sub-workflow, no schedule) | Google Places (state-rotated, commercial EPC filter, `maps_enabled=FALSE` default) | `exec 857` (`skipped_disabled`) |
| `ecoWise Website Finder` | `5H7pHyoUJr3mjVc1` | Published (sub-workflow, no schedule) | Official domain resolver with anti-hijack / anti-edu / anti-gov guardrails + social rescue | `exec 887` (5 clean domains) |
| `ecoWise Crawl4AI Enrich` | `3KYjBPAVPY5pvQ3f` | Published (sub-workflow, no schedule) | Multi-page crawl (`/`, `/contact`, `/about`, `/team`), regex contacts, Gemini decision-maker extraction, `enriched_at` anti-starvation | `exec 889` (enriched), `exec 891` (0 re-crawls) |
| `ecoWise Draft Outreach` | `lZO2wvNWYDfYmglg` | Published (sub-workflow, no schedule) | Plain-text 3-touch ecoWise sequence (GS23750 / SustainCERT economics, Segment A/B/C) | `exec 892` (8 clean 3-touch drafts) |
| `ecoWise CRM Sync Approved` | `nEfvYI9tLpAj1cfZ` | Published (sub-workflow, no schedule) | Idempotent Find-or-Create Companies & named People in Twenty CRM (`defineBelow` write-back) | `exec 894` (created), `exec 895` (0 duplicates) |
| `ecoWise Outreach Sender` | `QYQXdFKp4X1vGOyL` | Published (sub-workflow, no schedule) | Unified safe plain-text 3-touch sender with QEV, auto-suppression, role-inbox & daily cap gates | `exec 878` (`skipped_disabled`) |

## Archived Unsafe Utilities (Testing Folder)

- `ecoWise Test Runner` (`LAl1RQzlRBTaVRwr`) - Archived
- `ecoWise Config Setter` (`zsdBLuE2V87p8q85`) - Archived
- `ecoWise Lead Field Setter` (`1qPc56VXH0Cviy5V`) - Archived (contained unauthenticated Twenty Admin webhook)

## Pre-Go-Live Checklist for Ayodele

1. **Reconnect / swap sending mailbox:** The existing `Gmail account` OAuth token (`U5DD9YbGCER7pVwP`) is expired. Connect a warmed secondary sending domain (e.g. `ayodele@getecowise.io` via Gmail/SMTP with SPF, DKIM, DMARC) before setting `config.sender_enabled = TRUE`.
2. **Review leads in Google Sheets:** Check `review_status` (`Approved`) and `approved_to_send` (`TRUE`) on qualified rows.
3. **Done 2026-12-07:** Orchestrator and all 8 workers are published (n8n requires called sub-workflows to be published; workers have no schedule trigger so only the Orchestrator fires, daily 06:00 WAT). Mailbox is now `vectarMail` (Gmail OAuth). `sender_enabled` is still FALSE: flip it in the `config` tab to start sending. Every email is CC'd to `config.sender_cc_emails`.

