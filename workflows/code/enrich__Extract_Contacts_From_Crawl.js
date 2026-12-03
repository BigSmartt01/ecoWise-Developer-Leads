// Why Code: parse Crawl4AI results into public contact fields; never overwrite non-empty sheet values.
const lead = $('Loop Enrich Rows').item.json;
const results = $input.all();
const CHALLENGE_RE = /(just a moment\.\.\.|performing security verification|enable javascript and cookies to continue|cf-browser-verification|attention required!? \| cloudflare|ddos-guard|bot protection|access denied|403 forbidden|request blocked)/i;
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const BAD_EMAIL = /(example\.com|domain\.com|email\.com|sentry\.io|wixpress\.com|cloudflare|schema\.org|github\.com|googleapis|w3\.org|\.png$|\.jpg$|\.jpeg$|\.gif$|\.webp$)/i;
const PHONE_RE = /(?:\+?234|0)[\s-.]?(?:\d[\s-.]?){8,12}\d/g;
const LI_RE = /https?:\/\/(?:[a-z]+\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9\-_%]+/gi;
const IG_RE = /(?:https?:\/\/(?:www\.)?instagram\.com\/|@)([A-Za-z0-9._]{2,30})/gi;
const X_RE = /(?:https?:\/\/(?:www\.)?(?:twitter|x)\.com\/|@)([A-Za-z0-9_]{2,30})/gi;
const SOCIAL_HOST = /(^|\.)(linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|google\.[a-z.]+|gstatic\.com|wixpress\.com|sentry\.io|schema\.org|w3\.org)$/i;
const ROLE_EMAIL = /^(info|contact|hello|sales|enquiries|enquiry|admin|support|office|projects|business|connect)@/i;

let pages = [];
for (const it of results) {
  const j = it.json || {};
  if (Array.isArray(j.results)) pages = pages.concat(j.results);
  else if (j.markdown || j.html || j.cleaned_html || j.fit_html) pages.push(j);
}

let textBlob = '';
const pageNotes = [];
for (const p of pages) {
  let md = '';
  const mdObj = p.markdown;
  if (mdObj && typeof mdObj === 'object') md = mdObj.fit_markdown || mdObj.raw_markdown || mdObj.markdown_with_citations || '';
  else if (typeof mdObj === 'string') md = mdObj;
  if (!md) md = typeof p.extracted_content === 'string' ? p.extracted_content : (p.text || p.cleaned_html || '');
  md = String(md || '').trim();
  if (!md) continue;
  if (CHALLENGE_RE.test(md.slice(0, 800))) { pageNotes.push('challenged'); continue; }
  textBlob += '\n' + md.slice(0, 12000);
}

function hostOf(raw) {
  // n8n's Code sandbox has no global URL class.
  let s = String(raw || '').trim().replace(/^https?:\/\//i, '');
  const host = s.split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  return host.indexOf('.') < 0 ? '' : host;
}
function emailHost(e) { return String(e || '').split('@')[1] || ''; }

const foundEmails = [];
for (const m of (textBlob.match(EMAIL_RE) || [])) {
  const e = m.toLowerCase().replace(/[.,;:]+$/, '');
  if (BAD_EMAIL.test(e)) continue;
  if (SOCIAL_HOST.test(emailHost(e))) continue;
  if (foundEmails.indexOf(e) === -1) foundEmails.push(e);
}

// Prefer an address on the lead's own domain, then role mailboxes (info@/sales@...), then anything found.
const siteHost = hostOf(lead.enrich_site || lead.public_website);
const sameDomain = foundEmails.filter(e => {
  const h = emailHost(e);
  return siteHost && (h === siteHost || h.endsWith('.' + siteHost));
});
const pool = (sameDomain.length ? sameDomain : foundEmails).slice();
pool.sort((a, b) => ((ROLE_EMAIL.test(b) ? 1 : 0) - (ROLE_EMAIL.test(a) ? 1 : 0)));

const foundPhones = [];
for (const m of (textBlob.match(PHONE_RE) || [])) {
  let p = m.replace(/[^\d+]/g, '');
  if (p.startsWith('234') && !p.startsWith('+')) p = '+' + p;
  if (p.length < 10) continue;
  if (foundPhones.indexOf(p) === -1) foundPhones.push(p);
}
const foundLi = [];
for (const m of (textBlob.match(LI_RE) || [])) {
  const u = m.split('?')[0].replace(/\/$/, '');
  if (foundLi.indexOf(u) === -1) foundLi.push(u);
}
const foundIg = [];
for (const m of textBlob.matchAll(IG_RE)) {
  const handle = String(m[1] || '').replace(/^@/, '');
  if (!handle || /instagram|http|explore|p\//.test(handle.toLowerCase())) continue;
  if (foundIg.indexOf(handle) === -1) foundIg.push(handle);
}
const foundX = [];
for (const m of textBlob.matchAll(X_RE)) {
  const handle = String(m[1] || '').replace(/^@/, '');
  if (!handle || /^(intent|share|home|explore|i|search|hashtag)$/i.test(handle)) continue;
  if (foundX.indexOf(handle) === -1) foundX.push(handle);
}

function keep(existing, discovered) {
  const cur = String(existing || '').trim();
  if (cur) return cur;
  return discovered || '';
}

const email = keep(lead.public_email, pool[0] || '');
let phone = keep(lead.public_phone, foundPhones[0] || '');
if (phone && phone.startsWith('+') && !String(lead.public_phone || '').trim()) phone = "'" + phone;
const website = keep(lead.public_website, lead.enrich_site || '');
const linkedin = keep(lead.linkedin_url, foundLi[0] || '');
const ig = keep(lead.instagram_username, foundIg[0] || '');
const xUser = keep(lead.x_username, foundX[0] || '');

const filled = [];
if (!String(lead.public_email || '').trim() && email) filled.push('email');
if (!String(lead.public_phone || '').trim() && phone) filled.push('phone');
if (!String(lead.public_website || '').trim() && website) filled.push('website');
if (!String(lead.linkedin_url || '').trim() && linkedin) filled.push('linkedin');
if (!String(lead.instagram_username || '').trim() && ig) filled.push('instagram');
if (!String(lead.x_username || '').trim() && xUser) filled.push('x');

const noteBits = [
  String(lead.notes || '').trim(),
  filled.length ? ('crawl4ai_filled=' + filled.join(',')) : 'crawl4ai_no_new_fields',
  pageNotes.length ? ('crawl_flags=' + pageNotes.join(',')) : ''
].filter(Boolean);

return [{
  json: {
    ...lead,
    public_email: email,
    public_phone: phone,
    public_website: website,
    linkedin_url: linkedin,
    instagram_username: ig,
    x_username: xUser,
    email_status: email && !String(lead.public_email || '').trim() ? 'unverified' : (lead.email_status || ''),
    notes: noteBits.join(' | '),
    enrich_urls: undefined,
    enrich_site: undefined,
    _needs_email: undefined,
    _needs_phone: undefined,
    _needs_website: undefined,
    _needs_linkedin: undefined,
    _needs_instagram: undefined,
    _needs_x: undefined
  }
}];
