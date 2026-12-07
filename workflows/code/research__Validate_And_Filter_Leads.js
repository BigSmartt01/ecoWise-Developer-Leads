// Workflow: ecoWise Lead Research (zmb74Y2JZ0hVQwMI)
// Node: Validate And Filter Leads

// Why Code: strict deterministic ICP, anti-caption, geo, suppression, phone E.164, dedupe, and post-penalty quality scoring.
const pack = $('Pack Exa Results').first().json || {};
const brief = pack.brief || {};
const cfg = brief.cfg || {};
const rawIn = $input.first().json || {};
let payload = rawIn.output || rawIn;
if (typeof payload === 'string') {
  try { payload = JSON.parse(payload); } catch (e) {
    const m = payload.match(/\{[\s\S]*\}/);
    payload = m ? (function(){ try { return JSON.parse(m[0]); } catch (e2) { return {}; } })() : {};
  }
}
const list = Array.isArray(payload.candidates) ? payload.candidates : [];
const allowedLanes = String(brief.lanes || 'developer,asset_owner,c_and_i,installer')
  .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

const GOV_UNI_RE = /(ministry|minister|federal government|state government|local government|\bMDA\b|\bNERC\b|rural electrification agency|\bREA\b(?!\w)|national assembly|presidency|government of nigeria|civil service|university|polytechnic|college of education|teaching hospital|federal medical)/i;
const ASSOC_RE = /(association of|chamber of commerce|\bREAN\b|\bAMDA\b|\bGOGLA\b)/i;
const CAPTION_RE = /^(why |how |what |when |every |reliable |glad to |excited to |proud to |we are |join us|introducing |the future|breaking:|nigeria:)/i;
const SOCIAL_DIR_HOST = /(^|\.)(linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|google\.[a-z.]+|wikipedia\.org|medium\.com|substack\.com|gov\.ng|edu\.ng|punchng\.com|vanguardngr\.com|ecofinagency\.com|esi-africa\.com|pv-magazine\.com|renewablesnow\.com)$/i;
const ROLE_EMAIL_RE = /^(info|contact|hello|sales|support|admin|enquiries|enquiry|office|customercare|care|marketing|hr|careers|media|press|quotes|mail|ng-|nigeria|help|partnership|complaints|service|billing|feedback|webmaster|noreply|no-reply|legal|compliance|privacy|investor)@/i;
const TIER1_RE = /(arnergy|daystar|starsight|crossboundary|havenhill|husk power|prado power|darway coast|acob|rubitec|auxano|rensource|sosai|gve projects|powergen|sun king|greenlight planet|lumos|paras energy|engie energy access|elektron|konexa|emerge)/i;

const requireEmail = String(cfg.require_public_email || 'FALSE').toUpperCase() === 'TRUE';
const countryWant = String(brief.country || 'Nigeria').toLowerCase();
const regionWant = String(brief.region || '').toLowerCase();
const cityWant = String(brief.city || '').toLowerCase();
const minKw = Number(brief.minKw || 10);
const maxKw = Number(brief.maxKw || 15000);
const maxCand = Number(brief.maxCand || 10);
const minQuality = Number(cfg.min_quality_score || 60);
const allowedUrls = new Set((pack.sources_pack || []).map(s => String(s.url || '').trim()).filter(Boolean));
const sourceTextMap = {};
for (const sp of (pack.sources_pack || [])) {
  sourceTextMap[String(sp.url || '').trim()] = String(sp.text || '') + ' ' + String(sp.title || '');
}

