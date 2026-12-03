# Changelog

## 2026-12-03 — Hardening pass: config-driven engine, working enrichment, safe toggles

Everything below is live on Contabo and proven by manual executions. Nothing was
activated, scheduled, or published; all workflows remain inactive on manual triggers.

### Fixed
- **Crawl4AI Enrich selected nothing.** The n8n Code sandbox has no global `URL`,
  so `normalizeSite`/`hostOf` silently returned `''` and every row was skipped.
  Replaced with pure string parsing. Enrich now only targets rows that own a real
  website (press/government source pages were producing publisher emails) and
  generates stable `lead_id`s for legacy rows so upsert matches instead of appending.
- **Email picking.** Prefer an address on the lead's own domain, then role mailboxes
  (`info@`, `sales@`, `contact@`...), and drop social/hosting/publisher domains.
- **Drafts skipped approved rows.** `approved_to_send=TRUE` no longer blocks drafting;
  approval gates sending, not drafting. Drafts also regenerate automatically when the
  body still carries retired template language.
- **O&M leak.** The `epc` role paragraph no longer implies O&M subcontracting; it is a
  carbon-rights assignment line only.
- **CRM approval gate.** Sync now accepts `review_status=Approved` **or**
  `approved_to_send=TRUE`. Company mapping verified against Twenty: `leadSegment`,
  `state`, `address.*`, `estimatedCapacityKwp`, `domainName`, `linkedinLink`,
  `sourceUrl` all land correctly. Repaired the malformed Sun King Nigeria company
  (JSON stuffed into `addressStreet1`, null segment/state/source).
- **Draft workflow had no `Read Config` node**, so the new selector failed. Added it.
- **Research classifier returned empty text.** The model gateway spends the whole
  output budget on reasoning for this prompt (4k/8k/16k all consumed, `text: ""`).
  Replaced LLM classification with a deterministic extractor (rules for org name,
  signal, capacity, lane, website, public email). LLM nodes remain on the canvas,
  disabled, for a future gateway fix.

### Added
- Config-driven audience/region: `audience_description`, `client_positioning`,
  `research_topic`, `min_quality_score` feed the research engine; query templates,
  brand seeds, lanes, capacity bounds and geo filters were already sheet-driven.
- Channel switches (dropdowns): `enrich_enabled`, `draft_enabled`, `sender_enabled`
  (default **FALSE**), `crm_sync_enabled`; plus `draft_max_rows`.
- Sheet UX: dropdowns on `leads.lane`, `outreach_status`, `source_channel`,
  `email_status`; TRUE/FALSE dropdowns on every boolean config key; colour rules for
  email status, outreach status, source channel and config switches.
- Repo mirrors: `workflows/live/*.json` (live canvas snapshots) and
  `workflows/code/*.js` (node source), plus the two utility workflows used for
  sheet setup.

### Proof runs
| Exec | Workflow | Result |
|---|---|---|
| 353/354 | Enrich | 5 rows crawled; Starsight, Pawa, CrossBoundary, Paras, Lekki gained real company-domain emails/phones/links |
| 358/359 | Draft | Sun King (approved) now drafts; all legacy O&M paragraphs regenerated |
| 360 | CRM Sync | clean no-op (Sun King already has `twenty_company_id`) |
| 386 | Research | deterministic extractor appended Empower, Justrite, Paras, Sunland |
| 388 | Maps | success, dedupe + append |
| 389 | Sender | `sender_enabled=FALSE` — no send node executed |
| 382-386 | Twenty | mapping proof company created and deleted; Sun King repaired |

### Known limitations
- Research extraction is rule-based, so company names from headline-only articles can
  still be imperfect; website/email quality depends on the source text.
- The Anthropic gateway currently returns thinking-only output for long JSON prompts;
  the LLM classifier is bypassed until that is resolved.

## 2026-12-03 — Email pursuit, Draft templates, CRM-on-approve, Maps cleanup

- Research: brand-seed Exa banks (Felicity, SunKing, Arnergy, Daystar, Lumos);
  classifier prioritizes public emails; Validate dedupes vs sheet + weights email.
- Maps: SEO displayName cleaner; brand query rotation; dedupe by org/domain/place_id;
  fixed live Arnergy row name.
- Draft Outreach wired to Claude segment shells + role_paragraph lookup; Anthropic Haiku.
- New inactive `ecoWise CRM Sync Approved` `nEfvYI9tLpAj1cfZ`: writes Twenty only when
  `review_status=Approved` and `twenty_company_id` blank. Needs `config.twenty_base_url`.
- Stopped mapping `AUTOMATION_PROSPECT` for ecoWise; document delete in Twenty UI.
- Research proof exec `345`: Sun King (with email), Felicity Solar, ACO, Kommercial,
  ePhaim appended; Daystar dup removed; phones forced as text; dedupe node serialized.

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
