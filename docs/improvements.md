# ecoWise Developer Leads — Roadmap & Improvements

Status tags: `done` | `building` | `next` | `blocked` | `later` | `wont_now`

Rules locked by Ayodele (2026-12-02):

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

---

## Phase 0 — Operating rules & docs

| ID | Item | Status |
|---|---|---|
| P0.1 | Contabo stack facts in AGENTS + project skill | `done` |
| P0.2 | Remove architect-only default | `done` |
| P0.3 | Onboarding hard lock until go-ahead | `done` |
| P0.4 | Sheets-first → Twenty-later migration contract | `done` |
| P0.5 | Credential rule: build without test when key missing | `done` |

## Phase 1 — Data contract (Sheets → Twenty-ready)

| ID | Item | Status |
|---|---|---|
| P1.1 | Add `config` tab (country, region, city, min/max kWp, lanes, research limits) | `done` |
| P1.2 | Expand `leads` columns for stable `lead_id`, geo, capacity_kwp, quality, drafts, approval, twenty_id | `done` |
| P1.3 | Document column → Twenty Company field map | `done` (`docs/data_contract.md`) |
| P1.4 | Eligibility gates from knowledge base (NG, 10 kWp–15 MWp default) | `done` (defaults in config) |

## Phase 2 — Research agent (Perplexity)

| ID | Item | Status |
|---|---|---|
| P2.1 | Build `ecoWise Lead Research` workflow in Leads folder | `done` (`1YyoJS2FAwcjM8wT`) |
| P2.2 | System prompt from knowledge base + compliant research rules | `done` (`prompts/lead_research_system.md`) |
| P2.3 | Read `config` filters into the research brief | `done` |
| P2.4 | Parse candidates → validate → append `leads` + `sources_log` | `done` (built, untested) |
| P2.5 | Bind Perplexity credential and prove one run | `blocked` |

Credential needed: create n8n credential type **`perplexityApi`**, name it **`Perplexity account`**, bind it on node `Perplexity Lead Research`, then say continue.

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
| P4.4 | Separate `ecoWise Outreach Sender` for `approved_to_send=TRUE` | `done` (`GEYU2oVoV0yIO3fZ`, untested) |
| P4.5 | Live send test after Ayodele approves a row | `later` |

## Phase 5 — Email verification

| ID | Item | Status |
|---|---|---|
| P5.1 | Add `email_status` / `email_checked_at` columns | `done` |
| P5.2 | Wire a free/cheap verifier | `later` / `blocked` until Ayodele names the verifier |
| P5.3 | Sender blocks when verification enabled and status not valid | `done` (gate built; verifier not wired) |

## Phase 6 — Google Maps lead generation

| ID | Item | Status |
|---|---|---|
| P6.1 | Feasibility note | `done` (yes, separate channel) |
| P6.2 | Separate Maps harvest workflow → same `leads` schema | `later` |
| P6.3 | Google Places / Maps credential | `blocked` |

**Decision:** Yes. Multiple discovery channels are better when they share one Twenty-ready schema and the same `config` filters. Maps helps installers and C&I EPCs with public listings. It is weak for REA award-only developers. Keep Maps as its own workflow (`source_channel=maps`), not mixed into Perplexity.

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
| ecoWise Lead Research | `1YyoJS2FAwcjM8wT` | Perplexity research | false |
| ecoWise Draft Outreach | `lZO2wvNWYDfYmglg` | Draft only | false |
| ecoWise Outreach Sender | `GEYU2oVoV0yIO3fZ` | Approved send only | false |

## Credential checklist

| Need | Present? | Action |
|---|---|---|
| Google Sheets | yes | reuse |
| Crawl4AI Local | yes | reuse |
| OpenAI | yes | draft workflow |
| Gmail account | yes | sender workflow |
| Twenty CRM API | yes | hold until migration |
| Perplexity API | **no** | create `perplexityApi` as **Perplexity account** |
| Email verifier | unknown | name a free verifier when ready |
| Google Places / Maps | unknown | only for Phase 6 |

## Next after you add Perplexity

1. Bind credential on `ecoWise Lead Research`
2. Run once with `config.country=Nigeria`
3. Review `leads` quality
4. Mark P2.5 `done`, commit, then Phase 3 or draft proof
