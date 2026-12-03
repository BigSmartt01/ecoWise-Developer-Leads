// Why Code: pull created company id onto the lead row for sheet upsert.
const lead = $('Loop CRM Rows').item.json;
const raw = $input.first().json || {};
const id = String(
  (raw.data && raw.data.createCompany && raw.data.createCompany.id) ||
  (raw.data && raw.data.id) ||
  raw.id ||
  (raw.company && raw.company.id) ||
  ''
).trim();
return [{
  json: {
    ...lead,
    twenty_company_id: id,
    notes: [String(lead.notes || '').trim(), id ? ('twenty=' + id) : 'twenty_create_failed'].filter(Boolean).join(' | ')
  }
}];