# Working log

Durable record of what was checked and what was left alone. Architecture
lives in `docs/workflow_architecture.md`. The change narrative lives in
`docs/changelog.md`.

## Rules in force

- Live canvas is the runtime source of truth. Snapshot live into the repo.
  Never re-import repo JSON over live unless Ayodele explicitly asks.
- Do not touch the ecoWise Developer Onboarding Drive folder.
- Public sources only. Contact fields must appear in the page text.
- No activation, no schedule, no publish without explicit approval.
- No four-agent pipeline in this repo.

## 2026-12-02 — From: Grok

Access checked before the scaffold:

- GitHub CLI is logged in as BigSmartt01 with repo, workflow, gist, and
  read:org. The GitHub connector returns the same user.
- n8n Contabo answered `get_user_preferences` (no saved preferences) and
  returned workflow `xc2ywAuGsGgiPy0n`.
- Drive listed the parent folder and both children. Onboarding was not
  opened beyond file names.

Live pull only. No execution. Canvas unchanged. Version
`f8eb037b-5af0-4e5d-aa6b-ff83e2e09f8d`, inactive, 18 nodes.

`sources` rows 2 through 9 are active. `leads` and `sources_log` were
header-only at the header read. Twenty base URL is empty and the Twenty
HTTP node has no credential.

Public repo: https://github.com/BigSmartt01/ecoWise-Developer-Leads

Marketing skills installed globally under `~/.agents/skills`:
cold-email, copywriting, emails, product-marketing, prospecting, social.
See `docs/skills_setup.md`. Onboarding Drive folder left untouched.

### Later same day — roadmap + scaffolds

Built Contabo workflows (inactive, not executed): Lead Research
`1YyoJS2FAwcjM8wT`, Draft Outreach `lZO2wvNWYDfYmglg`, Outreach Sender
`GEYU2oVoV0yIO3fZ`. Added `config` tab and Twenty-ready lead columns.
Perplexity credential missing on instance; research path not tested.

## 2026-12-03 — From: Grok (prompt.txt Exa / QEV / Maps)

Ran standing inbox updates: Exa replaces Perplexity, QuickEmailVerification
is the verifier, strong ICP gov rejects, Contabo secrets doc, Maps scaffold.

- Scrubbed Exa key from `prompt.txt`. Rotate that key.
- Contabo credential list (15): Sheets, OpenAI, Gmail, Crawl4AI, Twenty, etc.
  No Exa, no QuickEmailVerification, no Google Places/Maps API credential.
- Archived Perplexity research `1YyoJS2FAwcjM8wT` and prior sender
  `GEYU2oVoV0yIO3fZ` (credential deps only; safe).
- Created inactive workflows in Leads folder `BC3nXkEZIRMIxzcx`:
  - Lead Research Exa `zmb74Y2JZ0hVQwMI`
  - Outreach Sender + QEV `QYQXdFKp4X1vGOyL`
  - Maps Leads `AINonShEKSPMZHJl`
- Draft Outreach `lZO2wvNWYDfYmglg` left as-is.
- No activation, no test runs (keys missing).
- SDK mirrors in `workflows/ecowise_*.js`.

### Later — credentials bound

Ayodele added Header/Query Auth credentials (no n8n restart). Bound:

- `Exa AI APIKey` `j0BIxHVuttck7LAh` on Lead Research
- `QuickEmailVerification API Key` `2FY02tyvOvdjXZxk` on Outreach Sender
- `GooglePlaces` `pXD8JTDpxSZXqfft` on Maps; switched node to Places API (New)

Workflows still inactive. Proof runs not executed yet.

### Later — Exa proof + IF fix

- Exec 337 classified 6 good candidates but `Has Candidates?` (`_empty notTrue`)
  routed them to `Log Research Empty` (blank `date_run` rows on `sources_log`).
- Fixed IF to `organization_name` notEmpty; empty-log fallbacks. Version
  `7095e78e-ff60-4160-b6d5-1b53371ef804`.
