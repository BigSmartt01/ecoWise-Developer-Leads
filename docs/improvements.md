# Open improvements

## Spec vs live (Claude `ecowise_leads_spec.md`)

Checked 2026-12-02 against live workflow `xc2ywAuGsGgiPy0n`.

### Implemented

- Manual trigger `Run Lead Scan`
- Read active rows from `sources`
- Crawl4AI fetch + flatten page text
- LLM extract of named orgs with REA `developer_type` + `lane`
- Contact-field substring guard in Code
- Append to `leads` and `sources_log`
- Loop per source with `splitInBatches`
- Sheet + Drive seed sources match the spec (8 URLs)
- Onboarding left alone

### Partial / broken relative to the spec

1. Extractor model mismatch: node name says Claude Haiku; selected value is
   `gpt-6.1-sol`. Spec wanted OpenAI gpt-5-mini via the existing OpenAI
   credential. Confirm before the next test.
2. `sources_log.items_found` is hardcoded `0` on both log paths.
3. Twenty write is stubbed: empty `twentyBaseUrl`, no Twenty credential, no
   dedupe lookup, no update-vs-create branch that actually hits CRM.
4. No Twenty Company custom fields setup confirmed.
5. Sheet is still the working list. Spec wanted Twenty as system of record
   and Sheets as source list + audit only.
6. No live test run recorded yet. Workflow is inactive.

### Not in v1 of the Claude spec (and still not built)

- Scheduled crawl
- Content-driven inbound (track 1)
- Consent-first opt-in capture (track 2)
- Auto email / SMS send
- Scoring beyond lane classification
- Broad web search beyond the curated `sources` list

### Canvas hygiene already noted

7. Three unused Drive spreadsheets (Sources, Tracker, Sources Log).
8. Unused Sources Log tab still named `Untitled`.
9. No sheet-side dedupe either. Re-runs append duplicates.
10. `Read Sources` capped at `A1:E100`.

## Desired product direction (Ayodele, 2026-12-02)

Wanted end state: keep eyes on the public web for solar developers, asset
owners, C&I buyers, and installers, then cold email them about carbon
credits as a benefit / right for African solar owners.

That is **beyond Claude v1**. v1 stops at human-approved candidates in
Twenty. Safe next phases:

1. Prove the current crawl + extract path with one source.
2. Finish Twenty (or keep Sheets as working queue until Twenty is ready).
3. Add a **draft cold-email** stage that writes subject/body into the lead
   row or Twenty Note. No send.
4. Add a separate **human-approved sender** workflow (same pattern as Smart
   Automations Outreach Sender) that only sends rows marked approved.
5. Expand discovery: more REA/NEP award URLs in `sources`, then optional
   web-research agent for new public pages (still human-approved before
   contact).

Do not wire auto-send into the crawl workflow. Keep research and send as
separate stages.
