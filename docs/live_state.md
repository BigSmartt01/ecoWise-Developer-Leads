# Live state

Pulled 2026-12-03. Snapshotted live into the repo; no repo JSON was imported over
live. Nothing was activated, scheduled, or published.

## Folder

n8n folder **Leads** `BC3nXkEZIRMIxzcx` inside **ecoWise Developer Automation**
`rEnaBrbnVg0PLna1`. Personal project `6axhe6NiXWWhDlxD`.

Every workflow below is inactive. The only triggers on the canvas are manual
triggers and (on the three utilities) webhooks whose workflows stay inactive.

## Core pipeline

| Workflow | ID | Nodes | Version |
|---|---|---|---|
| ecoWise Developer Leads | `xc2ywAuGsGgiPy0n` | 15 | `e46f7d2d-2bde-42db-9a53-d9e69f16bb68` |
| ecoWise Lead Research | `zmb74Y2JZ0hVQwMI` | 14 | `acb9cebc-d079-4f05-84c1-3c8d756dcda2` |
| ecoWise Maps Leads | `AINonShEKSPMZHJl` | 10 | `fa2ffb66-dccb-4f08-a043-6cb4700a734a` |
| ecoWise Website Finder | `5H7pHyoUJr3mjVc1` | 17 | `b0da268d-c196-49c5-aefb-c8011586f09e` |
| ecoWise Crawl4AI Enrich | `3KYjBPAVPY5pvQ3f` | 11 | `60a9dae7-4227-4b02-9368-9629c97e416a` |
| ecoWise Draft Outreach | `lZO2wvNWYDfYmglg` | 10 | `e9a777da-c500-458f-9ebb-27e14302c296` |
| ecoWise Outreach Sender | `QYQXdFKp4X1vGOyL` | 17 | `1ac4a4a1-0f6f-4b75-818b-8a9d154006c6` |
| ecoWise CRM Sync Approved | `nEfvYI9tLpAj1cfZ` | 11 | `a8e5988d-41cb-4247-a95a-122cf2ad77e5` |

## Utilities (inactive)

| Workflow | ID | Nodes | Purpose |
|---|---|---|---|
| ecoWise Test Runner | `LAl1RQzlRBTaVRwr` | 3 | POST `/webhook/ecowise-run` with `{workflowId}` to run a manual-trigger workflow |
| ecoWise Config Setter | `zsdBLuE2V87p8q85` | 3 | POST `/webhook/ecowise-config` with `{key,value}` to upsert one config row |
| ecoWise Lead Field Setter | `1qPc56VXH0Cviy5V` | 5 | POST `/webhook/ecowise-lead-field` with `{lead_id,field,value}` to set one cell |

Keep or archive these three is still an open question for Ayodele.

## ecoWise Developer Leads (15 nodes)

Run Lead Scan (manual) → Read Sources (HTTP, `sources!A1:E100`) → Build Active
Source List → Loop Sources (batch 1) → Crawl4AI Fetch → Flatten Crawl Result →
Has Page Text → Extract Developer Signals (Anthropic) → Validate & Build
Candidate Rows → Is Real Candidate → Append Leads Row, else Append Sources Log
Row B. Crawl failures exit from Has Page Text to Append Sources Log Row A. All
three write branches return to Loop Sources; done → Scan Complete.

- `Claude Haiku Extractor Model`: `claude-haiku-4-5` (undated alias),
  `maxTokensToSample` 1400, `temperature` 0.2, credential `Anthropic account`.
  The dated id broke the structured output parser, so the undated alias is the
  live value.
- `Append Leads Row`: `autoMapInputData`, `useAppend: true`,
  `handlingExtraData: ignoreIt`, appends only. It never updates.
- Groups: Setup & Config, Crawl & Flatten.
- No Twenty nodes in this workflow. CRM writes happen only in CRM Sync Approved.

## ecoWise CRM Sync Approved (11 nodes)

Sync Approved To Twenty (manual) → Read Config → Read Leads → Select Approved
Missing CRM → Has CRM Candidates? → Loop CRM Rows (batch 1) → Create Company
Twenty → Attach Twenty Id → Write twenty_company_id → loop; done → CRM Sync
Complete. False branch → Log CRM Empty.

Selection rule: `review_status=Approved` **or** `approved_to_send=TRUE`, with a
blank `twenty_company_id`. `crm_sync_enabled=FALSE` short-circuits to an empty
log row.

`Create Company Twenty` body, as live:

