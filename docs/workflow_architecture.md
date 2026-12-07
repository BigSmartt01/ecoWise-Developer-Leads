# Workflow architecture

Live 8-workflow pipeline on Contabo n8n (folder **Leads** `BC3nXkEZIRMIxzcx`), synced from live truth on 2026-12-07.

All 8 core workflows are currently **active** with both a manual trigger and a daily Schedule Trigger. Three inactive utility webhooks sit in the **Testing** subfolder (`ge5d430gdRUDo1GS`).

## End-to-end daily pipeline (live topology)

1. **Discovery Stage (3 parallel channels appending to `leads`)**
   - **`ecoWise Developer Leads` (`xc2ywAuGsGgiPy0n`, cron `0 0 6 * * *` -> 06:00:00 WAT):**
     Reads `leads` for dedup, reads `sources!A1:E100`, loops 8 active URLs one by one via local Crawl4AI (`http://crawl4ai:11235/crawl`), cleans boilerplate, runs `informationExtractor` (`claude-haiku-4-5`), validates literal contact fields, dedupes against `organization_name|source_url`, and appends new rows to `leads` (or logs empty/failed runs to `sources_log`). Does not read `config`.
   - **`ecoWise Lead Research` (`zmb74Y2JZ0hVQwMI`, cron `15 0 6 * * *` -> 06:00:15 WAT, intended 06:15):**
     Reads `config` and `leads`, selects 1 of 4 daily rotating query banks, sends one `OR`-joined Exa search (`numResults: 15`), slices to top 6, extracts candidates via deterministic JS heuristics (`Extract Leads (Heuristic)`; LLM classifier nodes are disabled on canvas), applies ICP/geo/gov/dedup filters, appends to `leads`, and logs to `sources_log`.
   - **`ecoWise Maps Leads` (`AINonShEKSPMZHJl`, cron `30 0 6 * * *` -> 06:00:30 WAT, intended 06:30):**
     Reads `config` and `leads`, runs Google Places Text Search (New) with `maps_query_template`, cleans SEO business names, dedupes by `place_id` / `organization_name` / `domain`, appends installer rows to `leads`, and logs to `sources_log`.

2. **Enrichment Stage (2 workflows updating `leads` in place)**
   - **`ecoWise Website Finder` (`5H7pHyoUJr3mjVc1`, cron `0 0 7 * * *` -> 07:00:00 WAT):**
     Selects up to `website_finder_max_rows` (10) rows with blank `public_website`, queries Google Places then falls back to Exa Search, accepts a domain if >=1 org-name token matches the host, and upserts `public_website` + `notes` back to `leads` (currently matching on `organization_name` + `source_url`).
   - **`ecoWise Crawl4AI Enrich` (`3KYjBPAVPY5pvQ3f`, cron `30 0 7 * * *` -> 07:00:30 WAT, intended 07:30):**
     Selects up to `enrich_max_rows` (5) rows with a company domain and any missing field (`email`, `phone`, `linkedin`, `instagram`, `x`), deep-crawls up to 8 paths (`/contact`, `/about`, etc.) via Crawl4AI, regex-extracts missing fields + `about=` + `address_found=`, and upserts back by `lead_id`.

3. **Drafting Stage**
   - **`ecoWise Draft Outreach` (`lZO2wvNWYDfYmglg`, cron `0 0 8 * * *` -> 08:00:00 WAT):**
     Selects up to `draft_max_rows` (5) unsent rows with a `public_email` and blank `draft_subject`, calls `Write Personalized Draft` (`@n8n/n8n-nodes-langchain.agent` v3.1 + `claude-haiku-4-5-20251001`) to emit JSON merge fields, injects them into hardcoded segment HTML/text shells in `Attach Draft Fields`, and upserts back by `lead_id`. Never sends.

4. **Human Gate -> CRM Sync & Outbound Send**
   - **`ecoWise CRM Sync Approved` (`nEfvYI9tLpAj1cfZ`, cron `0 0 9 * * *` -> 09:00:00 WAT):**
     Selects rows where `review_status=Approved` or `approved_to_send=TRUE` and `twenty_company_id` or `twenty_person_id` is blank. POSTs `/rest/companies` (if needed) and `/rest/people` (auto placeholder person) to Twenty CRM (`config.twenty_base_url`) and writes back IDs via `defineBelow` matched on `lead_id`.
   - **`ecoWise Outreach Sender` (`QYQXdFKp4X1vGOyL`, cron `30 0 9 * * *` -> 09:00:30 WAT, intended 09:30):**
     Checks `config.sender_enabled=TRUE`, selects up to 10 unsent `approved_to_send=TRUE` rows with drafts, optionally verifies via QuickEmailVerification (`config.email_verification_enabled`), sends HTML email via Gmail OAuth2, and marks the row `Sent`.

## Known architectural issues (as of 2026-12-07 audit)

- **Cron field bug:** 4 workflows put minutes in the 6-field cron seconds slot (`15 0 6`, `30 0 6`, `30 0 7`, `30 0 9`), causing discovery workflows to race concurrently and Enrich to start 30 seconds after Website Finder while Finder is still running.
- **No error monitoring:** Zero workflows have `settings.errorWorkflow`, `settings.timezone`, or `retryOnFail` on Google Sheets / Exa / Places / Twenty / Gmail nodes.
- **Sender mark-sent & post-verify bugs:** Both Gmail send branches have broken `$json` references (`Send After Verify` loses lead fields after `Write Email Status`; `Mark Sent*` reads `lead_id` from Gmail's response instead of `$('Loop Approved').item.json`, risking infinite re-sends once Gmail is reconnected).
- **Enrichment queue starvation:** Rows 2-6 permanently occupy all 5 `enrich_max_rows` slots because there is no "already crawled" stop flag.
- **Sheet schema pollution:** Columns AM-AX contain 10 leaked internal columns including a duplicate `twenty_person_id` at col 47 that blanks col 38 on every read, breaking CRM Person sync idempotency.

See `docs/live_state.md` for exact IDs, versions, and live counts, and `docs/node_groups.md` for canvas group definitions.
