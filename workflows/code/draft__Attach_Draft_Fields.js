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
  .slice(0, 95);
if (!subj) subj = 'Extra Annual Revenue Sitting on ' + String(row.organization_name || 'Your Solar Site').slice(0, 45);
// Guarantee first letter is capitalized (never bland all-lowercase subject)
if (subj && subj === subj.toLowerCase()) {
  subj = subj.replace(/\b([a-z])/g, m => m.toUpperCase());
}

const stripSig = txt => cleanText(txt)
  .replace(/\n+\s*(reply\s+stop|not\s+a\s+priority|if\s+this\s+is\s+not\s+relevant)[^\n]*$/i, '')
  .replace(/\n+\s*vectar\s+energy[^\n]*$/i, '')
  .replace(/\n+\s*(best|regards|thanks|warm\s+regards),?\s*\n+[^\n]{1,40}$/i, '')
  .replace(/\n+\s*(smart\s+)?ayodele\s*$/i, '')
  .trim();

const body1 = stripSig(out.draft_body_text || '');
const body2 = stripSig(out.draft_followup_2 || '');
const body3 = stripSig(out.draft_followup_3 || '');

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