```
name, domainName{primaryLinkUrl}, linkedinLink{primaryLinkUrl},
address{addressCity, addressState, addressCountry}, leadSegment,
estimatedCapacityKwp, sourceUrl{primaryLinkUrl}
```

Fix 7c is applied: the Address composite is the single source of truth for
city/state/country. The standalone `state:` key is gone from the body. The custom
Twenty `State` field is **not** deleted; that is an irreversible change in the
Twenty UI and needs Ayodele's explicit go-ahead.

`Write twenty_company_id` matches on `["lead_id"]`, so a repeat sync updates the
existing row instead of appending.

Proven on execution 420: company `a383f3f6-2d74-497e-923f-c5fcfd9e8255`
(Central Electricals International Ltd), `lead_id` `cr_19n8n4v` written back to
row 2, no duplicate row.

## ecoWise Website Finder (17 nodes)

Run Website Finder → Read Config → Read Leads → Select Leads Needing Website →
Has Website Candidates? → Loop Finder Rows (batch 1) → Google Places Find Website
→ Pick Best Website Candidate → Needs Exa Fallback? → Exa Website Search → Pick
Exa Website → Upsert Exa Website, or Upsert Places Website → loop; done →
Summarize Finder Run → Log Finder Success → Finder Complete.

Both upserts match on `["organization_name","source_url"]`. Places credential
`GooglePlaces`, Exa credential `Exa AI APIKey`.

## ecoWise Lead Research (14 nodes)

Run Lead Research → Read Config → ReadExistingLeads → Build Research Queries →
Exa Search → Flatten Exa Results → Extract Leads (Heuristic) → Validate And
Filter Leads → Has Candidates? → Append Research Leads → Log Research Success,
or Log Research Empty. The `Classifier Model` Anthropic node stays on the canvas
wired to `Classify ICP Candidates`, but classification is the deterministic
heuristic extractor; the LLM path is not used while the gateway returns
thinking-only output.

## ecoWise Maps Leads (10 nodes)

Run Maps Leads → Read Config → ReadExistingLeads → Build Places Query → Google
Places Text Search → Normalize Places Results → Has Maps Candidates? → Append
Maps Leads → Log Maps Success, or Log Maps Empty. Places API (New), header
credential `GooglePlaces`.

## ecoWise Crawl4AI Enrich (11 nodes)

Run Crawl4AI Enrich → Read Config → Read Leads → Select Leads Needing Enrichment
→ Has Enrichment Candidates? → Loop Enrich Rows (batch 1) → Crawl4AI Deep Fetch
→ Extract Contacts From Crawl → Upsert Enriched Lead → loop; done → Enrichment
Complete. `Upsert Enriched Lead` matches `["lead_id"]`. Only rows with a real own
website are eligible. Fills blanks only, never overwrites.

## ecoWise Draft Outreach (10 nodes)

Draft Outreach → Read Config → Read Leads → Select Rows Needing Draft → Loop
Draft Rows (batch 1) → Write Personalized Draft (Claude) → Attach Draft Fields →
Upsert Draft On Lead → loop; done → Drafts Complete. Upsert matches
`["lead_id"]`. `Draft Model` is `claude-haiku-4-5-20251001`.
`approved_to_send=TRUE` does not block drafting; approval gates sending only.

Known copy bug: the hook paragraph renders as "Saw Signed a 15-year PPA…" when
the signal summary already starts with a verb. Tracked, not fixed.

## ecoWise Outreach Sender (17 nodes)

Send Approved Outreach → Read Config → Read Leads For Send → Select Approved
Unsent → Loop Approved → Any Approved? → Needs QEV Verify? → QEV → Map QEV
Result → Write Email Status → Email OK After Verify? → Send After Verify → Mark
Sent After Verify, or the skip-verify path Send Skip Verify → Mark Sent Skip
Verify. All three sheet nodes match `["lead_id"]`.

`config.sender_enabled=FALSE`. Nothing sends. Flipping it is Ayodele's decision
alone.

## Config tab (live values, read in execution 420)

| key | value |
|---|---|
| country | Nigeria |
| region_or_state / city | blank |
| min_capacity_kwp / max_capacity_kwp | 10 / 15000 |
| lanes | developer,asset_owner,c_and_i,installer |
| min_quality_score | 60 |
| research_max_candidates | 8 |
| require_public_email | FALSE |
| email_verification_enabled | FALSE |
| enrich_enabled / enrich_max_rows | TRUE / 5 |
| website_finder_enabled / website_finder_max_rows | TRUE / 10 |
| draft_enabled / draft_max_rows | TRUE / 5 (restored 2026-12-03) |
| sender_enabled | **FALSE** |
| crm_sync_enabled | TRUE |
| crm_sync_on_approve | TRUE |
| twenty_base_url | `https://crm.62.171.144.94.sslip.io` |
| draft_from_name / draft_reply_to | ecoWise by Vectar / support@vectar.io |

