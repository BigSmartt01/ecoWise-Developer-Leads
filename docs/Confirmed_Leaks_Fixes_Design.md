# ecoWise Developer Leads — Confirmed Leaks: Fix Design & CLI Prompt

Audience: a coding CLI agent (e.g. Claude Code) with n8n MCP tool access and Google Sheets
API access. No prior ecoWise context is assumed — everything needed is below. Work through
fixes **in the numbered order given** (later fixes depend on earlier ones). After each fix,
run its Acceptance Test before moving to the next.

---

## 0. Reference — read this before touching anything

**Google Sheet** (single source of truth for leads): `1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4`
Tabs: `sources`, `leads`, `sources_log`, `config`.

**n8n folder:** "ecoWise Developer Automation" (`rEnaBrbnVg0PLna1`) → "Leads" (`BC3nXkEZIRMIxzcx`)

**Workflows (all currently inactive, manual-trigger only — keep them that way unless a fix says otherwise):**
| Workflow | ID | Role |
| --- | --- | --- |
| ecoWise Developer Leads | `xc2ywAuGsGgiPy0n` | Crawl4AI + LLM extraction from REAN/REA/press sources |
| ecoWise Lead Research | `zmb74Y2JZ0hVQwMI` | Exa search + heuristic ICP extraction |
| ecoWise Maps Leads | `AINonShEKSPMZHJl` | Google Places Text Search channel |
| ecoWise Crawl4AI Enrich | `3KYjBPAVPY5pvQ3f` | Deep-crawl a lead's own website for missing contact fields |
| ecoWise Draft Outreach | `lZO2wvNWYDfYmglg` | Generates personalized HTML/text drafts, never sends |
| ecoWise Outreach Sender | `QYQXdFKp4X1vGOyL` | Sends approved rows via Gmail, QuickEmailVerification gate |
| ecoWise CRM Sync Approved | `nEfvYI9tLpAj1cfZ` | Pushes approved leads to Twenty CRM |

**Credentials already bound (reuse by these exact names/ids — do not create duplicates):**
| Name | id | Type | Used for |
| --- | --- | --- | --- |
| Google Sheets account | `vBYGqwZZrVR1UbAV` | googleSheetsOAuth2Api | all Sheets nodes |
| Crawl4AI Local | `bkSBEM4xFQf24Qec` | httpHeaderAuth | self-hosted Crawl4AI |
| Exa AI APIKey | `j0BIxHVuttck7LAh` | httpHeaderAuth | Exa Search only |
| Twenty CRM API | `zMCNlLildQRM8QYc` | httpHeaderAuth | Twenty REST, `/rest/companies` etc. |
| QuickEmailVerification API Key | `2FY02tyvOvdjXZxk` | httpQueryAuth | email verification |
| Gmail account | `U5DD9YbGCER7pVwP` | gmailOAuth2 | sending |
| Anthropic account | `1WBOjMOSl8hMQ6Zx` | anthropicApi | all LLM nodes |
| GooglePlaces | `pXD8JTDpxSZXqfft` | httpHeaderAuth | Places Text Search |

**The full, correct `leads` row schema (36 columns today, 37 after Fix 1). This is the
single standard every sourcing/processing workflow must read and write identically:**

```
date_found, source_name, source_type, source_url, organization_name, developer_type, lane,
signal_summary, capacity_mentioned, program_reference, location_mentioned, public_email,
public_phone, public_website, review_status, outreach_status, lead_id, country,
region_or_state, city, capacity_kwp, source_channel, email_status, email_checked_at,
quality_score, filter_pass, draft_subject, draft_body_text, draft_body_html,
approved_to_send, sent_at, twenty_company_id, research_brief, notes, linkedin_url,
instagram_username, x_username   <- NEW in Fix 1
```

**Config keys already present** (tab `config`, columns `key`/`value`/`notes`): `country`,
`region_or_state`, `city`, `min_capacity_kwp`, `max_capacity_kwp`, `lanes`,
`research_max_candidates`, `require_public_email`, `email_verification_enabled`,
`draft_from_name`, `draft_reply_to`, `twenty_base_url` (already set to
`https://crm.62.171.144.94.sslip.io`), `crm_sync_on_approve`, `research_query_template`,
`research_brand_seeds`, `maps_query_template`, `maps_query_extra`, `research_exa_queries`,
`enrich_max_rows`, `audience_description`, `client_positioning`, `research_topic`,
`enrich_enabled`, `draft_enabled`, `sender_enabled` (**FALSE — this is the master kill
switch, never flip it as part of any fix below**), `crm_sync_enabled`, `draft_max_rows`,
`min_quality_score`.

