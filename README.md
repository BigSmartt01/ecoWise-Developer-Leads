# ecoWise Developer Leads (v2 Production Pipeline)

Automated B2B lead discovery, enrichment, 3-touch plain-text outreach drafting, and Twenty CRM sync for **ecoWise** by **Vectar Energy Limited** (Gold Standard PoA `GS23750`, audited by `SustainCERT`).

## Architecture (10 Live Workflows in Contabo `Leads` Folder)

A single daily orchestrator (`ecoWise Leads - Daily Orchestrator`, 06:00 WAT) runs all 8 worker stages sequentially with `waitForSubWorkflow: true` and fault isolation, while a published `ecoWise Leads - Error Monitor` catches any unhandled failure across all 9 workflows and logs it to `ecowise_leads_observability` + `sources_log`.

1. **Discovery (`xc2ywAuGsGgiPy0n`, `zmb74Y2JZ0hVQwMI`, `AINonShEKSPMZHJl`):** Curated Crawl4AI with SHA-256 Data Table content-hash caching (`ecowise_leads_source_hashes`), rotating Exa semantic search, and gated Google Places (`maps_enabled=FALSE` by default). Structured ICP classification via free `GeminiFreeTier` (`models/gemini-3.1-flash-lite-preview`).
2. **Enrichment (`5H7pHyoUJr3mjVc1`, `3KYjBPAVPY5pvQ3f`):** Official domain resolution (anti-hijack / anti-gov / anti-edu guardrails + social rescue) followed by multi-page Crawl4AI scraping (`/`, `/contact`, `/about`, `/team`), strict E.164 Nigerian phone normalization, WordPress/theme social filtering, Gemini decision-maker extraction, and `enriched_at` anti-starvation cooldown (`30` days).
3. **Outreach Drafting (`lZO2wvNWYDfYmglg`):** Plain-text 3-touch sequence (`draft_subject`, `draft_body_text`, `draft_followup_2`, `draft_followup_3`) with accurate Segment A/B/C routing, GS23750 / SustainCERT economics, and deterministic anti-dash / anti-cliche scrubbing.
4. **CRM Sync (`nEfvYI9tLpAj1cfZ`):** Idempotent Find-or-Create for Companies and named People in Twenty CRM (`crm_sync_create_placeholder_person=FALSE`).
5. **Gated Sender (`QYQXdFKp4X1vGOyL`):** Plain-text 3-touch sender gated by `config.sender_enabled=FALSE`, QuickEmailVerification, auto-suppression (`ecowise_leads_suppression`), `allow_role_inbox_send=FALSE`, and `send_daily_cap=15`.

## Key Documentation

- [live_state.md](docs/live_state.md): Live workflow IDs, Data Table IDs, verified execution IDs, and pre-go-live steps.
- [data_contract.md](docs/data_contract.md): Clean 50-column `leads` schema (`A:AX`), supporting tabs, and Twenty CRM mapping.
- [config_reference.md](docs/config_reference.md): All 38 runtime config keys and kill switches.
- [changelog.md](docs/changelog.md): Release history and v2 production overhaul notes.
- [workflows/README.md](workflows/README.md): Redacted workflow snapshots and extracted Code nodes.
