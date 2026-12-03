# Config reference

All settings live on the `config` tab (`key` / `value` / `notes`). Boolean cells are
dropdowns; edit the value and re-run the relevant workflow.

## Targeting and audience

| Key | Purpose |
|---|---|
| `country`, `region_or_state`, `city` | Geography. City requires country. `{place}` = city, region, country. |
| `min_capacity_kwp`, `max_capacity_kwp` | Capacity band used for scoring and query templates. |
| `lanes` | Comma-separated allowed lanes: `developer,asset_owner,c_and_i,installer`. |
| `audience_description` | Plain-language ICP injected into the research input. Change this to reuse the engine for another audience. |
| `client_positioning` | What the client sells and what must never be pitched. Injected into research input and reflected in draft guardrails. |
| `research_topic` | Topic word for the built-in query banks (default `solar`). |

## Research and Maps

| Key | Purpose |
|---|---|
| `research_query_template` | Exa query text. Placeholders: `{country}` `{region_or_state}` `{city}` `{place}` `{min_capacity_kwp}` `{max_capacity_kwp}` `{brands}` `{topic}` `{audience}` `{positioning}`. |
| `research_exa_queries` | Optional semicolon-separated Exa strings; overrides the rotating banks. |
| `research_brand_seeds` | Brands the research pass must try to surface. |
| `research_max_candidates` | Max orgs appended per research run. |
| `maps_query_template` | Google Places text query. Placeholders: `{country}` `{region_or_state}` `{city}` `{place}`. |
| `maps_query_extra` | Extra OR terms appended to the Maps query. |
| `min_quality_score` | Research rows below this score get `filter_pass=FALSE` for review. |

## Channels and limits

| Key | Default | Purpose |
|---|---|---|
| `enrich_enabled` | TRUE | Run Crawl4AI enrichment. |
| `enrich_max_rows` | 5 | Max leads enriched per run (1-25). |
| `draft_enabled` | TRUE | Generate outreach drafts. |
| `draft_max_rows` | 5 | Max drafts per run (1-25). |
| `sender_enabled` | FALSE | Master switch for the sender. Nothing sends while FALSE. |
| `crm_sync_enabled` | TRUE | Sync approved leads to Twenty. |

## Output and delivery

| Key | Purpose |
|---|---|
| `require_public_email` | TRUE drops research rows without a public email. |
| `email_verification_enabled` | TRUE makes the sender verify addresses before sending. |
| `draft_from_name`, `draft_reply_to` | Draft identity. |
| `twenty_base_url` | Twenty origin only (no `/rest`). |
| `crm_sync_on_approve` | Reminder flag: run CRM sync after setting `review_status=Approved`. |

## Leads tab dropdowns

| Column | Values |
|---|---|
| `lane` | developer, asset_owner, c_and_i, installer, other |
| `outreach_status` | Not contacted, Draft ready, Approved, Contacted, Sent, Bounced |
| `source_channel` | research, maps, crawl, manual |
| `email_status` | unverified, valid, invalid, catch_all_ok, unknown |
| `review_status` | New, Approved, Rejected, Needs review |
| `filter_pass`, `approved_to_send` | TRUE / FALSE |