### Non-negotiable guardrails for every fix below
- Never set `config.sender_enabled` to `TRUE`. That is Ayodele's call alone.
- Never remove or weaken the human approval gate (`review_status=Approved` /
  `approved_to_send=TRUE`) anywhere in the chain.
- Never activate a workflow's trigger (keep `manualTrigger`) unless explicitly told to.
- Never invent a Twenty field, enum value, or relation name without confirming it against
  the live workspace first (see Fix 7). A wrong guess here corrupts CRM data silently.
- Every fix must be tested on **one single lead row** before being trusted on the full sheet.
- Keep using only free/already-owned infrastructure (Contabo n8n, self-hosted Twenty,
  self-hosted Crawl4AI, existing Google/Anthropic/Exa/Places/Gmail credentials). Don't
  introduce a paid dependency without flagging it first.

---

## Fix 1 — Standardize the lead row schema (closes Leak #1 and #6)

**Problem (confirmed live in the sheet):** `ecoWise Developer Leads` (the Crawl4AI/press
channel — Ayodele's primary source per Paul's tip about REA/NEP) writes only the first 16
columns of the row (`date_found` through `review_status`). Six real rows from the
"REA NEP mini-grid developer kickoff" source are already in the sheet this way — everything
from `outreach_status` onward is blank for them. Every other workflow (Exa Research, Maps,
Enrich, Draft, Sender, CRM Sync) already reads/writes the full 36-column shape.
Separately, `x_username` is generated by the Research, Maps, and Draft code nodes but the
sheet has no `x_username` column at all, so that value is silently dropped on every write.

**Fix A — add the missing column.**
Using the Google Sheets API, insert a new header cell `x_username` immediately after
`instagram_username` (currently column `AJ` / position 36) in the `leads` tab, making it
column 37. Do this with a single `values.update` on `leads!AK1` (confirm the exact next
empty column letter by reading `leads!A1:AZ1` first — do not assume the letter without
checking, in case something has changed since this doc was written).

**Fix B — rewrite `ecoWise Developer Leads`'s row builder.**
In workflow `xc2ywAuGsGgiPy0n`, open the `Validate & Build Candidate Rows` code node.
Extend the object it builds per candidate so it matches the full schema. Concretely, add:
- `lead_id`: generate the same way Lead Research does — `'cr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8)` (use prefix `cr_` so these are visually distinguishable from `lr_` Exa leads and `mp_` Maps leads in the sheet).
- `country`: default to `'Nigeria'` unless the page text states otherwise.
- `region_or_state`, `city`: leave `''` unless confidently extractable from `location_mentioned`.
- `capacity_kwp`: parse a number out of `capacity_mentioned` if it matches `/(\d+(?:\.\d+)?)\s*(MWp?|kWp?)/i` (reuse the exact `capacityOf()` logic already written in `ecoWise Lead Research`'s `Extract Leads (Heuristic)` node — copy it verbatim, don't rewrite it from scratch), else `''`.
- `source_channel`: `'press'`.
- `email_status`: `c.public_email ? 'unverified' : ''`.
- `email_checked_at`: `''`.
- `quality_score`: baseline `50`; `+15` if `public_email` is non-empty; `+10` if `capacity_kwp` resolved; cap at `100`. (This mirrors the scoring spirit already used in Lead Research, just simpler since Crawl4AI candidates carry less structured data.)
- `filter_pass`: `'TRUE'`.
- `draft_subject`, `draft_body_text`, `draft_body_html`: `''`.
- `approved_to_send`: `'FALSE'`.
- `sent_at`: `''`.
- `twenty_company_id`: `''`.
- `research_brief`: the `source_url` (enough breadcrumb to trace back where this came from).
- `notes`: `''`.
- `x_username`: `''` (Crawl4AI's current extraction schema doesn't capture socials from the source press page — that's fine, Fix 2/3 below gives these rows a real path to pick socials up later).
- Keep `outreach_status` as `'Not contacted'` instead of leaving it unset (every other workflow sets this explicitly; match that).

**Fix C — switch the append node to auto-mapping.**
In the same workflow, open `Append Leads Row` (a `googleSheets` node currently configured
with `mappingMode: "defineBelow"` and an explicit 16-field schema). Change it to
`mappingMode: "autoMapInputData"` with `options.handlingExtraData: "ignoreIt"` and
`options.useAppend: true` — the same configuration already used by `Append Maps Leads` in
`ecoWise Maps Leads`. This removes the second place a column list has to be kept in sync by
hand; once the code node in Fix B emits the full object, the Sheets node will write every
matching column automatically, and any column it doesn't recognize is safely ignored rather
than erroring.

**Acceptance test:** Run `ecoWise Developer Leads` once manually (it's safe, no sending
happens anywhere in this chain). Confirm the new row(s) in `leads` are fully populated
across all 37 columns, with a `lead_id` starting `cr_`, `source_channel=press`,
`outreach_status=Not contacted`, and blank `x_username`.

---

## Fix 2 — Website-finder step between sourcing and enrichment (closes Leak #2)

**Problem (confirmed live):** The six real "REA NEP" leads have no `public_email` and no
`public_website` at all — press releases name the developer, not their domain.
`ecoWise Crawl4AI Enrich`'s own selection logic requires an existing `public_website` to
build crawl targets (`if (!site) continue;`), so these leads currently have **no automated
path forward at all**. This is the single most damaging gap, since this channel is
Ayodele's best-sourced one per Paul's tip.

**Design:** add a new step that runs **before** `ecoWise Crawl4AI Enrich`, whose only job is
to find a plausible official website for a lead that has an `organization_name` but no
`public_website`, so that Enrich's existing deep-crawl (which already extracts email, phone,
LinkedIn, Instagram, and X via regex — see Fix 3) has something to crawl.