Config is 30 rows.

## Sheets

Workbook **ecoWise Developer Leads**
`1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4`.

Tabs: `sources`, `leads`, `sources_log`, `config`.

`sources`: 8 active rows, rows 2 through 9.

`leads`: 37 columns, A through AK. Identity and CRM columns:

| Column | Field |
|---|---|
| A | date_found |
| B–E | source_name, source_type, source_url, organization_name |
| F–K | developer_type, lane, signal_summary, capacity_mentioned, program_reference, location_mentioned |
| L–O | public_email, public_phone, public_website, review_status |
| P–X | outreach_status, notes, research_brief, quality_score, filter_pass, city, region_or_state, country, capacity_kwp |
| Y–AF | lead_id, draft_subject, draft_body_text, draft_body_html, sent_at, approved_to_send, email_status, email_checked_at |
| AG–AK | source_channel, twenty_company_id, linkedin_url, instagram_username, x_username |

`sources_log`: date_run, source_name, source_url, items_found, status, notes.

No lead rows are exported into git.

## Credentials in use (bound by id, never duplicated)

| Credential | ID | Nodes |
|---|---|---|
| Google Sheets account | `vBYGqwZZrVR1UbAV` | every Sheet read/write |
| Crawl4AI Local | `bkSBEM4xFQf24Qec` | Crawl4AI Fetch, Crawl4AI Deep Fetch |
| Anthropic account | `1WBOjMOSl8hMQ6Zx` | Claude Haiku Extractor Model, Draft Model, Classifier Model |
| Exa AI APIKey | `j0BIxHVuttck7LAh` | Exa Search, Exa Website Search |
| GooglePlaces | `pXD8JTDpxSZXqfft` | Places Text Search, Google Places Find Website |
| Twenty CRM API | `zMCNlLildQRM8QYc` | Create Company Twenty |
| QuickEmailVerification API Key | `2FY02tyvOvdjXZxk` | QuickEmailVerification |
| Gmail account | `U5DD9YbGCER7pVwP` | Send After Verify, Send Skip Verify |

## Twenty

Base URL `https://crm.62.171.144.94.sslip.io`. Company object
`35a7ce62-8a68-496d-b8c6-3db12aca156d`.

Live Company fields: Address, Annual Revenue, Created by, Creation date, Deleted
at, Domain Name, Estimated Capacity kWp, Last update, Lead segment, LinkedIn,
Name, Source URL, Updated by.

The custom `State` field was deleted on 2026-12-04 (Fix 7c). State lives only in
the address composite as `address.addressState`.

Lead segment values written: `SOLAR_DEVELOPERS`, `ASSET_OWNERS`, `C_I_OWNERS`,
`INSTALLER`. `AUTOMATION_PROSPECT` is never written.

People sync (Fix 8) is **live** in `ecoWise CRM Sync Approved` as of 2026-12-04.
When an Approved lead has a `twenty_company_id` but no `twenty_person_id`, the
workflow POSTs `/rest/people` with `lastName: "<organization_name> (auto)"`, the
lead's public email/phone when valid, `companyId`, and `outreachStatus: NEW`, then
writes the returned id to `leads!AL`. Leads missing both ids still create the
company first and the person straight after. Company and person POSTs are set to
`continueRegularOutput`, so a Twenty rejection (e.g. the duplicate-company unique
constraint) is tagged into `notes` and the loop keeps going.

## Drive

Parent **ecoWise Developers Automation** `1vhZYWPGPv1JqoTz0Bi398cMFHQdbNAZl`.

| Child | ID | Status |
|---|---|---|
| ecoWise Developer Leads | `1yDofXeXUYb1APyhLfjH5rwM7MN4xYqGy` | this project |
| ecoWise Developer Onboarding | `1IQ10kb9QGjXdy5-5rpalSVt7sWYwiOE0` | do not touch |

## Archived

`3HxTA7VlZ7zcUN00`, `drShDS1ZVgUkHtih` (earlier Website Finder scaffolds),
`1YyoJS2FAwcjM8wT` (Perplexity research), `GEYU2oVoV0yIO3fZ` (prior sender).
