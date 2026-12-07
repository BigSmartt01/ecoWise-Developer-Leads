# ecoWise Developer Leads: Config Reference (v2)

All runtime controls live in the `config` tab of Google Sheets (`1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4`).

| Key | Default | Effect |
|---|---|---|
| `country` | `Nigeria` | Required country geo gate |
| `region_or_state` | *(blank)* | Optional state filter |
| `city` | *(blank)* | Optional city filter |
| `min_capacity_kwp` | `10` | Lower kWp bound (GS23750 eligibility) |
| `max_capacity_kwp` | `15000` | Upper kWp bound (15 MWp) |
| `lanes` | `developer,asset_owner,c_and_i,installer` | Allowed lead lanes |
| `min_quality_score` | `60` | Minimum post-penalty score for `filter_pass=TRUE` |
| `crawl_enabled` | `TRUE` | Kill switch for `ecoWise Developer Leads` |
| `crawl_max_index_links` | `4` | Max fresh article links per index page |
| `research_enabled` | `TRUE` | Kill switch for `ecoWise Lead Research` |
| `research_max_candidates` | `10` | Max Exa candidates written per run |
| `research_brand_seeds` | *(15 Tier-1 Nigerian developers)* | Seed list for rotating semantic queries |
| `maps_enabled` | `FALSE` | Kill switch for `ecoWise Maps Leads` (off by default to protect list quality) |
| `maps_max_candidates` | `8` | Max commercial solar EPCs per Maps run |
| `maps_states_rotation` | `Lagos,FCT,Ogun,Rivers,Oyo,Kano,Enugu,Kaduna,Anambra,Delta` | Rotating state queue for Google Places |
| `website_finder_enabled` | `TRUE` | Kill switch for `ecoWise Website Finder` |
| `website_finder_max_rows` | `10` | Max leads resolved per run |
| `enrich_enabled` | `TRUE` | Kill switch for `ecoWise Crawl4AI Enrich` |
| `enrich_max_rows` | `8` | Max websites crawled per run |
| `enrich_recheck_days` | `30` | Cooldown days before re-crawling an already-enriched lead (prevents queue starvation) |
| `draft_enabled` | `TRUE` | Kill switch for `ecoWise Draft Outreach` |
| `draft_max_rows` | `8` | Max 3-touch sequences drafted per run |
| `draft_from_name` | `Ayodele` | Sender sign-off name |
| `draft_reply_to` | `support@vectar.io` | Reply-to metadata |
| `crm_sync_enabled` | `TRUE` | Kill switch for `ecoWise CRM Sync Approved` |
| `crm_sync_create_placeholder_person` | `FALSE` | Prevents creating fake `(auto)` people when no named contact exists |
| `twenty_base_url` | `https://crm.62.171.144.94.sslip.io` | Twenty CRM REST base URL |
| `sender_enabled` | `FALSE` | Master kill switch for `ecoWise Outreach Sender` (keep FALSE until warmed mailbox is connected) |
| `email_verification_enabled` | `TRUE` | Requires QuickEmailVerification pass before sending |
| `allow_catch_all_send` | `FALSE` | Blocks `catch_all_risky` domains by default |
| `allow_role_inbox_send` | `FALSE` | Blocks `info@`, `sales@`, `complaints@`, etc. by default to protect sender reputation |
| `send_daily_cap` | `15` | Hard ceiling on outbound emails per day |
| `followup_delay_days_2` | `4` | Days between Touch 1 and Touch 2 |
| `followup_delay_days_3` | `5` | Days between Touch 2 and Touch 3 |
| `require_public_email` | `FALSE` | When `TRUE`, skips leads without an email during discovery/drafting |
| `sender_cc_emails` | `smart.ayodele@vectar.io` | CC on every outbound email. Semicolon-separated list. Blank = no CC. Recipient is auto-removed from CC |
| `email_logo_url` | ecoWise logo raw URL | Logo in the HTML signature (`docs/assets/ecoWise_by_Vectar.png`). Blank = text-only signature |

| `booking_url` | *(blank)* | Cal.com or Calendly URL for Programs Team 20-min calls (auto-prefills prospect email & site notes). Blank falls back to prefilled scheduling reply |
