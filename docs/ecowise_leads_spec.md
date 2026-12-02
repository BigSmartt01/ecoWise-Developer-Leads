# ecoWise Developer Leads — Architecture Spec

Owner: Smart Ayodele (Vectar Energy). This file is the handoff brief for whoever
builds this next (currently: Opus running in a CLI). It assumes zero prior
knowledge of ecoWise. Read this whole file before touching n8n.

---

## 1. What ecoWise is (context you need)

Vectar Energy Limited runs **ecoWise**, tagline "Unlocking Climate Finance for
Impact": a digital MRV (monitoring, reporting, verification) platform that lets
small distributed solar developers in Nigeria (mini-grids, C&I, grid-tied)
access carbon credit revenue. ecoWise is mid-build under a 9-month All On
Innovation Ecosystem Development Programme (AO-IEDP) bootcamp, with two
headline workstreams:

1. **AI-enabled onboarding + standards-agnostic MRV** — a pathway engine that
   takes solar project data once and maps it to carbon methodologies
   (Segment A: off-grid / AMS-I.A, Segment B: grid-or-genset baseline /
   AMS-I.F, Segment C: generator-replacement / JUST), with an LLM-assisted
   evidence checklist on top. This is being built separately in n8n
   (see `ecoWise Developer Automation / Onboarding` folder) and is **out of
   scope for this spec**. Do not touch it. The program team is handling
   onboarding operations right now, not automation.
2. **Buyer / impact finance platform** — a curated dashboard for approved
   carbon credit buyers. Also out of scope here.

**This spec covers a third, separate thing**: a **lead generation + CRM
system** to find solar developers / asset owners / C&I buyers / installers in
Nigeria who have real solar assets (i.e. who could plausibly become ecoWise
onboarding candidates and, downstream, carbon credit revenue). This is
explicitly **not** the onboarding pipeline. Its only job is: find real
organizations with a real solar/developer signal, record them, let Ayodele
send a personalized first message. Nothing here auto-contacts anyone.

Brand rules for any outward-facing text this system produces (subject lines,
message drafts, CRM notes shown to a human): vivid orange / black-on-white
ecoWise mark, "ecoWise by Vectar — Unlocking Climate Finance". Company is
**Vectar Energy Limited**, product is **ecoWise** — never abbreviate or
rename either. No em dashes, no AI-sounding filler, in anything a human will
read.

---

## 2. Goal, and what "done" looks like

**Goal:** as fast as possible, build a reliable, re-runnable system that finds
named organizations (not random contacts — real companies/developers with a
public solar signal), scores/classifies them, and lands them somewhere Ayodele
can work a list from and send a personalized message per lead.

**Definition of done for v1:**
- A n8n workflow that, on demand (manual trigger first, schedulable later),
  reads a list of source URLs, crawls each one, extracts organization-level
  solar/developer signals with an LLM, and writes clean rows to a durable
  store.
- Every row traceable to a real source URL. Zero invented companies, zero
  invented contact details.
- Leads land in **Twenty CRM** (self-hosted, see §6) as the system of record,
  with Google Sheets kept only as a lightweight source-list + audit trail
  (not the lead database — see §5 for why).
- Ayodele can open Twenty, see new leads, and personally write/send the first
  message (email or otherwise) — the system never sends anything itself.

