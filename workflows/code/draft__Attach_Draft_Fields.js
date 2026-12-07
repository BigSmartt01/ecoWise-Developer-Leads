// Workflow: ecoWise Draft Outreach (lZO2wvNWYDfYmglg)
// Node: Attach Draft Fields

const row = $('Loop Draft Rows').item.json;
const out = $input.first().json.output || $input.first().json || {};

const cleanText = s => String(s || '')
  .replace(/[\u2014\u2013]/g, '-')
  .replace(/\*\*/g, '')
  .replace(/\.\.+/g, '.')
  .replace(/[ \t]+\n/g, '\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

let subj = cleanText(out.draft_subject || '')
  .replace(/^re:\s*/i, '')
  .replace(/[!]+/g, '')
  .replace(/^["']|["']$/g, '')
  .toLowerCase()
  .slice(0, 70);
if (!subj) subj = 'carbon revenue for ' + String(row.organization_name || 'your solar portfolio').toLowerCase().slice(0, 35);

const body1 = cleanText(out.draft_body_text || '');
const body2 = cleanText(out.draft_followup_2 || '');
const body3 = cleanText(out.draft_followup_3 || '');

return [{
  json: {
    lead_id: row.lead_id,
    segment: row.segment,
    draft_subject: subj,
    draft_body_text: body1,
    draft_followup_2: body2,
    draft_followup_3: body3,
    outreach_status: 'Draft ready'
  }
}];
