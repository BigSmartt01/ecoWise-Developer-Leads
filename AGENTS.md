---
name: ecowise-developer-leads
description: Project conventions and guardrails for the ecoWise Developer Leads n8n project. Read this before touching any file in this repo.
---

# ecoWise Developer Leads: Project Guide

## What this project is

An n8n automation that finds public Nigerian solar organizations (developers,
asset owners, C&I buyers/operators, installers), stores Twenty-ready rows in
Google Sheets, drafts personalized ecoWise cold email, and only sends after
human approval. Outreach is never automatic from the research or crawl path.

Company is Vectar Energy Limited. Product is ecoWise. Do not rename either.

## Stack (Contabo)

- n8n on Contabo (`n8n_contabo` / `n8n-contabo` MCP)
- Crawl4AI on Contabo (`http://crawl4ai:11235/crawl`, credential `Crawl4AI Local`)
- Twenty CRM on Contabo (credential `Twenty CRM API` exists; migration later)
- Google Sheets workbook **ecoWise Developer Leads**
  (`1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4`)
- Drive folder **ecoWise Developer Leads**
  (`1yDofXeXUYb1APyhLfjH5rwM7MN4xYqGy`) under parent
  **ecoWise Developers Automation** (`1vhZYWPGPv1JqoTz0Bi398cMFHQdbNAZl`)

## Execution mode

Ayodele chooses per session: architect (design + build prompt) or implement
(direct Contabo MCP). Do what he asks that session. No default architect-only.

## Credential rule

If a free/already-owned credential is missing, keep building the graph. Do not
test that path. At the end of the turn, list exactly what Ayodele must create,
then wait for "continue".

## Onboarding lock

Drive folder **ecoWise Developer Onboarding**
(`1IQ10kb9QGjXdy5-5rpalSVt7sWYwiOE0`) and any Onboarding n8n workflows are
out of scope until Ayodele explicitly opens that workstream. Do not edit them.

## Sheets first, Twenty later

Sheets is the working store until lead accuracy is accepted. Schema must stay
Twenty-ready (`docs/data_contract.md`). When quality is good, migrate using
`twenty_company_id` and the column map. Do not treat Twenty as required for
daily lead work yet.

## Filters

`config` tab drives geo and capacity gates. Country is required before city or
region. Defaults follow the knowledge base: Nigeria, 10–15000 kWp.

## Workflows in this project

| Workflow | Role |
|---|---|
| ecoWise Developer Leads | Crawl curated `sources` |
| ecoWise Lead Research | Perplexity research agent → Sheets |
| ecoWise Draft Outreach | Personalized drafts only |
| ecoWise Outreach Sender | Sends only `approved_to_send=TRUE` rows |

All stay inactive until Ayodele approves activation or a bounded test.

## Live crawl workflow

Resolve by name **ecoWise Developer Leads**. ID on 2026-12-02:
`xc2ywAuGsGgiPy0n` in folder `BC3nXkEZIRMIxzcx`. Live canvas wins. Snapshot
into `workflows/`. Do not re-import over live unless asked.

## Hard constraints

- Public sources only. Real `source_url` required.
- Contact fields only when literally on the source.
- No auto-contact from research or crawl.
- Sender only for approved rows, after email status rules pass when enabled.
- Redact credential secrets. Sheet/Drive IDs may stay in this file.

## Process

1. Read `docs/improvements.md` for phase status.
2. Change one phase concern at a time.
3. Update changelog when a slice lands.
4. When a feature is live-proven, mark it `done` in improvements and commit.

## Skills

- Project: `.grok/skills/ecowise-automation-architect`
- Spec: `docs/ecowise_leads_spec.md`
- Knowledge: `docs/ecowise_knowledge_base.md`
- Contract: `docs/data_contract.md`
- Global n8n pack + marketing skills under `~/.agents/skills`

## Inbox

`prompt.txt` is the standing inbox for node JSON and test notes.
