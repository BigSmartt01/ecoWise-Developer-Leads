// Why Code: deterministic extraction of lead candidates from Exa sources.
// No LLM dependency: the model gateway was consuming its entire output budget on
// reasoning and returning empty text, so classification is done with explicit rules.
const pack = $('Flatten Exa Results').first().json;
const brief = pack.brief || {};
const sources = Array.isArray(pack.sources_pack) ? pack.sources_pack : [];
const country = String(brief.country || '');
const region = String(brief.region || '');
const city = String(brief.city || '');
const maxCand = Number(brief.maxCand || 8);

const BAD_HOST = /(linkedin|facebook|instagram|twitter|x\.com|youtube|google|wikipedia|medium\.com|wordpress|substack|blogspot|gov\.|punchng|vanguardngr|thisdaylive|guardian\.ng|businessday|reuters|bloomberg|techcrunch|forbes|ecofin|energymix|esi-africa|pv-magazine|solarpowerworld|renewablesnow|enerdata|africaenergy|energycentral)/i;
const GOV = /(ministry|federal government|state government|local government|\bNERC\b|rural electrification|\bREA\b|agency|assembly|presidency|council|^FG$|^FG\b)/i;
const ASSOC = /(association of|chamber of commerce|\bREAN\b)/i;
const EMAIL = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const BAD_EMAIL = /(example\.|sentry|wixpress|schema\.org|w3\.org|\.png$|\.jpg$|\.jpeg$|\.gif$|\.webp$|gmail\.com|yahoo\.com|hotmail\.com)/i;

