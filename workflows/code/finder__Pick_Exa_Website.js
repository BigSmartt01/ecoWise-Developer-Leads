// Workflow: ecoWise Website Finder (5H7pHyoUJr3mjVc1)
// Node: Pick Exa Website

// Why Code: strict anti-hijack domain match for Exa fallback, requiring solar/energy context in page text when matching a single token.
const lead = $('Loop Finder Rows').item.json || {};
const raw = $input.first().json || {};
const results = Array.isArray(raw.results) ? raw.results : [];
let suppRows = [];
try { suppRows = $('Read Suppression').all().map(i => i.json || {}); } catch (e) { suppRows = []; }

const BAD_HOST = /(^|\.)(linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|google\.[a-z.]+|wikipedia\.org|medium\.com|wordpress\.com|substack\.com|blogspot\.com|business\.site|linktr\.ee|gov\.ng|edu\.ng|org\.ng|punchng\.com|vanguardngr\.com|thisdaylive\.com|guardian\.ng|businessday\.ng|reuters\.com|bloomberg\.com|forbes\.com|ecofinagency\.com|esi-africa\.com|pv-magazine\.com|renewablesnow\.com)$/i;
const BAD_DOMAIN_WORDS = /(university|college|ministry|youth|charity|foundation|church|mosque|school|academy|magazine|newspaper|blog|directory|yellowpages)/i;
const SOLAR_CTX = /(solar|photovoltaic|\bpv\b|mini-?grid|inverter|renewable energy|hybrid power|kWp|MWp|electrification)/i;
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
function accept(r, org) {
  const h = hostOf(r.url);
  if (!h || BAD_HOST.test(h) || BAD_DOMAIN_WORDS.test(h) || isSuppressed(h)) return '';
  const textBlob = String(r.title || '') + ' ' + String(r.text || '');
  if (!SOLAR_CTX.test(textBlob)) return '';
  const toks = tokensOf(org);
  if (!toks.length) return '';
  const rootLabel = h.split('.')[0];
  let matched = [];
  for (const t of toks) if (h.includes(t)) matched.push(t);
  if (matched.length >= 2) return 'https://' + h;
  if (matched.length === 1) {
    const t = matched[0];
    if (WEAK_SINGLE.has(t)) return '';
    if (t.length >= 5 && (rootLabel.startsWith(t) || rootLabel === t || rootLabel.includes(t))) {
      return 'https://' + h;
    }
  }
  return '';
}

let url = '';
for (const r of results) {
  const ok = accept(r, lead.organization_name);
  if (ok) { url = ok; break; }
}
return [{
  json: Object.assign({}, lead, {
    public_website: url || '',
    website_status: url ? 'found' : 'not_found'
  })
}];

