# ecoWise Developer Leads — Roadmap & Improvements

Status tags: `done` | `building` | `next` | `blocked` | `later` | `wont_now`

Rules locked by Ayodele (2026-12-02 / 2026-12-03):

- Stack is Contabo for n8n, Crawl4AI, and Twenty CRM.
- Sheets is the working lead store until leads are accurate enough; then migrate to Twenty.
- Structure Sheets so Twenty migration is a clean map, not a rewrite.
- Onboarding Drive/workflows stay untouched until leads are proven and Ayodele says go.
- Execution mode is whatever Ayodele asks that session (architect or implement).
- Missing free credential: keep building, do not test that path; list the credential at the end.
- Confirm a feature with a real run when credentials exist, tag it `done`, commit, then move on.
- Schedule, broad open-web hunting, and auto cold email send arrive step by step after research quality is solid.
- Research agent is required. Approved-only sender is a separate workflow.
- Filters: country first, then optional region/city; optional min/max kWp. City cannot activate without country.
- Research search provider: **Exa** (not Perplexity).
- Email verifier: **QuickEmailVerification**.
- API keys: Contabo n8n credentials or `.env` (see `docs/n8n_secrets_on_contabo.md`).

---

## Phase 0 — Operating rules & docs

| ID | Item | Status |
|---|---|---|
| P0.1 | Contabo stack facts in AGENTS + project skill | `done` |
| P0.2 | Remove architect-only default | `done` |
| P0.3 | Onboarding hard lock until go-ahead | `done` |
| P0.4 | Sheets-first → Twenty-later migration contract | `done` |
| P0.5 | Credential rule: build without test when key missing | `done` |
| P0.6 | Contabo secrets / `.env` pattern doc | `done` (`docs/n8n_secrets_on_contabo.md`) |

## Phase 1 — Data contract (Sheets → Twenty-ready)

| ID | Item | Status |
|---|---|---|
| P1.1 | Add `config` tab (country, region, city, min/max kWp, lanes, research limits) | `done` |
| P1.2 | Expand `leads` columns for stable `lead_id`, geo, capacity_kwp, quality, drafts, approval, twenty_id | `done` |
| P1.3 | Document column → Twenty Company field map | `done` (`docs/data_contract.md`) |
| P1.4 | Eligibility gates from knowledge base (NG, 10 kWp–15 MWp default) | `done` (defaults in config) |

## Phase 2 — Research agent (Exa)

| ID | Item | Status |
|---|---|---|
| P2.1 | Build `ecoWise Lead Research` workflow in Leads folder | `done` (`zmb74Y2JZ0hVQwMI`, Exa rewrite; old Perplexity `1YyoJS2FAwcjM8wT` archived) |
| P2.2 | System prompt from knowledge base + compliant research rules | `done` (`prompts/lead_research_system.md`) |
| P2.3 | Read `config` filters into the research brief | `done` |
| P2.4 | Parse candidates → validate → append `leads` + `sources_log` | `done` (built, untested) |
| P2.5 | Hard ICP reject: ministries, MDAs, NERC, REA-as-agency, associations-without-assets | `done` (classifier + Code blocklist) |
| P2.6 | Bind Exa credential and prove one run | `blocked` |

Credential needed: create Contabo credential **httpTemplatedCustomAuth** named **Exa API** with header template `{"headers":{"x-api-key":"{{api_key}}"}}`, bind on node `Exa Search`, then say continue. Rotate any Exa key that was pasted into chat/`prompt.txt`.

## Phase 3 — Crawl path hardening (existing workflow)

| ID | Item | Status |
|---|---|---|
| P3.1 | Fix extractor model mismatch | `later` |
| P3.2 | Fix `sources_log.items_found` | `later` |
| P3.3 | Apply `config` filters after extract | `later` |
| P3.4 | Sheet-side dedupe by org + source domain | `later` |
| P3.5 | One-source live proof run | `later` |

## Phase 4 — Personalized draft + approved sender

