// Workflow: ecoWise Crawl4AI Enrich (3KYjBPAVPY5pvQ3f)
// Node: Extract Contacts From Crawl

const row = $('Loop Enrich Rows').item.json;
const resp = $input.first().json || {};
const results = Array.isArray(resp.results) ? resp.results : (resp.result ? [resp.result] : []);
const supRows = $('Read Suppression').all().map(r => r.json).filter(r => r && r.entry_key);
const supEmails = new Set();
const supDomains = new Set();
for (const s of supRows) {
  const k = String(s.entry_key || '').trim().toLowerCase();
  if (String(s.entry_type || '').toLowerCase() === 'email') supEmails.add(k);
  else if (k) supDomains.add(k.replace(/^www\./, ''));
}
const isSupDom = d => { for (const x of supDomains) { if (d === x || d.endsWith('.' + x)) return true; } return false; };

let combinedText = '';
let allLinks = [];
for (const res of results) {
  if (!res || res.success === false) continue;
  const md = typeof res.markdown === 'string' ? res.markdown : (res.markdown?.raw_markdown || res.markdown?.fit_markdown || '');
  const html = typeof res.html === 'string' ? res.html : (typeof res.cleaned_html === 'string' ? res.cleaned_html : '');
  combinedText += '\n--- PAGE: ' + (res.url || '') + ' ---\n' + md.slice(0, 6000) + '\n';
  const extLinks = res.links?.external || [];
  const intLinks = res.links?.internal || [];
  for (const l of [...extLinks, ...intLinks]) {
    if (l?.href) allLinks.push(String(l.href));
  }
  const hrefMatches = (html + '\n' + md).match(/https?:\/\/[^\s"'<>)\]]+/gi) || [];
  allLinks.push(...hrefMatches);
}

const blob = combinedText + '\n' + allLinks.join('\n');
const host = String(row.website_host || '').toLowerCase();
const junkEmailDom = /(sentry\.io|wixpress\.com|example\.com|yourdomain\.com|wordpress\.org|w3\.org|schema\.org|googleapis\.com|gravatar\.com|cloudflare\.com|png|jpg|jpeg|webp|svg)$/i;
const roleRe = /^(info|sales|contact|hello|support|admin|office|enquiries|inquiries|projects|team|hr|careers|media|press|customercare|help|complaints|service|billing|feedback|webmaster|noreply|no-reply|legal|compliance|privacy|investor)@/;

const rawEmails = Array.from(new Set((blob.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).map(e => e.toLowerCase())));
const goodEmails = rawEmails.filter(e => {
  const dom = e.split('@')[1] || '';
  if (!dom || junkEmailDom.test(dom) || junkEmailDom.test(e)) return false;
  if (supEmails.has(e) || isSupDom(dom)) return false;
  if (/\.(gov|edu)\.ng$/i.test(dom)) return false;
  return true;
});

function emailRank(e) {
  const dom = e.split('@')[1] || '';
  const sameHost = host && (dom === host || dom.endsWith('.' + host) || host.endsWith('.' + dom));
  const isRole = roleRe.test(e);
  return (sameHost ? 10 : 0) + (isRole ? 0 : 5);
}
goodEmails.sort((a, b) => emailRank(b) - emailRank(a));

let bestEmail = row.public_email || '';
let emailType = row.email_type || '';
let emailStatus = row.email_status || '';
if (goodEmails.length) {
  const cand = goodEmails[0];
  if (!bestEmail || emailRank(cand) > emailRank(bestEmail)) {
    bestEmail = cand;
    emailType = roleRe.test(cand) ? 'role' : 'direct';
    emailStatus = 'unchecked';
  }
}

const phoneMatches = combinedText.match(/(?:\+?234[\s.-]?[789]\d{2}[\s.-]?\d{3}[\s.-]?\d{4}|0[789]\d{2}[\s.-]?\d{3}[\s.-]?\d{4}|\+?234[\s.-]?[12][\s.-]?\d{3}[\s.-]?\d{4})/g) || [];
let bestPhone = row.public_phone || '';
if (!bestPhone && phoneMatches.length) {
  for (const pm of phoneMatches) {
    const d = pm.replace(/[^\d+]/g, '');
    let clean = '';
    if (/^\+234[789]\d{9}$/.test(d)) clean = d;
    else if (/^234[789]\d{9}$/.test(d)) clean = '+' + d;
    else if (/^0[789]\d{9}$/.test(d)) clean = '+234' + d.slice(1);
    else if (/^\+234[12]\d{7,8}$/.test(d)) clean = d;
    if (clean) { bestPhone = "'" + clean; break; }
  }
}

const themeJunkRe = /(qode|qodeinteractive|elementor|wordpress|wix|squarespace|shopify|webflow|colorlib|envato|themeforest|wpbeginner|yoast|hubspot|mailchimp|google|facebook\.com\/sharer|twitter\.com\/intent|linkedin\.com\/share)/i;
const cleanLinks = Array.from(new Set(allLinks)).filter(u => !themeJunkRe.test(u));

let li = row.linkedin_url || '';
if (!li) {
  const m = cleanLinks.find(u => /https?:\/\/([a-z]+\.)?linkedin\.com\/company\/[a-zA-Z0-9_-]+/i.test(u));
  if (m) li = m.split('?')[0].replace(/\/+$/, '');
}
let ig = row.instagram_username || '';
if (!ig) {
  const m = cleanLinks.find(u => /https?:\/\/(www\.)?instagram\.com\/([a-zA-Z0-9_.]+)/i.test(u));
  if (m) {
    const handle = m.match(/instagram\.com\/([a-zA-Z0-9_.]+)/i)?.[1] || '';
    if (handle && !['p','reel','explore','accounts','stories'].includes(handle.toLowerCase())) ig = '@' + handle.replace(/^@/, '');
  }
}
let xh = row.x_username || '';
if (!xh) {
  const m = cleanLinks.find(u => /https?:\/\/(www\.)?(twitter|x)\.com\/([a-zA-Z0-9_]+)/i.test(u));
  if (m) {
    const handle = m.match(/(?:twitter|x)\.com\/([a-zA-Z0-9_]+)/i)?.[1] || '';
    if (handle && !['share','intent','home','search','hashtag','i'].includes(handle.toLowerCase())) xh = '@' + handle.replace(/^@/, '');
  }
}

const dmText = combinedText.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 10000);
const needsDmLlm = Boolean(dmText.length >= 250 && (!row.contact_first_name || !row.company_about));

return [{
  json: {
    lead_id: row.lead_id,
    organization_name: row.organization_name,
    public_website: row.public_website,
    contact_first_name: row.contact_first_name,
    contact_last_name: row.contact_last_name,
    contact_role: row.contact_role,
    contact_linkedin_url: row.contact_linkedin_url,
    public_email: bestEmail,
    email_type: emailType,
    email_status: emailStatus,
    public_phone: bestPhone,
    linkedin_url: li,
    instagram_username: ig,
    x_username: xh,
    company_about: row.company_about,
    _needs_dm_llm: needsDmLlm,
    _dm_text: dmText
  }
}];
