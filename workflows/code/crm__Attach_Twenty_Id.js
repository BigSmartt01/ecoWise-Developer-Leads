// Workflow: ecoWise CRM Sync Approved (nEfvYI9tLpAj1cfZ)
// Node: Attach Twenty Id

// Why Code: extract created OR found Twenty company ID cleanly without duplicating notes.
const lead = $('Loop CRM Rows').item.json || {};
const raw = $input.first().json || {};
const fresh = String(
  raw._existing_company_id ||
  (raw.data && raw.data.createCompany && raw.data.createCompany.id) ||
  (raw.data && raw.data.id) ||
  raw.id ||
  (raw.company && raw.company.id) ||
  ''
).trim().replace(/^'/, '');
const id = fresh || String(lead.twenty_company_id || '').trim().replace(/^'/, '');
let notes = String(lead.notes || '').trim();
if (!fresh && !id && !notes.includes('twenty_company_failed')) {
  notes = [notes, 'twenty_company_failed'].filter(Boolean).join(' | ');
}
return [{
  json: {
    lead_id: lead.lead_id,
    twenty_company_id: id,
    notes
  }
}];