| ID | Item | Status |
|---|---|---|
| P4.1 | Draft generator: Hook → Challenge → Takeaway → Invitation | `done` (`lZO2wvNWYDfYmglg`, untested) |
| P4.2 | ecoWise HTML template with logo | `done` (`templates/outreach_email.html` + inline wrap) |
| P4.3 | Write drafts into lead row; never send from draft workflow | `done` |
| P4.4 | Separate `ecoWise Outreach Sender` for `approved_to_send=TRUE` | `done` (`QYQXdFKp4X1vGOyL`; old `GEYU2oVoV0yIO3fZ` archived) |
| P4.5 | Live send test after Ayodele approves a row | `later` |

## Phase 5 — Email verification (QuickEmailVerification)

| ID | Item | Status |
|---|---|---|
| P5.1 | Add `email_status` / `email_checked_at` columns | `done` |
| P5.2 | Wire QuickEmailVerification into sender | `done` (built; credential placeholder) |
| P5.3 | Sender blocks when verification enabled and status not valid | `done` |

Credential needed: create **httpTemplatedCustomAuth** named **QuickEmailVerification API** with query template `{"qs":{"apikey":"{{api_key}}"}}`, bind on node `QuickEmailVerification`. Set `config.email_verification_enabled=TRUE` when ready to enforce.

## Phase 6 — Google Maps lead generation

| ID | Item | Status |
|---|---|---|
| P6.1 | Feasibility note | `done` (yes, separate channel) |
| P6.2 | Separate Maps harvest workflow → same `leads` schema | `done` (`AINonShEKSPMZHJl`, untested) |
| P6.3 | Bind Google Places credential and prove one run | `blocked` |

**Decision:** Multiple discovery channels share one Twenty-ready schema and the same `config` filters. Maps helps installers and C&I EPCs with public listings. Keep Maps as its own workflow (`source_channel=maps`).

Credential note: no Places/Maps API credential appeared in Contabo credential list (2026-12-03). Create **httpTemplatedCustomAuth** named **Google Places API** with `{"qs":{"key":"{{api_key}}"}}`, or rebind if the key lives under another name / Contabo env `GOOGLE_MAPS_API_KEY`.

## Phase 7 — Later product features

| ID | Item | Status |
|---|---|---|
| P7.1 | Schedule trigger after research + crawl quality is proven | `later` |
| P7.2 | Broader open-web hunting beyond curated sources + research briefs | `later` |
| P7.3 | Auto cold email send (still from approved queue only) | `later` |
| P7.4 | Twenty CRM migration once lead accuracy is accepted | `later` |
| P7.5 | WhatsApp or Telegram chatbot after leads + onboarding go-ahead | `later` |
| P7.6 | Onboarding automation touch | `wont_now` |

## Live Contabo workflows (Leads folder)

| Name | ID | Role | Active |
|---|---|---|---|
| ecoWise Developer Leads | `xc2ywAuGsGgiPy0n` | Crawl curated sources | false |
| ecoWise Lead Research | `zmb74Y2JZ0hVQwMI` | Exa + OpenAI ICP → Sheets | false |
| ecoWise Draft Outreach | `lZO2wvNWYDfYmglg` | Draft only | false |
| ecoWise Outreach Sender | `QYQXdFKp4X1vGOyL` | QEV gate + approved Gmail send | false |
| ecoWise Maps Leads | `AINonShEKSPMZHJl` | Places → Sheets | false |

Archived: Perplexity research `1YyoJS2FAwcjM8wT`, prior sender `GEYU2oVoV0yIO3fZ`.

## Credential checklist

| Need | Present? | Action |
|---|---|---|
| Google Sheets | yes | reuse |
| Crawl4AI Local | yes | reuse |
| OpenAI | yes | research classify + draft |
| Gmail account | yes | sender |
| Twenty CRM API | yes | hold until migration |
| Exa API | **no** | create `httpTemplatedCustomAuth` **Exa API** |
| QuickEmailVerification API | **no** | create `httpTemplatedCustomAuth` **QuickEmailVerification API** |
| Google Places / Maps | **no** in list | create or rebind Places key |
| Perplexity API | n/a | retired for this project |

## Next after you add Exa

1. Bind **Exa API** on `ecoWise Lead Research` → node `Exa Search`
2. Run once with `config.country=Nigeria`
3. Review `leads` quality (no ministries)
4. Mark P2.6 `done`, then draft proof or Maps bind