Build this as a **new workflow**, `ecoWise Website Finder`, in the same Leads folder, with
this shape:

1. Manual trigger → Read `config` tab (reuse the same key-value parsing pattern every other
   workflow uses) → Read `leads` tab.
2. Code node `Select Leads Needing Website`: pick rows where `organization_name` is
   non-empty, `public_website` is empty, and `review_status` is not `Rejected`. Cap at a new
   config key `website_finder_max_rows` (add this key to the `config` tab, default `10`, with
   a notes string explaining it).
3. Loop (SplitInBatches, batch size 1) → for each row, call **Google Places Text Search**
   (reuse the existing `GooglePlaces` credential and the exact same request shape already
   built in `ecoWise Maps Leads`'s `Google Places Text Search` node) with
   `textQuery: "<organization_name> <location_mentioned or city or country>"`,
   `maxResultCount: 3`, `regionCode: 'NG'`.
4. Code node `Pick Best Website Candidate`:
   - From the top result(s), take `websiteUri` if present.
   - Reject it if its host matches the same `BAD_HOST` social/directory/government blocklist
     already written in `ecoWise Maps Leads`'s `Normalize Places Results` node — copy that
     regex verbatim rather than redefining it, so the two workflows can never drift apart on
     what counts as a "real company site."
   - Require at least weak name agreement: reuse the token-overlap approach already written
     in `ecoWise Lead Research`'s `Extract Leads (Heuristic)` → `bestWebsite()` function
     (strip common stopwords from the org name, require at least one token to appear in the
     candidate host) before accepting a match. This avoids attaching a random local business
     with a similar-sounding name to the wrong lead.
   - If no Places result passes, fall back to one **Exa Search** call (reuse the `Exa AI
     APIKey` credential) with query `"<organization_name>" official website Nigeria`, apply
     the same host-blocklist and token-overlap check to the top Exa result's URL.
   - If still nothing passes, leave `public_website` blank and write a `notes` tag
     `website_not_found` — don't guess.
5. `appendOrUpdate` back onto `leads`, matched on `lead_id` (see Fix 4 for why this is the
   standard key), writing only `public_website` (when found) and an updated `notes` value
   that preserves whatever was already in `notes` and appends either `website_found=<url>`
   or `website_not_found`.
6. Log the run to `sources_log` the same way every other workflow does (`date_run`,
   `source_name: 'Website Finder'`, `source_url: 'finder://website'`, `items_found`,
   `status`, `notes`).

**Sequencing:** this workflow should be run **after** a sourcing run (Crawl4AI, Research, or
Maps) and **before** `ecoWise Crawl4AI Enrich`. Document this order plainly in each
workflow's description field so Ayodele runs them in the right sequence manually, since none
of these are on a schedule yet.

**Acceptance test:** Take one of the six real "REA NEP" rows (pick "Central Electricals
International Ltd"), run `ecoWise Website Finder` against it alone, confirm a plausible
website gets attached (or a clean `website_not_found` note if genuinely not findable), then
run `ecoWise Crawl4AI Enrich` and confirm it now actually attempts a crawl for that row
instead of skipping it.

---

## Fix 3 — Make enrichment richer and close the x_username gap (closes Leak #6, plus the
"rich enough" request)

**Context:** `ecoWise Crawl4AI Enrich`'s `Extract Contacts From Crawl` code node **already**
regex-extracts email, phone, LinkedIn, Instagram, **and X/Twitter handles** from the crawled
page text (`X_RE` is already defined and used). The gap was never missing extraction logic —
it was (a) no website to crawl in the first place for press-sourced leads, now solved by
Fix 2, and (b) nowhere in the sheet for `x_username` to land, now solved by Fix 1. Once those
two are in place, `x_username` enrichment already works without further code changes to the
regex extraction itself. Confirm this rather than re-deriving it.

**What to add on top, for genuinely richer records:**
1. In `Extract Contacts From Crawl`, after the existing social/contact extraction, add a
   short **about/description** capture: take the first sentence of the crawled text (from the
   `/about` or homepage page specifically, not `/contact`) that is between 40 and 220
   characters and doesn't start with navigation boilerplate (reuse the sentence-splitting
   approach already written in `ecoWise Lead Research`'s `signalOf()` helper). Store it as
   `about=<text>` appended to the `notes` field (reusing the existing `noteBits` array
   pattern already in this node) — no new sheet column needed, and this gives Draft Outreach
   richer material for personalization later if you choose to feed `notes` into the drafting
   prompt.
2. Also opportunistically capture a **physical address line** if one appears on the `/contact`
   or `/about` page (a line containing a Nigerian state name or "Street"/"Road"/"Plaza"/"Estate"
   near a phone number is a reasonable heuristic — keep it simple, false negatives are fine,
   false positives are not). Store as `address_found=<text>` in `notes` for now rather than
   adding a new column; this is also exactly the raw material Fix 7 will want for the Twenty
   `Address` field once a human has glanced at it. Do not try to auto-populate Twenty's
   `Address` composite field directly from unvalidated scraped text — flag it in `notes` and
   let Ayodele's review step be the point where it gets trusted enough to sync.
3. Leave `enrich_max_rows` and all existing gating logic untouched — this is additive only.

**Acceptance test:** Re-run Enrich on the same "Central Electricals International Ltd" row
from Fix 2's test. Confirm `x_username` fills in if the site has one, and `notes` now
contains an `about=` and/or `address_found=` fragment when the crawled pages had that
information.

---

## Fix 4 — One matching key everywhere: `lead_id` (closes Leak #3)

**Problem (confirmed by code inspection):** `ecoWise Crawl4AI Enrich`'s `Upsert Enriched
Lead` and `ecoWise CRM Sync Approved`'s `Write twenty_company_id` both match on `lead_id`.
`ecoWise Draft Outreach`'s `Upsert Draft On Lead` and `ecoWise Outreach Sender`'s
`Write Email Status` / `Mark Sent After Verify` / `Mark Sent Skip Verify` all match on
`organization_name` + `source_url` instead. Since Fix 1 now guarantees every row gets a
`lead_id` at creation, standardize everything on `lead_id` — it's a cleaner key than a
two-column composite and is already the pattern three of the six write-back nodes use.

**Exact changes:**
- In `ecoWise Draft Outreach`, node `Upsert Draft On Lead`: change
  `matchingColumns` from `["organization_name", "source_url"]` to `["lead_id"]`. Since this
  node already uses `autoMapInputData`, no other change is needed — `lead_id` is already
  present on every row passed through (it originated from the read).
- In `ecoWise Outreach Sender`, nodes `Write Email Status`, `Mark Sent After Verify`, and
  `Mark Sent Skip Verify`: these use `mappingMode: "defineBelow"` with an explicit `columns.value`
  object. Add `"lead_id": "={{ $json.lead_id }}"` to each node's `value` map, and change
  `matchingColumns` on all three from `["organization_name", "source_url"]` to `["lead_id"]`.

**Acceptance test:** Pick a lead with a `lead_id`, run it through Draft Outreach twice in a
row — confirm the second run **updates** the same row (same row count in the sheet) rather
than appending a duplicate. Do the same for a manual Outreach Sender test once `sender_enabled`
is eventually flipped on (don't flip it just to test this — a dry read of the node's resolved
parameters in n8n's execution preview is enough to confirm the matching key is correct before
that point).

---

## Fix 5 — Remove the dead/wrong Twenty push from the Leads workflow (closes Leak #4)

**Problem (confirmed):** `ecoWise Developer Leads` contains a `Create Company (Twenty)` node
that POSTs to `{{ twentyBaseUrl }}/graphql` using the **`Exa AI APIKey` httpHeaderAuth
credential** (`j0BIxHVuttck7LAh`) — the same credential bound to the unrelated Exa Search
node in a different workflow — instead of the correct `Twenty CRM API` credential
(`zMCNlLildQRM8QYc`). Its `twentyBaseUrl` comes from a local `Twenty Config` Set node
hardcoded to an empty string, not from `config.twenty_base_url` (which is actually populated:
`https://crm.62.171.144.94.sslip.io`). This path also has **no approval gate** — it would fire
for every single candidate found, bypassing the human review step that `ecoWise CRM Sync
Approved` correctly enforces. This is leftover from an earlier design iteration and must go.

**Exact changes in `xc2ywAuGsGgiPy0n`:**
1. Delete nodes: `Twenty Config`, `Twenty Configured`, `Create Company (Twenty)`.
2. Rewire: the `Is Real Candidate` node's **true** branch (currently going to
   `Twenty Configured`) should connect directly to `Append Leads Row` instead.
