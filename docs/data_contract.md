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

Legacy columns (A–P) stay for the existing crawl workflow. New columns
(Q+) are the Twenty-ready contract. Writers should fill both where possible.

| Sheet column | Twenty Company field (planned) |
|---|---|
| lead_id | externalId / custom Lead Id |
| organization_name | name |
| lane | Lane |
| developer_type | Developer Type |
| country | address.country / Country |
| region_or_state | address.state / Region |
| city | address.city |
| capacity_kwp | Capacity kWp (number) |
| capacity_mentioned | Capacity Mentioned (text) |
| program_reference | Program Reference |
| location_mentioned | Location Mentioned |
| public_email | domainName / People email later |
| public_phone | Phone |
| public_website | domainName / LinkedIn URL |
| source_url | Source URL |
| source_channel | Source Channel |
| signal_summary | Signal Summary |
| review_status | Review Status |
| outreach_status | Outreach Status |
| email_status | Email Status |
| draft_subject / draft_body_* | Note on Company |
| approved_to_send | custom flag before sender |
| twenty_company_id | Twenty record id after migration |
| linkedin_url | LinkedIn URL (planned column) |
| instagram_username | Instagram handle (planned column) |
| x_username | X / Twitter handle (planned column) |

Social fields: capture only when literally public on the source page.
Until dedicated sheet columns exist, research may append them onto `notes`.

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
