# Workflow architecture

Live graph of **ecoWise Developer Leads** as pulled on 2026-12-02.
Inactive. Manual trigger only.

## Flow

`Run Lead Scan` fans out to `Read Sources` and `Twenty Config`.

`Read Sources` calls the Sheets values API for `sources!A1:E100`, then
`Build Active Source List` keeps `active=TRUE` and an http(s) `source_url`.
That list enters `Loop Sources`.

Each batch:

1. `Crawl4AI Fetch` POSTs the URL to `http://crawl4ai:11235/crawl`.
2. `Flatten Crawl Result` returns page text with `crawl_status=ok`, or a
   failure string.
3. `Has Page Text` true goes to `Extract Developer Signals`. False appends
   `Append Sources Log Row A` with the crawl status, then returns to the loop.
4. The extractor uses `Claude Haiku Extractor Model` as its language model.
5. `Validate & Build Candidate Rows` requires an organization name. Email,
   phone, and website survive only when the exact string is in the page text.
   An empty extract returns one `_no_candidates` item.
6. `Is Real Candidate` true goes to `Twenty Configured`. False appends
   `Append Sources Log Row B` with status `ok_no_candidates`.
7. `Twenty Configured` is true only when `twentyBaseUrl` is non-empty. True
   calls `Create Company (Twenty)`, then `Append Leads Row`. False appends
   the lead row and skips Twenty. Today the URL is empty, so only the Sheet
   append would run.
8. Sheet appends return to `Loop Sources`.

When the loop finishes, `Scan Complete` sets `done=true`.

## Groups

See `docs/node_groups.md`. The extractor, the IF branches, and the Sheet
writes sit outside groups because AI connections and multi-output branches
cannot live inside one n8n group.

## What this workflow does not do

- It does not send outreach.
- It does not read the Onboarding folder.
- It does not read the Tracker, the standalone Sources file, or the
  standalone Sources Log file.
- `items_found` on both log appends is hardcoded to `0` even when leads
  were written. That is a live gap, listed in `docs/improvements.md`.
