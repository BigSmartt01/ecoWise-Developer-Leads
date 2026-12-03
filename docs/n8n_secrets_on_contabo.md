# Storing API keys on Contabo n8n

Do not put API keys in workflow JSON, git, or `prompt.txt`.

If published workflows are running and you cannot restart n8n, **use Credentials** (no restart). Environment variables need a container restart.

## Preferred order

1. **n8n Credentials** (UI: Credentials → Add credential)
2. **Contabo n8n `.env`** (requires restart of the n8n container)
3. Last resort: paste into an HTTP node in the editor for a private draft, then move to a credential before publish

## Live credentials (2026-12-03)

| Name | Type | Field | Used by |
|---|---|---|---|
| `Exa AI APIKey` | Header Auth (`httpHeaderAuth`) | header `x-api-key` | `ecoWise Lead Research` → Exa Search |
| `QuickEmailVerification API Key` | Query Auth (`httpQueryAuth`) | query `apikey` | `ecoWise Outreach Sender` → QuickEmailVerification |
| `GooglePlaces` | Header Auth (`httpHeaderAuth`) | header `X-Goog-Api-Key` | `ecoWise Maps Leads` → Places API (New) |

### How to attach in an HTTP Request node

1. Authentication → **Generic Credential Type**
2. Generic Auth Type → **Header Auth** or **Query Auth**
3. Credential → select the saved name from the dropdown

### Places note

`GooglePlaces` uses header `X-Goog-Api-Key`, so Maps calls **Places API (New)**:

`POST https://places.googleapis.com/v1/places:searchText`

with header `X-Goog-FieldMask` set on the node. The classic `maps.googleapis.com/.../textsearch/json?key=` path does not match this credential.

## Optional Contabo `.env` (only if you can restart)

```
EXA_API_KEY=
QUICK_EMAIL_VERIFICATION_API_KEY=
GOOGLE_MAPS_API_KEY=
```

In expressions: `{{ $env.EXA_API_KEY }}`. Never commit the Contabo `.env` into this GitHub repo.

## Security note

If a key was pasted into chat or `prompt.txt`, rotate it in the provider dashboard and update the Contabo credential only.