function normKey(s) {
  return String(s || '').toLowerCase()
    .replace(/\bdev\b/g, 'development')
    .replace(/\b(limited|ltd|plc|nigeria|nig|inc|llc|group|company|co)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
function hostOf(u) {
  const s = String(u || '').trim().replace(/^https?:\/\//i, '');
  const h = s.split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  return h.indexOf('.') < 0 ? '' : h;
}
function normPhoneNg(raw) {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (/^\+234[789]\d{9}$/.test(digits)) return "'" + digits;
  if (/^234[789]\d{9}$/.test(digits)) return "'+" + digits;
  if (/^0[789]\d{9}$/.test(digits)) return "'+234" + digits.slice(1);
  if (/^\+[1-9]\d{9,14}$/.test(digits)) return "'" + digits;
  return '';
}
function pickSegment(rawSeg, signal, lane) {
  const sig = String(signal || '').toLowerCase();
  if (/interconnected/.test(sig) || lane === 'c_and_i') return 'B';
  if (lane === 'installer') return 'C';
  const s = String(rawSeg || '').trim().toUpperCase();
  if (['A', 'B', 'C'].includes(s)) return s;
  if (/c&i|rooftop|brewery|factory|warehouse|commercial|industrial|grid-?tied|ppa/.test(sig)) return 'B';
  return 'A';
}

let existing = [];
try { existing = $('Read Existing Leads').all().map(i => i.json || {}); } catch (e) { existing = []; }
let suppRows = [];
try { suppRows = $('Read Suppression').all().map(i => i.json || {}); } catch (e) { suppRows = []; }

const seenOrg = new Set(existing.map(r => normKey(r.organization_name)).filter(Boolean));
const seenDomain = new Set(existing.map(r => hostOf(r.public_website)).filter(Boolean));
const suppEmails = new Set(suppRows.filter(r => String(r.entry_type || '').toLowerCase() === 'email').map(r => String(r.entry_key || '').trim().toLowerCase()));
const suppDomains = new Set(suppRows.filter(r => String(r.entry_type || '').toLowerCase() === 'domain').map(r => String(r.entry_key || '').trim().toLowerCase()));

function isSuppressed(email, site) {
  if (email && suppEmails.has(email.toLowerCase())) return true;
  const hosts = [email ? (email.split('@')[1] || '').toLowerCase() : '', hostOf(site)].filter(Boolean);
  for (const h of hosts) {
    for (const d of suppDomains) if (h === d || h.endsWith('.' + d)) return true;
  }
  return false;
}

const now = new Date().toISOString();
const out = [];
const rejected = [];

for (const c of list) {
  const org = String(c.organization_name || '').trim();
  const source = String(c.source_url || '').trim();
  const lane = String(c.lane || '').trim().toLowerCase();
  const signal = String(c.signal_summary || '').trim().replace(/\s+/g, ' ');

  if (!org || !source || !signal) { rejected.push({ org, reason: 'missing_core' }); continue; }
  if (org.length > 75 || org.split(/\s+/).length > 9 || /[:?=]/.test(org) || CAPTION_RE.test(org)) {
    rejected.push({ org, reason: 'headline_or_caption' }); continue;
  }
  if (!/^https?:\/\//i.test(source) || !allowedUrls.has(source)) {
    rejected.push({ org, reason: 'url_not_in_exa_pack' }); continue;
  }
  if (!allowedLanes.includes(lane)) { rejected.push({ org, reason: 'lane_not_allowed:' + lane }); continue; }
  if (GOV_UNI_RE.test(org)) { rejected.push({ org, reason: 'gov_or_public_university' }); continue; }
  if (ASSOC_RE.test(org)) { rejected.push({ org, reason: 'association' }); continue; }

  const srcText = sourceTextMap[source] || '';
  const srcTextLow = srcText.toLowerCase();
  const literalCheck = (v) => {
    const s = String(v || '').trim();
    return s && srcTextLow.includes(s.toLowerCase()) ? s : '';
  };

  let email = literalCheck(c.public_email).toLowerCase();
  if (email && !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) email = '';
  let website = String(c.public_website || '').trim();
  let linkedin = String(c.linkedin_url || '').trim();
  if (website && /linkedin\.com\/company\//i.test(website)) {
    if (!linkedin) linkedin = website;
    website = '';
  }
  const webHost = hostOf(website);
  if (!webHost || SOCIAL_DIR_HOST.test(webHost)) website = '';
  else website = 'https://' + webHost;

  if (isSuppressed(email, website)) { rejected.push({ org, reason: 'suppressed' }); continue; }
  if (requireEmail && !email) { rejected.push({ org, reason: 'email_required' }); continue; }

  const country = String(c.country || brief.country || 'Nigeria').trim();
  const region = String(c.region_or_state || '').trim();
  const city = String(c.city || '').trim();
  if (countryWant && country && country.toLowerCase() !== countryWant) { rejected.push({ org, reason: 'country_mismatch' }); continue; }
  if (regionWant && region && region.toLowerCase() !== regionWant) { rejected.push({ org, reason: 'region_mismatch' }); continue; }
  if (cityWant && city && city.toLowerCase() !== cityWant) { rejected.push({ org, reason: 'city_mismatch' }); continue; }

  const nk = normKey(org);
  if (!nk || seenOrg.has(nk)) { rejected.push({ org, reason: 'dup_org' }); continue; }
  const dom = hostOf(website);
  if (dom && seenDomain.has(dom)) { rejected.push({ org, reason: 'dup_domain' }); continue; }

  const capNum = (c.capacity_kwp !== undefined && c.capacity_kwp !== null && c.capacity_kwp !== '' && Number(c.capacity_kwp) > 0) ? Math.round(Number(c.capacity_kwp)) : '';
  const emailType = email ? (ROLE_EMAIL_RE.test(email) ? 'role' : 'direct') : '';
  const firstName = literalCheck(c.contact_first_name);
  const lastName = firstName ? literalCheck(c.contact_last_name) : '';
  const contactRole = firstName ? String(c.contact_role || '').trim().slice(0, 80) : '';
  const phone = normPhoneNg(literalCheck(c.public_phone));
  const segment = pickSegment(c.segment, signal, lane);
  const tier = (TIER1_RE.test(org) || (capNum !== '' && capNum >= 1000)) ? 'Tier 1' : 'Tier 2';

  let quality = 55;
  let capOk = true;
  if (capNum !== '') {
    if (capNum < minKw || capNum > maxKw) { quality -= 25; capOk = false; }
    else quality += 15;
  }
  if (emailType === 'direct') quality += 15;
  else if (emailType === 'role') quality += 8;
  else quality -= 5;
  if (firstName) quality += 10;
  if (website) quality += 5;
  if (tier === 'Tier 1') quality += 5;
  quality = Math.max(0, Math.min(100, quality));
  const filterPass = (capOk && quality >= minQuality) ? 'TRUE' : 'FALSE';

  seenOrg.add(nk);
  if (dom) seenDomain.add(dom);

  out.push({
    json: {
      lead_id: 'ex_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8),
      date_found: now,
      account_tier: tier,
      organization_name: org,
      lane,
      developer_type: String(c.developer_type || 'Renewable Energy Developer').trim(),
      segment,
      country,
      region_or_state: region,
      city,
      location_mentioned: String(c.location_mentioned || [city, region, country].filter(Boolean).join(', ')).trim(),
      capacity_kwp: capNum === '' ? '' : String(capNum),
      capacity_mentioned: String(c.capacity_mentioned || '').trim(),
      program_reference: String(c.program_reference || '').trim(),
      signal_summary: signal.slice(0, 220),
      source_channel: 'research',
      source_name: 'Exa Lead Research',
      source_type: 'research_agent',
      source_url: source,
      public_website: website,
      contact_first_name: firstName,
      contact_last_name: lastName,
      contact_role: contactRole,
      contact_linkedin_url: literalCheck(c.contact_linkedin_url),
      public_email: email,
      email_type: emailType,
      email_status: email ? 'unverified' : '',
      email_checked_at: '',
      public_phone: phone,
      linkedin_url: linkedin,
      instagram_username: String(c.instagram_username || '').replace(/^@/, '').trim(),
      x_username: String(c.x_username || '').replace(/^@/, '').trim(),
      quality_score: String(quality),
      filter_pass: filterPass,
      review_status: 'New',
      website_status: website ? 'found' : 'pending',
      enriched_at: '',
      outreach_status: 'New',
      approved_to_send: 'FALSE',
      touch_count: '0',
      last_sent_at: '',
      next_followup_at: '',
      draft_subject: '',
      draft_body_text: '',
      draft_followup_2: '',
      draft_followup_3: '',
      twenty_company_id: '',
      twenty_person_id: '',
      company_about: '',
      notes: ''
    }
  });
  if (out.length >= maxCand) break;
}

if (!out.length) {
  return [{
    json: {
      _empty: true,
      notes: 'rejected=' + rejected.slice(0, 8).map(r => (r.org || '?') + ':' + r.reason).join(' | ')
    }
  }];
}
return out;
