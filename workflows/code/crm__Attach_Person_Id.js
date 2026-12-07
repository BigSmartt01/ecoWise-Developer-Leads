// Workflow: ecoWise CRM Sync Approved (nEfvYI9tLpAj1cfZ)
// Node: Attach Person Id

// Why Code: extract created OR found Twenty person ID cleanly without duplicating notes.
const lead = $('Loop CRM Rows').item.json || {};
const chk = $('Check Found Person').item.json || {};
const raw = $input.first().json || {};
const fresh = String(
  raw._existing_person_id ||
  (raw.data && raw.data.createPerson && raw.data.createPerson.id) ||
  (raw.data && raw.data.id) ||
  raw.id ||
  (raw.person && raw.person.id) ||
  ''
).trim().replace(/^'/, '');
const id = fresh || String(lead.twenty_person_id || '').trim().replace(/^'/, '');
const coId = String(chk.twenty_company_id || lead.twenty_company_id || '').trim().replace(/^'/, '');
let notes = String(lead.notes || '').trim();
if (!fresh && !id && !notes.includes('twenty_person_failed')) {
  const errMsg = raw.error && raw.error.message ? String(raw.error.message).slice(0, 80) : 'create_failed';
  notes = [notes, 'twenty_person_failed:' + errMsg].filter(Boolean).join(' | ');
}
return [{
  json: {
    lead_id: lead.lead_id,
    twenty_company_id: coId,
    twenty_person_id: id,
    notes
  }
}];

