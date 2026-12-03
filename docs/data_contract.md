# Sheets → Twenty data contract

Sheets is the working system of record until lead quality is accepted.
Every channel (crawl, research, maps later) writes the same columns.

## `config` tab

Key/value filters. City is ignored unless `country` is set.

| key | default | meaning |
|---|---|---|
| country | Nigeria | Required geo gate. Blank = reject all geo-filtered writes |
| region_or_state | (blank) | Optional; e.g. FCT, Lagos |
| city | (blank) | Optional; e.g. Abuja. Requires country |
| min_capacity_kwp | 10 | Knowledge-base floor (co-location can group under 10) |
| max_capacity_kwp | 15000 | Knowledge-base ceiling (15 MWp) |
| lanes | developer,asset_owner,c_and_i,installer | Allowed lanes |
| research_max_candidates | 8 | Cap per research run |
| require_public_email | FALSE | If TRUE, drop candidates with no public email |
| email_verification_enabled | FALSE | Sender respects this when TRUE |
| draft_from_name | ecoWise by Vectar | Display name for drafts |
| draft_reply_to | support@vectar.io | Reply target for drafts |

## `leads` columns

Legacy columns (A–P) stay for the existing crawl workflow. Columns Q–AK are
the Twenty-ready contract. Writers should fill both where possible.

Live sheet headers (2026-12-03): A–AH legacy + CRM staging, then
`linkedin_url` (AI), `instagram_username` (AJ), `x_username` (AK).

### Live Twenty Company map (Contabo workspace)

Company object id: `35a7ce62-8a68-496d-b8c6-3db12aca156d`.
MCP `twenty_crm` has full read/write (list, create, update, delete proven).

| Sheet column | Twenty Company field | Notes |
|---|---|---|
| organization_name | `name` (TEXT) | Required |
| public_website | `domainName` (LINKS) | Domain / primary URL |
| linkedin_url | `linkedinLink` (LINKS) | Company LinkedIn |
| x_username | MCP `xUrl` when set | Prefer full `https://x.com/...` URL |
| country | `address.addressCountry` | ADDRESS composite |
| region_or_state | `address.addressState` **or** custom `state` (TEXT) | Prefer custom `state` for NG states |
| city | `address.addressCity` | |
| capacity_kwp | `estimatedCapacityKwp` (NUMBER) | Parse number only |
| source_url | `sourceUrl` (LINKS) | Required public source |
| lane / developer_type | `leadSegment` (SELECT) | Map below |
| twenty_company_id | Company `id` | Write back after create |
| signal_summary / notes / drafts | Note on Company (`create_note`) | Do not invent CRM customs for these yet |
| public_email / public_phone | Person record later | Company has no email/phone fields |
| instagram_username | (sheet only for now) | No Instagram field on Company |
| outreach_status / email_status / approved_to_send | Sheet gate until sender/CRM sync | Keep on Sheets |

`leadSegment` enum values used by ecoWise (exact):

| Sheet `lane` | `leadSegment` |
|---|---|
| developer | `SOLAR_DEVELOPERS` |
| c_and_i / C&I | `C_I_OWNERS` |
| asset_owner | `ASSET_OWNERS` |
| installer | `INSTALLER` |

Do **not** map ecoWise leads to `AUTOMATION_PROSPECT` (leftover from another Vectar line). Prefer deleting that option in Twenty Settings → Data model → Company → Lead Segment. Until deleted, sync workflows never write it.

Social fields: capture only when literally public on the source page.
Research and Maps writers may fill AI–AK when found; otherwise leave blank.

## When Twenty CRM gets written

Sheets is the working store. Twenty is empty until a human approves a row.

1. Research / Maps / crawl **append** to `leads` only (`twenty_company_id` blank).
2. Ayodele sets `review_status=Approved` on rows that pass quality review.
3. Run inactive workflow **ecoWise CRM Sync Approved** (`nEfvYI9tLpAj1cfZ`).
   It creates a Company in Twenty and writes back `twenty_company_id`.
4. Draft Outreach / Sender stay separate. CRM write is **not** tied to send.

Requires `config.twenty_base_url` (Contabo Twenty origin, no `/rest` suffix) and
credential `Twenty CRM API`. MCP `twenty_crm` already has full R/W for ad-hoc checks.

## Positioning for notes / drafts

ecoWise is carbon credits / climate finance (digital MRV) only.
`notes` and draft copy must never pitch equipment supply, manufacturing,
module sales, O&M subcontracting, or solar co-development.

## Filter rules (deterministic)

1. If `config.country` is set, candidate country must match (case-insensitive).
2. If `config.region_or_state` is set, region must match.
3. If `config.city` is set, country must already be set in config; city must match.
4. If `capacity_kwp` is parseable and outside min/max, `filter_pass=FALSE`.
5. If capacity is unknown, keep the row but set `quality_score` lower; do not invent kWp.
6. Missing `organization_name` or `source_url` → drop.

## Quality bar before Twenty migration

Do not migrate until Ayodele confirms a sample of rows are:

- real organizations (not random people)
- correct lane
- geo inside the active filter
- public contact fields only when literally sourced
- useful signal for a carbon-credit conversation