3. Confirm no other node references the deleted nodes via an expression (search the
   workflow JSON for `Twenty Config` and `Twenty Configured` by name before deleting, to be
   sure nothing else reads from them).

The only CRM push that should exist anywhere in this system is the one already correctly
built in `ecoWise CRM Sync Approved`, gated on `review_status=Approved` or
`approved_to_send=TRUE`.

**Acceptance test:** Re-run `ecoWise Developer Leads` once; confirm it completes without
attempting any Twenty call, and that new rows still land correctly in `leads` (per Fix 1's
acceptance test).

---

## Fix 6 — Fix the wrong model id (closes Leak #5)

**Problem (confirmed):** node `Claude Haiku Extractor Model` in `xc2ywAuGsGgiPy0n` is an
`@n8n/n8n-nodes-langchain.lmChatAnthropic` node configured with
`model.value: "gpt-6.1-sol"` — a non-Anthropic model id inside an Anthropic node. This will
error the moment `Extract Developer Signals` tries to use it.

**Exact fix:** change `model.value` (and `model.cachedResultName`) to
`"claude-haiku-4-5-20251001"` — the exact dated id already proven working in this same
project on the `Draft Model` node (in `ecoWise Draft Outreach`) and the `Classifier Model`
node (in `ecoWise Lead Research`, currently disabled). Use this exact string, not a loose
alias like `claude-haiku-4.5` — n8n's Anthropic node needs the precise model id, and reusing
the one already validated elsewhere in this project avoids introducing a second, unverified
string. There's no reason to use a larger model for structured extraction from a single web
page — Haiku is the right size for this task.

