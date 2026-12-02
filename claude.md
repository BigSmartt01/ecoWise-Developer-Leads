# Working log

Durable record of what was checked and what was left alone. Architecture
lives in `docs/workflow_architecture.md`. The change narrative lives in
`docs/changelog.md`.

## Rules in force

- Live canvas is the runtime source of truth. Snapshot live into the repo.
  Never re-import repo JSON over live unless Ayodele explicitly asks.
- Do not touch the ecoWise Developer Onboarding Drive folder.
- Public sources only. Contact fields must appear in the page text.
- No activation, no schedule, no publish without explicit approval.
- No four-agent pipeline in this repo.

## 2026-12-02 — From: Grok

Access checked before the scaffold:

- GitHub CLI is logged in as BigSmartt01 with repo, workflow, gist, and
  read:org. The GitHub connector returns the same user.
- n8n Contabo answered `get_user_preferences` (no saved preferences) and
  returned workflow `xc2ywAuGsGgiPy0n`.
- Drive listed the parent folder and both children. Onboarding was not
  opened beyond file names.

Live pull only. No execution. Canvas unchanged. Version
`f8eb037b-5af0-4e5d-aa6b-ff83e2e09f8d`, inactive, 18 nodes.

`sources` rows 2 through 9 are active. `leads` and `sources_log` were
header-only at the header read. Twenty base URL is empty and the Twenty
HTTP node has no credential.

Public repo: https://github.com/BigSmartt01/ecoWise-Developer-Leads

Marketing skills installed globally under `~/.agents/skills`:
cold-email, copywriting, emails, product-marketing, prospecting, social.
See `docs/skills_setup.md`. Onboarding Drive folder left untouched.

### Later same day — roadmap + scaffolds

Built Contabo workflows (inactive, not executed): Lead Research
`1YyoJS2FAwcjM8wT`, Draft Outreach `lZO2wvNWYDfYmglg`, Outreach Sender
`GEYU2oVoV0yIO3fZ`. Added `config` tab and Twenty-ready lead columns.
Perplexity credential missing on instance; research path not tested.
