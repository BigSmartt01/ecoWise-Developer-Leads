// Workflow: ecoWise Website Finder (5H7pHyoUJr3mjVc1)
// Node: Pick Best Website Candidate

// Why Code: accept a Google Places website only when domain passes strict anti-hijack, non-NGO/edu, and token-agreement checks.
const lead = $('Loop Finder Rows').item.json || {};
const raw = $input.first().json || {};
const places = Array.isArray(raw.places) ? raw.places : [];
let suppRows = [];
try { suppRows = $('Read Suppression').all().map(i => i.json || {}); } catch (e) { suppRows = []; }

const BAD_HOST = /(^|\.)(linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|google\.[a-z.]+|wikipedia\.org|medium\.com|wordpress\.com|substack\.com|blogspot\.com|business\.site|linktr\.ee|gov\.ng|edu\.ng|org\.ng|punchng\.com|vanguardngr\.com|thisdaylive\.com|guardian\.ng|businessday\.ng|reuters\.com|bloomberg\.com|forbes\.com|ecofinagency\.com|esi-africa\.com|pv-magazine\.com|renewablesnow\.com)$/i;
const BAD_DOMAIN_WORDS = /(university|college|ministry|youth|charity|foundation|church|mosque|school|academy|magazine|newspaper|blog|directory|yellowpages)/i;
const STOP = new Set(['energy','solar','power','limited','ltd','group','the','and','for','project','company','nigeria','international','services','systems','technology','technologies','nig','co','plc','solutions','ventures','global','africa','west','green','clean','renewable','renewables','electric','electrical','electricals','engineering','industries','enterprises','consortium','jv','offshore']);
const WEAK_SINGLE = new Set(['empower','augustine','first','united','national','standard','future','smart','prime','royal','apex','eagle','crown','central','general','modern','alpha','omega','total','trust','capital','metro','urban','rural']);

const suppDomains = new Set(suppRows.filter(r => String(r.entry_type || '').toLowerCase() === 'domain').map(r => String(r.entry_key || '').trim().toLowerCase()));

function hostOf(rawUrl) {
  const s = String(rawUrl || '').trim().replace(/^https?:\/\//i, '');
  const h = s.split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  return h.indexOf('.') < 0 ? '' : h;
}
function isSuppressed(h) {
  for (const d of suppDomains) if (h === d || h.endsWith('.' + d)) return true;
  return false;
}
function tokensOf(org) {
  return String(org || '').toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length > 2 && !STOP.has(t));
}
function accept(rawUrl, org, displayName) {
  const h = hostOf(rawUrl);
  if (!h || BAD_HOST.test(h) || BAD_DOMAIN_WORDS.test(h) || isSuppressed(h)) return '';
  if (displayName && BAD_DOMAIN_WORDS.test(displayName)) return '';
  const toks = tokensOf(org);
  if (!toks.length) return '';
  const rootLabel = h.split('.')[0];
  let matched = [];
  for (const t of toks) {
    if (h.includes(t)) matched.push(t);
  }
  if (matched.length >= 2) return 'https://' + h;
  if (matched.length === 1) {
    const t = matched[0];
    if (WEAK_SINGLE.has(t)) return '';
    if (t.length >= 5 && (rootLabel.startsWith(t) || rootLabel === t || rootLabel.includes(t + 'solar') || rootLabel.includes(t + 'energy') || rootLabel.includes(t + 'power'))) {
      return 'https://' + h;
    }
  }
  return '';
}

let url = '';
for (const p of places) {
  const dName = (p.displayName && p.displayName.text) || '';
  const ok = accept(p.websiteUri, lead.organization_name, dName);
  if (ok) { url = ok; break; }
}
if (url) {
  return [{ json: Object.assign({}, lead, { public_website: url, website_status: 'found', _needs_exa: false }) }];
}
return [{ json: Object.assign({}, lead, { _needs_exa: true }) }];

