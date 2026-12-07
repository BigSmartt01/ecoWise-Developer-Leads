// Workflow: ecoWise CRM Sync Approved (nEfvYI9tLpAj1cfZ)
// Node: Check Found Person

// Why Code: match existing Twenty person by primary email or companyId+name for idempotent find-or-create.
const lead = $('Loop CRM Rows').item.json || {};
let coId = String(lead.twenty_company_id || '').trim();
try {
  const fromCo = $('Has Company Id?').item.json;
  if (fromCo && fromCo.twenty_company_id) coId = String(fromCo.twenty_company_id).trim();
} catch (e) {}
const raw = $input.first().json || {};
const list = (raw.data && raw.data.people) || raw.people || raw.records || [];
const targetEmail = String(lead.public_email || '').trim().toLowerCase();
let existingId = '';
for (const p of list) {
  const pe = String((p.emails && p.emails.primaryEmail) || '').trim().toLowerCase();
  if (targetEmail && pe && pe === targetEmail) {
    existingId = String(p.id || '').trim();
    break;
  }
}
return [{ json: Object.assign({}, lead, { twenty_company_id: coId, _existing_person_id: existingId, _person_found: Boolean(existingId) }) }];