**Explicitly not required for v1:** email/SMS sending automation, scheduling
the crawl, a second LLM pass for scoring beyond lane classification, scraping
every REAN/REA page that exists (seed with what's verified now, expand later).

---

## 3. What already exists on this n8n instance (don't rebuild it)

n8n is self-hosted via ngrok tunnel on Ayodele's own machine — **it is not
always online.** Design for that: nothing here should assume n8n is reachable
24/7.

### 3.1 Folder structure (already created)
```
ecoWise Developer Automation/        (n8n folder, id rEnaBrbnVg0PLna1)
├── Leads/                           (id BC3nXkEZIRMIxzcx)  <- build here
└── Onboarding/                      (id KoG1XtRxcQrEoLeG)  <- do not touch
```

### 3.2 Reference workflows to "SIT-multiply" (re-skin, don't rebuild from zero)
Ayodele already has two working scrapers elsewhere on this instance that this
build should **re-skin and fuse**, per his own SIT (Systematic Inventive
Thinking) method — Multiplication: copy a proven engine, change what differs:

- **"Crawl4AI Business Contact Scraper"** (now "Smart Automations Business
  Contact Scraper", id `NuDkkcjDEZjcYDW7`): Set node with a single target URL
  → HTTP Request to a local Crawl4AI instance → Code node that regex-extracts
  emails/phones/URLs from the crawled markdown → Google Sheets append. Good
  pattern for simple structured contact pages.
- **"EcoMini Lead Miner - Outbound Research"** (id `SoZ7cXXQ6144QaSz`): Set
  node with a research brief → `@n8n/n8n-nodes-langchain.agent` (web-search
  enabled model) → `outputParserStructured` → Code node that filters/dedupes
  candidates → Google Sheets append. Good pattern for "read prose, extract
  named entities with signals" — which is exactly what REAN/REA press pages
  need, since they name developers inside news articles, not in clean tables.

**This build fuses both**: Crawl4AI does the fetching (cheap, reliable, no
API cost beyond local compute), the structured-output LLM step does the
extraction (because the source material is prose, not a table), and the sink
is Twenty CRM instead of a plain sheet.

### 3.3 Credentials already configured on this n8n instance (reuse these — do not create duplicates)
| Credential | n8n ID | Type | Used for |
|---|---|---|---|
| Crawl4AI Local | `bkSBEM4xFQf24Qec` | httpHeaderAuth (generic) | Local Crawl4AI server, used by both reference scrapers above |
| Google Sheets account | `vBYGqwZZrVR1UbAV` | googleSheetsOAuth2Api | The leads staging sheet (§5) |
| OpenAI account | `kHsT1mCexD0QO90V` | openAiApi | gpt-5-mini, used by the Lead Miner's agent node |

### 3.4 A real n8n bug hit during setup — reuse this workaround, don't rediscover it
The **Google Sheets node** (`n8n-nodes-base.googleSheets`, v4.7), `resource:
sheet, operation: append`, with `columns.mappingMode: 'defineBelow'`, throws
`"Could not retrieve the column data"` (from `GoogleSheet.ts
convertObjectArrayToSheetDataArray`) whenever the target sheet tab is
**completely empty** (zero rows, not even a header). This happens regardless
of `sheetName` locator mode (`id` or `name`), regardless of `options.useAppend`,
and regardless of whether `columns.schema` is populated. It is reproducible on
this instance and should be treated as a known limitation, not re-debugged.

**Workaround that works:** bypass the Google Sheets node entirely for the
*first* write to a brand-new tab. Use an `httpRequest` node instead, calling
the raw Google Sheets API directly:
- `authentication: 'predefinedCredentialType'`, `nodeCredentialType:
  'googleSheetsOAuth2Api'`, credentials pointing at the same
  `vBYGqwZZrVR1UbAV` credential (the HTTP node can reuse a Sheets OAuth
  credential this way — confirmed working).
- `method: 'PUT'`, `url:
  https://sheets.googleapis.com/v4/spreadsheets/{spreadsheetId}/values/{sheetName}!A1:P1`,
  query param `valueInputOption=RAW`, JSON body
  `{"range": "...", "majorDimension": "ROWS", "values": [[...]]}`.
- Once a tab has at least one real row written this way, the normal Google
  Sheets node's `append` operation with `defineBelow` works fine for every
  row after that (the bug is specific to zero-row sheets).

If any future step in this build needs to create a brand-new empty tab and
immediately write to it, use this raw-HTTP pattern for that first write, then
switch back to the native node.

---

## 4. Compliant lead sourcing — the rules, restated for this build

Three tracks exist in the general playbook; **this v1 build only implements
track 3**:

1. Content-driven inbound (trackable links in Vectar's own posts) — not built
   yet, future work.
2. Consent-first opt-in capture (someone who publicly asked about ecoWise) —
   not built yet, future work.
3. **Human-approved outbound research** — an agent reads already-public pages
   against a defined profile (solar developer / asset owner / C&I buyer /
   installer in Nigeria) and produces a candidate list: organization name,
   public signal, source link, public contact info **only if it is already
   published on that exact page**. It never contacts anyone. A human
   (Ayodele) reviews the list in Twenty CRM and decides who to reach and how.

Hard rules, no exceptions:
- Never invent a company name, a capacity figure, a contact detail, or a
  source link. If a field isn't on the page, leave it blank.
- Never record a private phone/email found incidentally (e.g. in a PDF
  signature) unless it's a clearly public institutional contact (e.g. a press
  office email printed in the article itself as the way to reach the
  developer).
- One record per organization per source. If the same organization appears
  on two source pages, that's a dedupe case (§5.4), not two leads.
- Segment every candidate by lane at capture time (developer/asset owner,
  C&I buyer, installer, or "unclear") so Twenty CRM can route each to the
  right follow-up without re-sorting later.

---

## 5. Data layer: Google Sheets (staging) + Twenty CRM (system of record)

Why both: Ayodele already has Twenty CRM self-hosted and wants it as the real
CRM (pipeline stages, notes, follow-ups, personalized outreach tracking).
Google Sheets stays only as (a) the editable **source list** (so adding a new
REAN/REA URL to crawl is a spreadsheet edit, not a code change) and (b) a
lightweight **crawl audit log** (what ran, when, how many items). The actual
lead records live in Twenty, not in a sheet, so Ayodele works from one place.

### 5.1 Google Sheet: "ecoWise Developer Leads"
Spreadsheet ID: `1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4`
URL: `https://docs.google.com/spreadsheets/d/1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4/edit`

Three tabs exist already, headers written:

**`sources`** (gid `561940245`) — Ayodele edits this directly to add/disable
crawl targets. Columns: `source_name, source_url, source_type, active, notes`.
Seeded with 8 real, verified URLs (see §5.2). `source_type` values in use:
`REA_press`, `REA_press_index`, `REAN_press`, `association_directory`.

**`leads`** (gid `637505617`) — **kept for audit/debug only in v1**; the
crawl workflow should still write every extracted candidate here (cheap,
append-only, easy to eyeball when something looks wrong), but Twenty CRM is
where Ayodele actually works the list. Columns already written as the header
row: `date_found, source_name, source_type, source_url, organization_name,
developer_type, lane, signal_summary, capacity_mentioned, program_reference,
location_mentioned, public_email, public_phone, public_website, review_status,
outreach_status`.

**`sources_log`** (gid `54441019`) — one row per crawl run per source:
`date_run, source_name, source_url, items_found, status, notes`. Write to this
after each source is processed, success or failure, so a failed crawl is
visible without opening n8n's execution list.

### 5.2 Seed sources (already in the `sources` tab, verified real as of this spec)
Paul (Vectar) flagged REAN (Renewable Energy Association of Nigeria) and REA
(Rural Electrification Agency) as where most of ecoWise's developer leads
already come from. Neither REAN nor REA publishes one clean public member
table — their site structures were checked directly and developer names
mostly surface inside **press releases and award announcements**, not a
static directory. Seeded sources:

| source_name | source_url | why |
|---|---|---|
| REA NEP mini-grid developer kickoff (NEP-AfDB) | `https://nep.rea.gov.ng/posts/news-rea-convenes-strategic-kick-off-meeting-with-developers.html` | Names developers awarded interconnected mini-grid contracts |
| REA solar hybrid mini-grid PBG milestone | `https://rea.gov.ng/?p=230082` | PBG mini-grid developer milestone announcement |
| REA news/press index | `https://rea.gov.ng/category/scroll/page/1` | Paginate over time for new developer-award posts |
| NEP news index | `https://nep.rea.gov.ng/news.html` | Source of PBG/MST developer award posts |
| REAN interview, Africa Outlook | `https://www.africaoutlookmag.com/?p=5705` | REAN leadership interview naming member companies |
| REAN SME rollout, Vanguard | `https://www.vanguardngr.com/2025/11/renewable-energy-2000-smes-to-be-powered-by-rean-in-two-years/` | REAN electrification plan announcement |
| GOGLA member profile | `https://www.gogla.org/members/renewable-energy-association-of-nigeria-rean/` | Confirms REAN's own association memberships, useful for cross-reference |
| Global Solar Council member profile | `https://new.globalsolarcouncil.org/members/renewable-energy-association-of-nigeria/` | Same purpose |

This list is intentionally short and real rather than long and guessed. Expect
most future growth to come from Ayodele (or Opus, with a human reviewing
before adding) finding more specific NEP/MST/PBG award-announcement URLs over
time and adding rows to `sources`, not from guessing a directory URL that
doesn't exist.

### 5.3 REA's own developer-type taxonomy (use this for `developer_type`)
REA's own stakeholder sign-up language (from `rea.gov.ng/stakeholders.html`)
names these categories — reuse them verbatim for the `developer_type` field
so Twenty CRM's picklist matches how REA itself classifies the market:
`Renewable Energy Developer`, `EPC Contractor`, `RESCO`, `IPP`, `DISCO`,
`Technical Consultant`, `Other`. Map `developer_type` to the coarser `lane`
field (developer/asset owner, C&I buyer, installer, unclear) for CRM routing;
keep both fields — `lane` is for pipeline routing, `developer_type` is the
detail a human reads before writing the first message.

### 5.4 Dedupe rule
Before writing a new lead (to either the sheet or Twenty), check:
1. Does a lead already exist in Twenty with the same `organization_name`
   (case-insensitive, trimmed) AND a `source_url` on the same root domain? →
   update the existing record's notes with the new signal instead of
   creating a duplicate.
2. Otherwise, does `organization_name` match closely (fuzzy, e.g.
   Levenshtein-lite or a simple normalized-string compare) an existing
   record? → flag for human merge rather than auto-merging silently.
3. Otherwise → new record.

Implement this as a lookup against Twenty's Core API (`GET
/rest/companies?filter=name[eq]:...` or equivalent — confirm exact filter
syntax against the live workspace's generated API docs, see §6) before the
create call, not as a Google-Sheets-side dedupe. Twenty is the source of
truth for "does this lead already exist."

---

## 6. Twenty CRM integration

Twenty is open-source, self-hosted by Ayodele already. This spec does not
invent Twenty's API shape from guesswork alone — the following is confirmed
from Twenty's own current documentation:

- Two API families, both available as REST and GraphQL: the **Core API**
  (`/rest/` and `/graphql/`) for records — People, Companies, Opportunities,
  Notes, Tasks, and any custom objects — and the **Metadata API**
  (`/rest/metadata/` and `/metadata/`) for schema management (creating or
  changing objects/fields). This build only needs the Core API.
- Self-hosted base URL is Ayodele's own domain (not `api.twenty.com`), in the
  form `https://{his-domain}/rest/...`.
- Auth is a bearer token: header `Authorization: Bearer {API_KEY}` on every
  request. The key is generated inside Twenty itself: Settings → API &
  Webhooks (or Settings → Developers → API, depending on version) → **+
  Create key**. Keys can be scoped to a role under Settings → Members →
  Roles.
- The REST API is generated per-workspace from the actual schema, so endpoint
  and field names mirror whatever objects/fields exist in that specific
  Twenty workspace. **This means the exact endpoint path for "Companies" or
  a custom "Developer Lead" object must be confirmed by opening that
  workspace's own generated API docs (same Settings page, after the key
  exists) rather than assumed from generic Twenty documentation.**

### 6.1 Object model decision (needs Ayodele's one-time setup in Twenty, see §7)
Recommended: don't build a new custom object for v1. Use Twenty's built-in
**Company** object for the organization-level lead (name, website, address →
`location_mentioned`), and put ecoWise-specific fields as custom fields on
Company:
- `Lane` (select: Developer/Asset Owner, C&I Buyer, Installer, Unclear)
- `Developer Type` (select: the REA taxonomy from §5.3)
- `Signal Summary` (text)
- `Capacity Mentioned` (text — keep as text, not number, since source pages
  phrase this inconsistently, e.g. "250kWp" vs "0.25MW")
- `Program Reference` (text — e.g. "NEP-AfDB", "PBG", "MST")
- `Source URL` (text, used for dedupe and for the human to go verify)
- `Review Status` (select: New, Reviewed, Contacted, Qualified, Not a fit)

A **Note** attached to the Company record (Twenty's native Notes object) is a
good place for the raw extracted signal text, so the Company record stays
clean and scannable while the full context is one click away.

This is a recommendation, not a requirement — if Ayodele already has a
Company/Opportunity pipeline shape in his Twenty workspace that this should
slot into instead, match that instead of creating new fields.

### 6.2 Write pattern
`httpRequest` node, `authentication: 'genericCredentialType'`,
`genericAuthType: 'httpHeaderAuth'` (header name `Authorization`, value
`Bearer {API_KEY}`) — see §7 for why this credential doesn't exist yet.
`POST {base_url}/rest/companies` (or whatever the live workspace calls it)
with the fields above in the JSON body. Check the response for the created
record's ID and write that ID back into the Google Sheets `leads` row (so the
audit trail links to the real CRM record) and into `sources_log`.

---

## 7. Credentials: what exists, what's missing, what Ayodele must provide

Per standing instruction: build everything that can be built without a
missing credential, and clearly flag anything that genuinely needs a human
to provide it — as long as it's free/open-source-friendly and doesn't cost
Ayodele anything beyond what he already runs.

**Already usable (§3.3):** Crawl4AI Local, Google Sheets OAuth2, OpenAI
(gpt-5-mini). No new cost, nothing to source.

**Missing, and only Ayodele can provide it — cannot be built around:**
- **Twenty CRM API key.** This requires logging into Ayodele's own
  self-hosted Twenty workspace (Settings → API & Webhooks → Create key) —
  something only he can do, since it's behind his own auth. Once created:
  1. Note the self-hosted base URL (his own domain, not api.twenty.com).
  2. Create an n8n credential of type `httpHeaderAuth`, header name
     `Authorization`, header value `Bearer {the key}`.
  3. Open that workspace's generated API docs (same Settings page) to
     confirm the exact REST path and field names for Company (or whatever
     object is used) before wiring the write node — don't guess the schema.
  This costs nothing (Twenty is open-source, self-hosted, already running).

**Nothing else is required to source.** No paid scraping service, no paid
LLM beyond the OpenAI credential already configured, no paid CRM — the whole
stack is open-source or already-owned infrastructure, matching the
"customers must see ease and low cost" principle this business runs on.

---

## 8. The workflow to build, step by step

Build this in the `Leads` folder (`BC3nXkEZIRMIxzcx`). Name it **"ecoWise
Developer Leads"**.

1. **Manual Trigger** — "Run Lead Scan" (schedule trigger can be added later
   once this is proven).
2. **Google Sheets (read)** — pull all rows from `sources` where `active =
   TRUE`. One item per source.
3. **HTTP Request (Crawl4AI)** — for each source item, call the local
   Crawl4AI server (reuse the `Crawl4AI Local` credential and the same
   request shape as "Crawl4AI Business Contact Scraper") to fetch cleaned
   markdown/text for that `source_url`.
4. **Code node** — flatten the Crawl4AI response to `{source_name,
   source_url, source_type, page_text}`. Keep page_text reasonably sized
   (truncate very long pages) so the next step's token cost stays low.
5. **AI Agent (structured output)** — `@n8n/n8n-nodes-langchain.agent` with
   the existing OpenAI gpt-5-mini credential, `outputParserStructured`
   attached. System prompt: extract 0..N real organizations from the given
   page text that are solar developers, asset owners, C&I energy buyers, or
   installers in Nigeria. For each: `organization_name, developer_type` (REA
   taxonomy, §5.3), `lane`, `signal_summary` (one sentence, cite what the
   page actually says), `capacity_mentioned` (verbatim as stated, blank if
   none), `program_reference` (NEP/PBG/MST/REAN/etc., blank if none),
   `location_mentioned`, `public_email`, `public_phone`, `public_website`
   (all three blank unless literally printed on the page). Explicit
   instruction in the prompt: never invent, never guess a contact detail,
   return an empty list rather than a low-confidence guess.
6. **Code node** — per-candidate validation: drop any candidate missing
   `organization_name`, drop any with a contact field that wasn't actually
   present in `page_text` (simple substring check against the extracted
   value as a sanity guard against hallucination), attach
   `date_found = now()`.
7. **HTTP Request (Twenty CRM dedupe check)** — query Companies by name
   (confirm exact filter syntax against the live workspace docs, §6) before
   creating. `executeOnce: false` — this runs per candidate.
8. **IF** — record exists? → **true branch**: HTTP Request (Twenty CRM
   update) appends the new signal to the existing record's note. → **false
   branch**: HTTP Request (Twenty CRM create) creates the Company record
   with the fields from §6.1.
9. **Google Sheets (append)** — write the same candidate to the `leads` tab
   regardless of which branch (audit trail), including the Twenty record ID
   from whichever branch ran.
10. **Google Sheets (append)** — after all candidates from one source are
    processed, write one row to `sources_log` with `items_found` and
    `status`.

Use `splitInBatches` (batch size 1) for the per-source loop in step 3 onward,
so one slow or failing source doesn't block the others, and so each source's
`sources_log` row is accurate.

Known pitfall to avoid (see §3.4): if any step needs to create a brand-new
spreadsheet tab and write its very first row in the same run, use the raw
HTTP Sheets API pattern for that first write, not the native node's
`defineBelow` append.

---

## 9. Guardrails (apply throughout, not just at the end)

- Never invent a lead count, a capacity figure, or "this works" without a
  real test run. If Twenty's exact field/endpoint names aren't confirmed yet,
  say so and stop before the write step, rather than guessing a schema.
- No private contact details ever, only what's already published on the
  exact page being read.
- Keep the Google Sheet as an append-only audit trail, not a second source of
  truth — Twenty is canonical. If they ever disagree, Twenty wins.
- Every external-facing string (a Note written into Twenty, a draft message)
  follows the ecoWise brand and plain-human-voice rules in §1 — no em
  dashes, no AI-sounding filler, no renaming Vectar/ecoWise.
- This system never sends an email, DM, or message on its own. It only
  prepares candidates for Ayodele to personally reach out to.
