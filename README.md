# ecoWise Developer Leads

Finds public Nigerian solar developer, asset owner, buyer, and installer
signals from REA, NEP, and REAN pages. n8n on Contabo runs the loop,
self-hosted Crawl4AI fetches each page, an extractor drafts candidate
organizations, a Code node keeps only contact fields that appear in the page
text, and Google Sheets stores the registry, the leads, and the run log.

Company is Vectar Energy Limited. Product is ecoWise. Tagline is "Unlocking
Climate Finance".

## What it does

1. `Run Lead Scan` starts a manual run and also sets `Twenty Config`.
2. `Read Sources` loads the `sources` tab. `Build Active Source List` keeps
   rows with `active=TRUE` and an `http(s)` `source_url`.
3. `Loop Sources` walks that list one page at a time.
4. `Crawl4AI Fetch` posts the URL to local Crawl4AI. `Flatten Crawl Result`
   keeps page text or a crawl failure.
5. When the page is usable, `Extract Developer Signals` drafts named
   organizations. `Validate & Build Candidate Rows` drops empty names and
   blanks any email, phone, or website that is not literally in the page text.
6. Real candidates append to `leads`. Empty or failed pages append one row to
   `sources_log`. The loop then continues.
7. `Create Company (Twenty)` runs only when `twentyBaseUrl` is set. It is
   empty on the live canvas, so CRM writes are off.

## Live system

Four workflows in the Contabo Leads folder, all inactive. Onboarding is a
separate Drive folder and is out of scope for this repo.

| Workflow | ID | Purpose |
|---|---|---|
| ecoWise Developer Leads | `xc2ywAuGsGgiPy0n` | Crawl curated `sources` |
| ecoWise Lead Research | `1YyoJS2FAwcjM8wT` | Perplexity research → Sheets |
| ecoWise Draft Outreach | `lZO2wvNWYDfYmglg` | Personalized drafts only |
| ecoWise Outreach Sender | `GEYU2oVoV0yIO3fZ` | Send approved rows only |

Sheets is the working store (`config` + `leads` + `sources` + `sources_log`).
Twenty migration waits until lead quality is accepted.

Live version pulled on 2026-12-02: `f8eb037b-5af0-4e5d-aa6b-ff83e2e09f8d`.
n8n folder `ecoWise Developer Automation` (`BC3nXkEZIRMIxzcx`).

The canvas is the runtime source of truth. `workflows/` is a review snapshot
pulled from that canvas. Do not import the JSON back over live unless Ayodele
asks.

Read `docs/live_state.md` before editing.

## Project files

- `AGENTS.md` — conventions and hard constraints
- `claude.md` — working log
- `grok.md` — short implementer status
- `prompt.txt` — standing inbox
- `docs/changelog.md` — dated record
- `docs/live_state.md` — sheet, sources, and canvas facts
- `docs/workflow_architecture.md` — the live graph
- `docs/node_groups.md` — groups to re-apply after an approved re-import
- `docs/improvements.md` — open gaps
- `workflows/ecoWise Developer Leads.json` — sanitized live snapshot
- `scripts/snapshot_live.js` — refreshes that snapshot from a details dump

This repo does not use the four-agent `.claude/` pipeline. One agent works
the phase, then the snapshot is committed.

## Working safely

1. Pull live and compare it with `workflows/` before editing.
2. Keep the workflow inactive unless launch approval is explicit.
3. Before a test run, note the `leads` and `sources_log` row counts so test
   rows can be removed afterwards. Never wipe a tab.
4. Run the smallest representative test: one source, bounded wait. If the run
   is slow, report the execution ID and stop.
5. Snapshot live into `workflows/` before ending a session that changed the
   canvas.

## Repository hygiene

- Do not commit credential secrets, private contact data, execution payloads,
  or raw page dumps.
- The Sheet ID and Drive folder ID stay in `AGENTS.md` because sessions need
  them. Credential IDs are stripped from the snapshot.