function hostOf(u) {
  let s = String(u || '').trim().replace(/^https?:\/\//i, '');
  const h = s.split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  return h.indexOf('.') < 0 ? '' : h;
}
function domainOf(u) {
  const h = hostOf(u);
  return h.split('.').slice(-2).join('.');
}
function cleanOrg(title, url) {
  let s = String(title || '').trim();
  s = s.replace(/^Nigeria:\s*/i, '');
  s = s.replace(/\s+on\s+LinkedIn.*$/i, '');
  const verb = s.match(/^(.{2,60}?)\s+(launches|commissions|signs|installs|awards|secures|wins|unveils|opens|starts|begins|delivers|announces)\b/i);
  if (verb) s = verb[1];
  s = s.replace(/\s*[|\u2013\u2014-]\s*(linkedin|home|official site|news|blog|contact|about).*$/i, '');
  const generic = /^(linkedin|facebook|instagram|twitter|x|home|news|blog|official site|contact|about)$/i;
  const publisher = /(news|times|post|today|insider|magazine|report|agency|press|journal|media|online|review|weekly)$/i;
  const segs = s.split(/[|\u2013\u2014-]/).map(p => p.trim()).filter(Boolean);
  let pick = '';
  for (const p of segs) {
    if (generic.test(p) || publisher.test(p)) continue;
    if (/(ltd|limited|llc|inc|plc|group|energy|solar|power|technologies|technology|electric|electricity|systems|ventures|company|industries)/i.test(p)) { pick = p; break; }
  }
  if (!pick) {
    for (const p of segs) {
      if (generic.test(p) || publisher.test(p)) continue;
      if (p.length <= 80) { pick = p; break; }
    }
  }
  if (!pick) {
    const h = hostOf(url).replace(/^www\./, '');
    if (!h || BAD_HOST.test(h)) return '';
    pick = h.split('.')[0].replace(/[-_]/g, ' ');
  }
  pick = pick.replace(/^(solar inverter in nigeria|best solar|top solar|buy solar(?: panels)?)\s*[-:]?\s*/i, '');
  pick = pick.replace(/(^|\s)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
  pick = pick.replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
  if (!pick || pick.length > 90 || generic.test(pick) || publisher.test(pick)) return '';
  return pick;
}
function signalOf(text, title) {
  let t = String(text || '')
    .replace(/^#+\s*/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const titleNorm = String(title || '').replace(/\s+/g, ' ').trim();
  if (titleNorm && t.toLowerCase().indexOf(titleNorm.toLowerCase()) === 0) t = t.slice(titleNorm.length).trim();
  const parts = t.split(/(?<=[.!?])\s+/).filter(s => s.length > 25 && /(commission|install|ppa|solar|kwp|\bmw\b|mini-grid|rooftop|hybrid|project|distribut|plant)/i.test(s));
  const out = (parts[0] || titleNorm || t).replace(/\s+/g, ' ').replace(/^[#\-\s]+/, '').trim();
  return out.slice(0, 220);
}

function capacityOf(text) {
  const m = String(text || '').match(/(\d+(?:\.\d+)?)\s*(MWp?|kWp?)/i);
  if (!m) return { mentioned: '', kwp: '' };
  let n = parseFloat(m[1]);
  if (m[2].toLowerCase().indexOf('mw') === 0) n *= 1000;
  return { mentioned: m[0], kwp: String(Math.round(n)) };
}
function laneOf(text) {
  const s = String(text || '').toLowerCase();
  if (/mini-?grid|payg|off-?grid|rural/.test(s)) return 'developer';
  if (/asset owner|ipp|resco|independent power/.test(s)) return 'asset_owner';
  if (/c&i|commercial|industrial|factory|brewery|warehouse/.test(s)) return 'c_and_i';
  if (/epc|installer|installation company|contractor/.test(s)) return 'installer';
  return 'developer';
}
function developerType(lane) {
  return lane === 'installer' ? 'EPC Contractor' : lane === 'asset_owner' ? 'Asset Owner' : lane === 'c_and_i' ? 'C&I Operator' : 'Renewable Energy Developer';
}
function bestWebsite(text, sourceUrl, org) {
  const urls = (String(text || '').match(/https?:\/\/[^\s)"'<>]+/g) || []);
  const stop = ['energy', 'solar', 'power', 'limited', 'ltd', 'group', 'the', 'and', 'for', 'project', 'company'];
  const tokens = String(org || '').toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length > 2 && stop.indexOf(t) === -1);
  let best = '';
  let bestScore = 0;
  for (const u of urls) {
    const h = hostOf(u);
    if (!h || BAD_HOST.test(h) || /\.(png|jpg|jpeg|gif|webp|pdf)$/i.test(u)) continue;
    let score = 0;
    for (const t of tokens) if (h.indexOf(t) >= 0) score++;
    if (score > bestScore) { bestScore = score; best = 'https://' + h; }
  }
  if (best) return best;
  const sh = hostOf(sourceUrl);
  if (sh && !BAD_HOST.test(sh)) return 'https://' + sh;
  return '';
}

const seen = new Set();
const out = [];
const rejected = [];
for (const s of sources) {
  const url = String(s.url || '').trim();
  const title = String(s.title || '').trim();
  const text = String(s.text || '');
  const org = cleanOrg(title, url);
  if (!org || !url) { rejected.push({ organization_name: org, reason: 'missing_core' }); continue; }
  if (GOV.test(org)) { rejected.push({ organization_name: org, reason: 'government_agency' }); continue; }
  if (ASSOC.test(org)) { rejected.push({ organization_name: org, reason: 'association_without_asset' }); continue; }

  const key = org.toLowerCase().replace(/[^a-z0-9]+/g, '');
  if (seen.has(key)) { rejected.push({ organization_name: org, reason: 'duplicate' }); continue; }

  const emails = (text.match(EMAIL) || []).map(e => e.toLowerCase()).filter(e => !BAD_EMAIL.test(e));
  const website = bestWebsite(text, url, org);
  const cap = capacityOf(text);
  const lane = laneOf(text + ' ' + title);
  const signal = signalOf(text, title);
  const li = (text.match(/https?:\/\/(?:[a-z]+\.)?linkedin\.com\/company\/[A-Za-z0-9\-_%]+/i) || [''])[0];
  const ig = (text.match(/instagram\.com\/([A-Za-z0-9._]{2,30})/i) || [])[1] || '';
  const xh = (text.match(/(?:twitter|x)\.com\/([A-Za-z0-9_]{2,30})/i) || [])[1] || '';

  out.push({
      organization_name: org,
      developer_type: developerType(lane),
      lane,
      country,
      region_or_state: region,
      city,
      signal_summary: signal,
      capacity_mentioned: cap.mentioned,
      capacity_kwp: cap.kwp === '' ? undefined : cap.kwp,
      program_reference: '',
      location_mentioned: [city, region, country].filter(Boolean).join(', '),
      public_email: emails[0] || '',
      public_phone: '',
      public_website: website,
      linkedin_url: li,
      instagram_username: ig,
      x_username: xh,
      source_url: url,
      suggested_angle: signal ? ('Reference ' + signal.slice(0, 120) + ' and ask whether that asset is already earning carbon revenue.') : ''
  });
  seen.add(key);
  if (out.length >= maxCand) break;
}
return [{ json: { candidates: out, rejected } }];
