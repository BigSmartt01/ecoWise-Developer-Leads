# Storing API keys on Contabo n8n

Do not put API keys in workflow JSON, git, or `prompt.txt`.

## Preferred order

1. **n8n Credentials** (UI: Credentials → Add credential)
   - Exa: type **Custom Auth (httpTemplatedCustomAuth)**, name **Exa API**, template  
     `{"headers":{"x-api-key":"{{api_key}}"}}`, set `api_key` to your Exa key. Bind on node `Exa Search` in `ecoWise Lead Research`.
   - QuickEmailVerification: type **Custom Auth**, name **QuickEmailVerification API**, template  
     `{"qs":{"apikey":"{{api_key}}"}}`. Bind on node `QuickEmailVerification` in `ecoWise Outreach Sender`.
   - Google Places / Maps: type **Custom Auth**, name **Google Places API**, template  
     `{"qs":{"key":"{{api_key}}"}}`. Bind on node `Google Places Text Search` in `ecoWise Maps Leads`.  
     If you already stored a Places key under another credential name, rebind that node instead of creating a duplicate.


2. **Contabo n8n environment variables** (Docker / compose `.env` on the VPS)
   - Add keys to the n8n service env file on Contabo, for example:
     - `EXA_API_KEY=`
     - `QUICK_EMAIL_VERIFICATION_API_KEY=`
     - `GOOGLE_MAPS_API_KEY=` (only if not using a Google OAuth/service credential)
   - In n8n expressions: `{{ $env.EXA_API_KEY }}`
   - Restart the n8n container after editing `.env`.
   - Never commit the Contabo `.env` into this GitHub repo.

3. **Last resort:** paste into an HTTP node in the editor for a private draft, then move to credential/env before publish.

## Security note

If a key was pasted into chat or `prompt.txt`, rotate it in the provider dashboard and update Contabo only.
