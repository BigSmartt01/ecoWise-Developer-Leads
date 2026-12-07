// Workflow: ecoWise Crawl4AI Enrich (3KYjBPAVPY5pvQ3f)
// Node: Merge Enrich Fields

const base = $('Extract Contacts From Crawl').item.json;
const llmOut = $input.first().json.output || $input.first().json || {};
const corpus = String(base._dm_text || '').toLowerCase();

let first = base.contact_first_name || '';
let last = base.contact_last_name || '';
let role = base.contact_role || '';
let cLi = base.contact_linkedin_url || '';

if (!first && llmOut.contact_first_name) {
  const cf = String(llmOut.contact_first_name).trim();
  const cl = String(llmOut.contact_last_name || '').trim();
  if (cf.length >= 2 && cf.length <= 40 && corpus.includes(cf.toLowerCase())) {
    first = cf;
    if (cl && corpus.includes(cl.toLowerCase())) last = cl;
    role = String(llmOut.contact_role || '').trim().slice(0, 80);
  }
}
if (!cLi && llmOut.contact_linkedin_url && /linkedin\.com\/in\//i.test(String(llmOut.contact_linkedin_url)) && corpus.includes(String(llmOut.contact_linkedin_url).toLowerCase().replace(/^https?:\/\/(www\.)?/, ''))) {
  cLi = String(llmOut.contact_linkedin_url).trim();
}

let email = base.public_email || '';
let emailType = base.email_type || '';
let emailStatus = base.email_status || '';
if (llmOut.direct_email) {
  const de = String(llmOut.direct_email).trim().toLowerCase();
  const isRole = /^(info|sales|contact|hello|support|admin|office|enquiries|inquiries|projects|team|hr|careers|media|press)@/.test(de);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(de) && corpus.includes(de) && (!email || (emailType === 'role' && !isRole))) {
    email = de;
    emailType = isRole ? 'role' : 'direct';
    emailStatus = 'unchecked';
  }
}

const about = base.company_about || String(llmOut.company_about || '').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 220);

return [{
  json: {
    ...base,
    contact_first_name: first,
    contact_last_name: last,
    contact_role: role,
    contact_linkedin_url: cLi,
    public_email: email,
    email_type: emailType,
    email_status: emailStatus,
    company_about: about
  }
}];
