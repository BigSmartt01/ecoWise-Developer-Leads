// Workflow: ecoWise CRM Sync Approved (nEfvYI9tLpAj1cfZ)
// Node: Check Found Company

// Why Code: match existing Twenty companies by domain or normalized name for idempotent find-or-create.
const lead = $('Loop CRM Rows').item.json || {};
const raw = $input.first().json || {};
const list = (raw.data && raw.data.companies) || raw.companies || raw.records || [];
function norm(s) {
  return String(s || '').toLowerCase().replace(/\b(limited|ltd|plc|nigeria|nig|inc|llc|group|company|co)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
}
function host(u) {
  return String(u || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].trim();
}
const targetName = norm(lead.organization_name);
const targetHost = host(lead.domainName || lead.public_website);
let existingId = '';
for (const c of list) {
  const cn = norm(c.name);
  const ch = host(c.domainName && c.domainName.primaryLinkUrl);
  if ((targetHost && ch && ch === targetHost) || (targetName && cn && cn === targetName)) {
    existingId = String(c.id || '').trim();
    break;
  }
}
return [{ json: Object.assign({}, lead, { _existing_company_id: existingId, _company_found: Boolean(existingId) }) }];