While in this area, grep every workflow in the Leads folder for any other
`lmChatAnthropic` / `chainLlm` / `agent` node and confirm its model id is a real, current
Anthropic model id (the three known-good nodes to compare against are `Draft Model`,
`Classifier Model`, and `Write Personalized Draft`'s underlying model). Fix any other
mismatches found the same way.

**Acceptance test:** Run `ecoWise Developer Leads` once end to end; confirm
`Extract Developer Signals` returns a parsed candidates array instead of erroring.

---

## Fix 7 — Twenty CRM Company fields: verify, correct, and tidy up (closes Leak #7)

Ayodele's actual Company view fields today are: **Address, Annual Revenue, Created by,
Creation date, Deleted at, Domain Name, Estimated Capacity kWp, Last update, Lead segment
(options: Solar developers, C&I owners, Asset owners, Installers), LinkedIn, Name, Source
URL, State, Updated by.**

### 7a. Confirm field shapes before trusting the integration (do this first, on a throwaway test record)

The current `Create Company Twenty` node (in `ecoWise CRM Sync Approved`) assumes:
`domainName`, `linkedinLink`, and `sourceUrl` are all **LINKS-type fields** needing the shape
`{ primaryLinkUrl: "<url>" }`, and that `address` is a composite object with sub-keys
`addressCity`, `addressState`, `addressCountry`. These are reasonable guesses (they match
Twenty's standard field conventions) but have never been confirmed against this specific
workspace. Before running CRM Sync on more than one lead:
1. Create exactly **one** test company via the node (or via a direct REST call) using a
   clearly fake name like `"ZZZ Test Company Delete Me"`.
2. Open it in the Twenty UI (or `GET /rest/companies/:id`) and confirm: did `Domain Name`,
   `LinkedIn`, and `Source URL` actually populate? Did `Address` populate with city/state/
   country in the right sub-fields?
3. If any of them came back empty or wrong, adjust the JSON body in `Create Company Twenty`
   to match what actually worked (e.g. a plain string instead of a `{primaryLinkUrl}` object,
   or a different composite key name).
4. Delete the test company afterward.

### 7b. Confirm the Lead segment enum values exactly

The code's `laneMap` currently guesses: `developer → 'SOLAR_DEVELOPERS'`,
`asset_owner → 'ASSET_OWNERS'`, `c_and_i → 'C_I_OWNERS'`, `installer → 'INSTALLER'`. Twenty
auto-generates the internal option value from the label text when a select option is
created in the UI, and that generated value will not necessarily match this guess exactly
(for example, `installer` is singular in the code but the workspace's label is plural,
"Installers" — the internal value for that option might be `INSTALLERS`, not `INSTALLER`).
Go to **Settings → Data model → Companies → Lead segment** in the Twenty UI, open each
option, and read its exact stored value (not just its display label). Update the `laneMap`
object in `ecoWise CRM Sync Approved`'s `Select Approved Missing CRM` code node to use the
exact values found there.

### 7c. Structural recommendation — resolve the Address/State duplication

Right now the code sends a `state` value as both a standalone top-level field (matching
Ayodele's separate custom **State** field) **and** inside the `address` composite's
`addressState` sub-field. That's two places storing the same fact, which will drift out of
sync the first time someone edits one and not the other. Recommendation, in order of
preference:
1. **Preferred:** keep the standard `Address` composite as the single source of truth for
   city/state/country (it's a native Twenty field type built for exactly this), and **delete
   the custom `State` field** from the Company object. Before deleting: check whether any
   existing company records already have a value in the custom `State` field; if so, copy
   those values into `address.addressState` for those records first (a one-off manual or
   scripted migration), then delete the field via **Settings → Data model → Companies →
   State → Delete field** (Twenty will ask you to type the field name to confirm — this is
   expected and irreversible, so double check the migration finished first). After deleting,
   remove the standalone `state:` line from the `Create Company Twenty` JSON body, keeping
   only `address.addressState`.
2. **If Ayodele prefers to keep State as its own field instead** (e.g. because he wants a
   quick-glance column in list views that the composite Address field doesn't give him),
   then do the reverse: stop writing `addressState` inside the `address` object, and treat
   the standalone `State` field as the only place state data lives. Either approach is fine
   as a "well-structured standard" — what matters is picking one and removing the other, not
   which one specifically. **Ask Ayodele which he prefers before deleting anything** — do not
   delete a field without his explicit go-ahead, since it's irreversible.

### 7d. Fields that should never be written by n8n
`Created by`, `Creation date`, `Deleted at`, `Last update`, `Updated by` are all
system-managed. Confirm the `Create Company Twenty` node never attempts to set any of these
(it currently doesn't — just keep it that way).

### 7e. Annual Revenue
Nothing currently populates this, and there's no reliable signal in the lead data to derive
it from. Leave it unset — don't guess a number. If Ayodele wants this field used later, it
would need a manual entry step after a deal progresses, not an automated guess from a cold
lead signal.

**Acceptance test:** After 7a–7c are resolved, run CRM Sync on the one real Starsight Energy
lead already sitting in the sheet (it has `review_status=New` but a full draft already
generated — set `approved_to_send=TRUE` on it manually first, or `review_status=Approved`),
confirm a company is created in Twenty with Domain Name, LinkedIn, Lead segment, Estimated
Capacity kWp (leave blank here since Starsight's capacity_kwp is blank in the sheet), Source
URL, and Address/State populated correctly per whichever convention was chosen in 7c, and
that `twenty_company_id` is written back onto the correct row (by `lead_id`, per Fix 4) with
no duplicate row created.

---

## Fix 8 (new, recommended — confirm with Ayodele before building) — sync People, not just Companies

Ayodele's People object already has an **Outreach status** field with options **New,
Queued, Contacted, Replied, Qualified** — a near-exact match for the lifecycle the `leads`
sheet already tracks (`outreach_status`: `Not contacted` / `Draft ready` / `Sent`). Right now
nothing in this pipeline ever creates a Person record in Twenty — only Companies. That means
the actual email/phone contact for each lead, and the one field built for tracking outreach
progress, both sit unused in Twenty even after Fix 7 is live.

**Proposed design** (build this as new nodes appended to `ecoWise CRM Sync Approved`, right
after a Company is successfully created):
1. For each lead that just got a `twenty_company_id`, create a linked Person with:
   - `Emails`: `public_email`.
   - `Phones`: `public_phone`.
   - `Name`: since almost none of these leads have a named individual contact yet, use
     `firstName: ""`, `lastName: organization_name` as an explicit, visible placeholder —
     this is a deliberate stand-in, not a guess at a real person's name, and should read
     clearly as "the organization, until we know who specifically replies."
   - `LinkedIn`: leave blank at the Person level — the `linkedin_url` captured by this
     pipeline is almost always the **company's** LinkedIn page, not an individual's profile,
     and should only ever populate the Company's LinkedIn field (already handled in Fix 7),
     never the Person's.
   - `Job title`: leave blank — no reliable source for this yet.
   - `Avatar` / `Avatar file`: leave unset, no data source.
   - `Outreach status`: map from the sheet's `outreach_status` — `Not contacted` → `New`,
     `Draft ready` → `Queued`, `Sent` → `Contacted`. `Replied` and `Qualified` are not
     automatable yet (they depend on detecting an actual reply, which is the WhatsApp-bot /
     reply-handling layer planned for later) — leave those two for manual updates in Twenty
     for now.
   - Link the Person to the Company via whichever relation field the workspace actually
     exposes (confirm the exact relation field name the same way as Fix 7a, on the same
     throwaway test record, before wiring this for real).
2. On every later run where `outreach_status` advances (e.g. once Outreach Sender eventually
   marks a row `Sent`), update the existing Person's `Outreach status` to match, matched by
   the stored Person id (write a new `twenty_person_id` column onto the `leads` sheet,
   alongside `twenty_company_id`, the same way).

**This is flagged as a recommendation, not a mandatory fix** — it directly uses the fields
Ayodele shared, but creating placeholder-named Person records is a judgment call he should
sign off on explicitly before it's built, since it writes identity-shaped data (even as a
placeholder) into a CRM. Build Fixes 1–7 first regardless; come back to this once those are
confirmed working.

---

## Fix 9 — Final go-live acceptance test (do this last, once Fixes 1–7 are done)

Run the **entire chain** on one single real lead, start to finish, confirming each stage by
reading the sheet in between:
1. Source it (Crawl4AI, Research, or Maps) — confirm full 37-column row with a `lead_id`.
2. Run Website Finder if it lacks a `public_website` — confirm one gets attached or a clean
   `website_not_found` note.
3. Run Crawl4AI Enrich — confirm email/phone/socials/`x_username`/notes fill in where
   available, and the same `lead_id` row is updated, not duplicated.
4. Run Draft Outreach — confirm a draft is generated and the same row is updated, not
   duplicated.
5. Manually set `approved_to_send=TRUE` on that one row.
6. Run CRM Sync Approved — confirm a Company (and, if Fix 8 was built and approved, a
   Person) appears correctly in Twenty with the field shapes confirmed in Fix 7, and
   `twenty_company_id` (and `twenty_person_id`) get written back onto the same row.
7. Only after all of that is visually confirmed correct in both the sheet and the Twenty UI,
   consider discussing with Ayodele whether and when to flip `config.sender_enabled` to
   `TRUE` — that decision is explicitly his, not something this fix pass should do on its own.
