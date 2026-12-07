# ecoWise Developer Leads: Data Contract (v2, 50 Columns)

Workbook: **ecoWise Developer Leads** (`1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4`)

## `leads` Tab (`A:AX`, 50 Columns, Zero Duplicates)

| Col | Column Name | Type / Values | Owner |
|---|---|---|---|
| A | `lead_id` | Stable unique key (`crawl_*`, `ex_*`, `maps_*`) | Discovery |
| B | `date_found` | ISO date/timestamp | Discovery |
| C | `account_tier` | `Tier 1`, `Tier 2`, `Tier 3` | Discovery |
| D | `organization_name` | Private-sector company name only | Discovery |
| E | `lane` | `developer`, `asset_owner`, `c_and_i`, `installer` | Discovery |
| F | `developer_type` | Descriptive subtype | Discovery |
| G | `segment` | `A` (isolated mini-grid), `B` (interconnected mini-grid or C&I), `C` (EPC/installer) | Discovery / Draft |
| H | `country` | Default `Nigeria` | Discovery |
| I | `region_or_state` | State name | Discovery |
| J | `city` | City name | Discovery |
| K | `location_mentioned` | Verbatim location phrase | Discovery |
| L | `capacity_kwp` | Numeric kWp (10 to 15000 gate when present) | Discovery |
| M | `capacity_mentioned` | Verbatim capacity phrase | Discovery |
| N | `program_reference` | e.g. `NEP-AfDB`, `DARES`, `PBG` | Discovery |
| O | `signal_summary` | One factual sentence (no em-dashes) | Discovery |
| P | `source_channel` | `crawl`, `research`, `maps` | Discovery |
| Q | `source_name` | Source label | Discovery |
| R | `source_type` | Source category | Discovery |
| S | `source_url` | Real public URL | Discovery |
| T | `public_website` | Clean `https://` company domain (no socials/gov/edu) | Discovery / Website Finder |
| U | `contact_first_name` | Literal named decision-maker first name | Discovery / Enrich |
| V | `contact_last_name` | Literal named decision-maker last name | Discovery / Enrich |
| W | `contact_role` | Literal title (CEO, MD, Founder, Head of Projects, etc.) | Discovery / Enrich |
| X | `contact_linkedin_url` | Personal `linkedin.com/in/...` URL if literally found | Enrich |
| Y | `public_email` | Lowercase public email | Discovery / Enrich |
| Z | `email_type` | `direct`, `role` | Discovery / Enrich |
| AA | `email_status` | `unchecked`, `unverified`, `valid`, `catch_all_risky`, `invalid`, `unknown` | Enrich / Sender |
| AB | `email_checked_at` | ISO timestamp of QEV verification | Sender |
| AC | `public_phone` | Strict E.164 Nigerian phone prefixed with `'` (`'+234...`) | Discovery / Enrich |
| AD | `linkedin_url` | Company `linkedin.com/company/...` URL | Website Finder / Enrich |
| AE | `instagram_username` | Clean `@handle` (theme links blocked) | Enrich |
| AF | `x_username` | Clean `@handle` (theme links blocked) | Enrich |
| AG | `quality_score` | Integer 0-100 (computed before `filter_pass`) | Discovery |
| AH | `filter_pass` | `TRUE` / `FALSE` | Discovery |
| AI | `review_status` | `New`, `Approved`, `Rejected`, `Hold` | Human |
| AJ | `website_status` | `pending`, `found`, `not_found` | Discovery / Website Finder |
| AK | `enriched_at` | ISO timestamp of last Crawl4AI enrichment (anti-starvation) | Enrich |
| AL | `outreach_status` | `New`, `Draft ready`, `Touch 1 Sent`, `Touch 2 Sent`, `Touch 3 Sent`, `Replied`, `Bounced`, `Do Not Contact` | Draft / Sender / Human |
| AM | `approved_to_send` | `FALSE` (default) / `TRUE` (human sign-off for Touch 1) | Human / Sender |
| AN | `touch_count` | `0`, `1`, `2`, `3` | Sender |
| AO | `last_sent_at` | ISO timestamp of most recent send | Sender |
| AP | `next_followup_at` | ISO timestamp when next touch is eligible | Sender |
| AQ | `draft_subject` | 2-5 lowercase words (no `Re:`, no hype) | Draft |
| AR | `draft_body_text` | Plain-text Touch 1 (75-115 words) | Draft |
| AS | `draft_followup_2` | Plain-text Day +4 virtual API bump | Draft |
| AT | `draft_followup_3` | Plain-text Day +9 breakup | Draft |
| AU | `twenty_company_id` | Twenty CRM Company UUID | CRM Sync |
| AV | `twenty_person_id` | Twenty CRM Person UUID (named people only by default) | CRM Sync |
| AW | `company_about` | One factual sentence describing company solar focus | Enrich |
| AX | `notes` | Human notes only (automation does not append status spam) | Human |

## Supporting Tabs

- **`sources` (`A:F`):** `source_name`, `source_url`, `source_type`, `crawl_mode` (`article` | `index`), `active`, `notes`
- **`sources_log` (`A:G`):** `date_run`, `workflow`, `source_name`, `source_url`, `items_found`, `status`, `notes`
- **`suppression` (`A:E`):** `entry_key`, `entry_type` (`domain` | `email`), `reason`, `added_at`, `notes`
- **`config` (`A:C`):** `key`, `value`, `notes` (38 control keys)

## Twenty CRM Mapping

- **Company:** `name`, `domainName.primaryLinkUrl`, `address` (`addressCity`, `addressState`, `addressCountry`), `linkedinLink.primaryLinkUrl`, `estimatedCapacityKwp`, `sourceUrl.primaryLinkUrl`, `leadSegment` (`SOLAR_DEVELOPERS`, `C_I_OWNERS`, `ASSET_OWNERS`, `INSTALLER`).
- **Person (only when named unless `crm_sync_create_placeholder_person=TRUE`):** `name` (`firstName`, `lastName`), `jobTitle`, `emails.primaryEmail`, `phones` (`primaryPhoneCallingCode: '+234'`, `primaryPhoneCountryCode: 'NG'`, `primaryPhoneNumber`), `linkedinLink.primaryLinkUrl`, `companyId`.
