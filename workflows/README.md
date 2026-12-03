# Workflow mirror policy

The live Contabo canvas named **ecoWise Developer Leads** is the runtime
source of truth. `ecoWise Developer Leads.json` is a snapshot pulled on
2026-12-02 from version `f8eb037b-5af0-4e5d-aa6b-ff83e2e09f8d`: 18 nodes,
two groups, inactive, `executionOrder: v1`.

SDK sources for sibling Contabo workflows (created 2026-12-03, inactive):

| File | Live ID | Notes |
|---|---|---|
| `ecowise_lead_research_exa.js` | `zmb74Y2JZ0hVQwMI` | Exa + OpenAI ICP |
| `ecowise_outreach_sender.js` | `QYQXdFKp4X1vGOyL` | QEV + Gmail approved send |
| `ecowise_maps_leads.js` | `AINonShEKSPMZHJl` | Places Text Search |

These `.js` files are Workflow SDK sources for recreate/validate. They are not
a substitute for pulling live JSON after canvas edits.

Do not import this file over live unless Ayodele explicitly asks. Import can
drop credentials and change activation. After any approved import, re-apply
the groups from `docs/node_groups.md` in one `setNodeGroups` call.

Refresh the snapshot with:

```
node scripts/snapshot_live.js <get_workflow_details dump>
```

Redaction notes:

- Credential objects keep names only. IDs and webhook IDs are stripped.
- No execution payloads are stored.
- The Sheet ID stays inside the node parameters because the live graph needs
  it to read and append. It is also named in `AGENTS.md`.
