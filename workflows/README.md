# Workflow mirror policy

The live Contabo canvas named **ecoWise Developer Leads** is the runtime
source of truth. `ecoWise Developer Leads.json` is a snapshot pulled on
2026-12-02 from version `f8eb037b-5af0-4e5d-aa6b-ff83e2e09f8d`: 18 nodes,
two groups, inactive, `executionOrder: v1`.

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
