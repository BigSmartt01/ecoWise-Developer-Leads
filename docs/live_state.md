# Live state

Pulled 2026-12-02. No execution was run. Canvas was not edited.

## Workflow

| Field | Value |
|---|---|
| Name | ecoWise Developer Leads |
| ID | `xc2ywAuGsGgiPy0n` |
| Version | `f8eb037b-5af0-4e5d-aa6b-ff83e2e09f8d` |
| Updated | 2026-12-02T19:36:41.464Z |
| Active | false |
| Nodes | 18 |
| Groups | Setup & Config, Crawl & Flatten |
| n8n folder | ecoWise Developer Automation (`BC3nXkEZIRMIxzcx`) |
| Settings | `executionOrder: v1`, `availableInMCP: true`, `binaryMode: separate` |

Credentials bound by name only:

- `Google Sheets account` on Read Sources and the three Sheet append nodes
- `Crawl4AI Local` on Crawl4AI Fetch
- `Anthropic account` on Claude Haiku Extractor Model

`Create Company (Twenty)` has no credential. `Twenty Config.twentyBaseUrl`
is an empty string, so the Twenty branch does not run.

The model node is named Claude Haiku Extractor Model. Its selected model
value on the canvas is `gpt-6.1-sol`, with `maxTokensToSample` 1400 and
`temperature` 0.2. That mismatch is recorded, not changed.

## Drive

Parent folder **ecoWise Developers Automation**
`1vhZYWPGPv1JqoTz0Bi398cMFHQdbNAZl`

| Child | ID | Status |
|---|---|---|
| ecoWise Developer Leads | `1yDofXeXUYb1APyhLfjH5rwM7MN4xYqGy` | this project |
| ecoWise Developer Onboarding | `1IQ10kb9QGjXdy5-5rpalSVt7sWYwiOE0` | do not touch |

Onboarding contains, unread beyond names: ecoWise Developer Registration
(form), ecoWise Site Intake (form), ecoWise Onboarding Stage 1 (sheet),
sample_scanned_cert.pdf.

## Workbook the workflow uses

**ecoWise Developer Leads**
`1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4`

`sources` has 8 active rows (rows 2 through 9). All `active=TRUE`.

| source_name | source_type |
|---|---|
| REA NEP - mini-grid developer kickoff (NEP-AfDB) | REA_press |
| REA - solar hybrid mini-grid PBG milestone | REA_press |
| REA - news and press index | REA_press_index |
| NEP - news index | REA_press_index |
| REAN interview - Africa Outlook | REAN_press |
| REAN - Vanguard SME rollout | REAN_press |
| GOGLA - REAN member profile | association_directory |
| Global Solar Council - REAN member profile | association_directory |

`leads` header: date_found, source_name, source_type, source_url,
organization_name, developer_type, lane, signal_summary,
capacity_mentioned, program_reference, location_mentioned, public_email,
public_phone, public_website, review_status, outreach_status.

`sources_log` header: date_run, source_name, source_url, items_found,
status, notes.

Header check only. No lead rows were exported into git.

## Files in the same Drive folder that the workflow does not use

| File | ID | Tab |
|---|---|---|
| ecoWise Developer Sources | `18kj4cEZPvP5XHL6CtHk3N7q-Z6lRc6M_-OawCAe7APE` | `sources` |
| ecoWise Developer Leads - Tracker | `1nVpYQEDXB07fQmGJ0eYLQZDQEuKQWpPsJT-JQUrrcWo` | `developers_contact` |
| ecoWise Developer Sources Log | `1FZ3NNdBA1dL7JTIHHgNnPJz-JemjnVLckxD7MLPqtGE` | `Untitled` |
