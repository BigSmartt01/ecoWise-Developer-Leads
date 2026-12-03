# Changelog

## 2026-12-03 — Twenty CRM map + social columns + templates

- Confirmed Twenty MCP full R/W: `list_companies`, `create_company`,
  `delete_company` (test company created and deleted).
- Mapped live Company fields into `docs/data_contract.md`: `name`,
  `domainName`, `linkedinLink`, `address.*`, customs `leadSegment`
  (SOLAR_DEVELOPERS / C_I_OWNERS / ASSET_OWNERS / INSTALLER /
  AUTOMATION_PROSPECT), `estimatedCapacityKwp`, `state`, `sourceUrl`.
- Expanded `leads` grid (+3 cols) and wrote headers AI–AK:
  `linkedin_url`, `instagram_username`, `x_username`.
- Claude segment templates already dash-clean; documented shared shell +
  `{{role_paragraph}}` lookup in `templates/role_paragraphs.md`.
- Maps workflow `AINonShEKSPMZHJl` inspected: Places (New) + GooglePlaces
  cred bound; `Has Maps Candidates?` uses `organization_name` notEmpty.
- Manual Maps proof exec `342` success. Appended 8 installer rows
  (`source_channel=maps`): OKEH Power Tech, Solar-Empire, JRB Solar,
  Solarcity Nigeria, Arnergy, Ecozar, Gennex, Solar World Electric.
  Workflow still inactive. No send.

## 2026-12-03 — Carbon-credit positioning + email mockup

- Research classifier / Validate now force carbon-credit angles only (ecoWise
  digital MRV / climate finance). Blocks supply, O&M, manufacturing pitches.
- Exa query banks rotate daily; prefer LinkedIn win/commission signals; 15 hits.
- Soft-capture linkedin / Instagram / X when public (on notes until columns land).
- Rewrote `notes` on the 6 Exa lead rows to carbon-credit openers.
- Added `templates/outreach_email_mockup.html` (+ PNG) with ecoWise logo brand.
- Documented planned social columns in `docs/data_contract.md`.

## 2026-12-03 — Exa research proof (exec 338)

- Root cause of exec 337: `Has Candidates?` used `_empty notTrue`, which sent
  validated leads down the empty branch into `Log Research Empty` (polluted
  `sources_log` rows 20-25; `leads` unchanged).
- Fixed IF to `organization_name` string `notEmpty`. Hardened empty-log column
  fallbacks.
- Classifier: Anthropic Haiku via `chainLlm` (OpenAI/brewkeg path was broken).
- Manual proof exec `338` success. Appended 6 research leads to `leads`:
  Starsight Energy, Lekki Solar, Pawa, Daystar Power Group, CrossBoundary
  Energy, Paras Energy. `review_status=New`. No ministries.
- Snapshotted live `zmb74Y2JZ0hVQwMI` version `7095e78e-…` into
  `workflows/ecoWise Lead Research.json`. Still inactive. No send.

## 2026-12-03 — Bind Exa / QEV / Places credentials

- Ayodele created Contabo credentials without restarting n8n:
  `Exa AI APIKey` (Header Auth), `QuickEmailVerification API Key` (Query Auth),
  `GooglePlaces` (Header Auth `X-Goog-Api-Key`).
- Bound those credentials on the three Leads workflows.
- Switched Maps to Places API (New) `places:searchText` so `X-Goog-Api-Key` works.
- Still inactive; proof runs pending.

## 2026-12-03 — Exa research, QEV sender, Maps channel

- Scrubbed an exposed Exa key from `prompt.txt`; rotate that key in the Exa dashboard.
- Documented Contabo credential / `.env` pattern in `docs/n8n_secrets_on_contabo.md`.
- Archived Perplexity `ecoWise Lead Research` `1YyoJS2FAwcjM8wT`.
- Created Exa + OpenAI ICP research workflow `zmb74Y2JZ0hVQwMI` (inactive) with hard gov/MDA rejects.
- Archived prior sender `GEYU2oVoV0yIO3fZ`.
- Created QEV-gated sender `QYQXdFKp4X1vGOyL` (inactive); needs QuickEmailVerification credential.
- Created Maps channel `AINonShEKSPMZHJl` (inactive); Places credential not found on Contabo list.
- SDK sources under `workflows/ecowise_lead_research_exa.js`, `ecowise_outreach_sender.js`, `ecowise_maps_leads.js`.
- No activation, no proof runs (missing Exa / QEV / Places keys).

## 2026-12-02 — Roadmap lock, Sheets contract, research + draft + sender scaffolds

- Locked Contabo stack, Sheets-first, onboarding untouched, no architect-only
  default, build-without-test when free credentials are missing.
- Added workbook `config` tab and Twenty-ready `leads` columns Q–AJ.
- Wrote `docs/data_contract.md`, `prompts/lead_research_system.md`,
  `templates/outreach_email.html`.
- Created Contabo workflows in Leads folder (all inactive, untested):
  - `ecoWise Lead Research` `1YyoJS2FAwcjM8wT` (needs Perplexity credential)
  - `ecoWise Draft Outreach` `lZO2wvNWYDfYmglg`
  - `ecoWise Outreach Sender` `GEYU2oVoV0yIO3fZ`
- Documented Maps as a later separate channel and email-verification gate.

## 2026-12-02 — Repository scaffold from the live canvas

- Built this folder on the Business Leads Scraper pattern: AGENTS, README,
  claude and grok notes, prompt inbox, docs, scripts, workflows.
- Skipped the four-agent `.claude/` pipeline on purpose.
- Pulled live workflow `xc2ywAuGsGgiPy0n`, version
  `f8eb037b-5af0-4e5d-aa6b-ff83e2e09f8d` (18 nodes, 2 groups, inactive,
  `executionOrder: v1`) into `workflows/ecoWise Developer Leads.json`.
  Credential IDs stripped. Canvas not modified, not activated, not executed.
- Confirmed Drive parent `ecoWise Developers Automation` contains
  `ecoWise Developer Leads` and `ecoWise Developer Onboarding`. Onboarding
  was listed and left untouched.
- Confirmed the live workbook tabs `sources` (8 active rows), `leads`
  (header only), and `sources_log` (header only).