- Classifier: `lmChatAnthropic` + `chainLlm` + Haiku (brewkeg OpenAI 404).
- Exec 338 success. `leads` grew 6 → 12 data rows. Orgs: Starsight, Lekki Solar,
  Pawa, Daystar, CrossBoundary, Paras. No ministries. Still inactive / no send.
- Snapshot: `workflows/ecoWise Lead Research.json`. P2.6 marked done.

### Later — carbon-credit notes + email mockup

- Ayodele flagged research `notes` pitching supply/O&M. ecoWise is carbon
  credits only (knowledge base). Live Research prompts + Validate sanitizer
  updated; sheet AH8:AH13 rewritten to carbon openers.
- Exa queries rotate daily; LinkedIn win keywords; classifier asks for social
  handles when public.
- Email mockup: `templates/outreach_email_mockup.html` verified in Playwright
  with logo (`docs/assets/ecoWise_by_Vectar.png` 200 OK).

### Later — Twenty MCP + social columns + Maps inspect

- Twenty CRM MCP connected (Claude CLI + Grok): full R/W proven
  (`list_companies`, create `ecoWise TEST DELETE ME`, delete).
- Company customs live: `leadSegment` SELECT enums, `estimatedCapacityKwp`,
  `state`, `sourceUrl`. Map written into `docs/data_contract.md`.
- `leads` grid expanded; headers AI–AK =
  `linkedin_url`, `instagram_username`, `x_username`.
- Segment templates dash-clean; `templates/role_paragraphs.md` documents
  shared shell + A4 role lookup for Draft Outreach.
- Maps `AINonShEKSPMZHJl` inactive, Places + GooglePlaces bound, IF fixed
  to `organization_name` notEmpty.
- Manual Maps proof exec `342` success: 8 installer leads appended
  (rows 14–21). Still inactive / no send.

### Later — emails, Draft templates, CRM-on-approve, Maps cleanup

- Ayodele: research OK but emails critical; Felicity/SunKing missing; CRM
  expected sooner; remove AUTOMATION_PROSPECT; clean Maps names; dedupe.
- CRM policy: write on Sheets `review_status=Approved` (not on append, not on send).
- Built inactive `ecoWise CRM Sync Approved` `nEfvYI9tLpAj1cfZ`; needs
  `config.twenty_base_url`. Twenty MCP R/W already proven.
- Research + Maps: brand seeds, email-weighted classify/validate, sheet dedupe,
  Maps SEO name cleaner. Draft Outreach uses Claude segment shells + Haiku.
- Stopped ecoWise mapping to AUTOMATION_PROSPECT (delete option in Twenty UI).

## 2026-12-03 — Fix 7c, 427 verification, snapshot refresh

- **Fix 7c applied live.** `Create Company Twenty` in `nEfvYI9tLpAj1cfZ` no
  longer sends a standalone top-level `state`. The Address composite is the
  single source of truth: `address.addressCity`, `address.addressState`,
  `address.addressCountry`. Nothing was deleted in the Twenty UI; deleting the
  custom `State` field needs Ayodele's explicit go-ahead.
- **CRM approval gate widened** to `review_status=Approved` **or**
  `approved_to_send=TRUE` (`a8e5988d-41cb-4247-a95a-122cf2ad77e5`), matching the
  Fix 7 acceptance test. `crm_sync_enabled=FALSE` still short-circuits.
- `draft_max_rows` restored to 5 through the Config Setter (exec 434).
- **Execution 427 verified.** Appended exactly 2 rows from 8 sources, 38 keys
  each, `source_channel=press`, `outreach_status=Not contacted`, blank
  `x_username`, `country=Nigeria`, `quality_score=60`, `filter_pass=TRUE`,
  unique `lead_id`s (`cr_mx7hllin_06xcfw`, `cr_mx7hllip_uchy0n`). Zero
  duplicates against rows 2-30. `Append Leads Row` adds a `_no_candidates` key
  that is not a sheet column; `handlingExtraData: ignoreIt` absorbs it.
- **Snapshot refreshed** for all 11 workflows, including the three utilities.
  `docs/live_state.md` rewritten to current reality.
- Fix 8 (Twenty Person sync) remains suspended on Ayodele's instruction.
