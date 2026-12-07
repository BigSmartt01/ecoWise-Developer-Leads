// Workflow: ecoWise Maps Leads (AINonShEKSPMZHJl)
// Node: Normalize Places Results

// Why Code: filter out residential/non-solar junk from Google Places, normalize E.164 phones, dedupe by place_id/org/domain, and emit canonical 50-col v2 rows.
const brief = $('Build Places Query').first().json || {};
const raw = $input.first().json || {};
const results = Array.isArray(raw.places) ? raw.places : [];
let existing = [];
try { existing = $('Read Existing Leads').all().map(i => i.json || {}); } catch (e) { existing = []; }
let suppRows = [];
try { suppRows = $('Read Suppression').all().map(i => i.json || {}); } catch (e) { suppRows = []; }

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
function normPhoneNg(rawPhone) {
  const digits = String(rawPhone || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (/^\+234[789]\d{9}$/.test(digits)) return "'" + digits;
  if (/^234[789]\d{9}$/.test(digits)) return "'+" + digits;
  if (/^0[789]\d{9}$/.test(digits)) return "'+234" + digits.slice(1);
  if (/^\+[1-9]\d{9,14}$/.test(digits)) return "'" + digits;
  return '';
}
function cleanOrgName(rawName) {
  let o = String(rawName || '').trim();
  if (!o) return '';
  if (o.includes('|')) {
    const parts = o.split('|').map(p => p.trim()).filter(Boolean);
    const good = parts.filter(p => !/^(buy|best|top|cheap|solar inverter in nigeria|inverter in nigeria)\b/i.test(p));
    o = good.length ? good[good.length - 1] : parts[parts.length - 1];
  }
  o = o.replace(/^(solar inverter in nigeria|best solar|top solar|buy solar(?: panels)?)\s*[-:]?\s*/i, '').trim();
  return o.replace(/\s+/g, ' ');
}

const BAD_SMB_RE = /(swimming pool|plumber|plumbing|cctv|phone repair|electronics shop|gadget|interior design|furniture|bakery|salon|supermarket|hotel|best solar energy company|cheap solar|affordable solar|no\.?\s*1 solar)/i;
const GOV_RE = /(ministry|federal government|state government|local government|\bNERC\b|rural electrification|\bREA\b(?!\w)|university|polytechnic)/i;
const SOCIAL_DIR_HOST = /(^|\.)(linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|google\.[a-z.]+|business\.site|linktr\.ee|wa\.me|gov\.ng|edu\.ng)$/i;
const NG_STATES = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara','Abuja'];

const seenOrg = new Set(existing.map(r => normKey(r.organization_name)).filter(Boolean));
const seenDomain = new Set(existing.map(r => hostOf(r.public_website)).filter(Boolean));
const seenPlace = new Set();
for (const r of existing) {
  const m = String(r.notes || '').match(/place_id=([A-Za-z0-9_-]+)/);
  if (m) seenPlace.add(m[1]);
}
const suppDomains = new Set(suppRows.filter(r => String(r.entry_type || '').toLowerCase() === 'domain').map(r => String(r.entry_key || '').trim().toLowerCase()));

function isSuppressedHost(h) {
  if (!h) return false;
  for (const d of suppDomains) if (h === d || h.endsWith('.' + d)) return true;
  return false;
}
function extractState(addr, fallback) {
  const s = String(addr || '');
  for (const st of NG_STATES) {
    if (new RegExp('\\b' + st.replace(/ /g, '\\s+') + '\\b', 'i').test(s)) return st === 'Abuja' ? 'FCT' : st;
  }
  return fallback || '';
}

const minQuality = Number(brief.minQuality || 60);
const maxCand = Number(brief.maxCand || 8);
const now = new Date().toISOString();
const out = [];
const rejected = [];

for (const p of results) {
  const rawOrg = String((p.displayName && p.displayName.text) || p.displayName || p.name || '').trim();
  const org = cleanOrgName(rawOrg);
  const placeId = String(p.id || '').replace(/^places\//, '').trim();
  if (!org || !placeId) { rejected.push({ org: rawOrg, reason: 'missing_core' }); continue; }
  if (GOV_RE.test(org) || BAD_SMB_RE.test(org)) { rejected.push({ org, reason: 'non_icp_or_seo_spam' }); continue; }
  if (seenPlace.has(placeId)) { rejected.push({ org, reason: 'dup_place_id' }); continue; }
  const nk = normKey(org);
  if (!nk || seenOrg.has(nk)) { rejected.push({ org, reason: 'dup_org' }); continue; }

  const rawWeb = String(p.websiteUri || '').trim();
  const webHost = hostOf(rawWeb);
  const website = (webHost && !SOCIAL_DIR_HOST.test(webHost)) ? ('https://' + webHost) : '';
  if (isSuppressedHost(webHost)) { rejected.push({ org, reason: 'suppressed' }); continue; }
  if (webHost && seenDomain.has(webHost)) { rejected.push({ org, reason: 'dup_domain' }); continue; }
  if (!website) { rejected.push({ org, reason: 'no_company_website' }); continue; }

  const phone = normPhoneNg(p.nationalPhoneNumber);
  const address = String(p.formattedAddress || '').trim();
  const state = extractState(address, brief.region);
  const mapsUrl = String(p.googleMapsUri || ('https://www.google.com/maps/place/?q=place_id:' + placeId));
  const rating = Number(p.rating || 0);
  let quality = 55;
  if (website) quality += 10;
  if (/\b(epc|energy|power|engineering|technologies|systems|solutions|limited|ltd)\b/i.test(org)) quality += 5;
  if (rating >= 4.2) quality += 5;
  quality = Math.min(100, quality);
  const filterPass = quality >= minQuality ? 'TRUE' : 'FALSE';

  seenOrg.add(nk);
  seenDomain.add(webHost);
  seenPlace.add(placeId);

  out.push({
    json: {
      lead_id: 'mp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8),
      date_found: now,
      account_tier: 'Tier 2',
      organization_name: org,
      lane: 'installer',
      developer_type: 'EPC Contractor',
      segment: 'B',
      country: brief.country || 'Nigeria',
      region_or_state: state,
      city: brief.city || '',
      location_mentioned: address || brief.place,
      capacity_kwp: '',
      capacity_mentioned: '',
      program_reference: '',
      signal_summary: 'Commercial solar EPC listing in ' + (state || brief.country || 'Nigeria') + (rating ? (' (Google rating ' + rating + ')') : ''),
      source_channel: 'maps',
      source_name: 'Google Places',
      source_type: 'maps',
      source_url: mapsUrl,
      public_website: website,
      contact_first_name: '',
      contact_last_name: '',
      contact_role: '',
      contact_linkedin_url: '',
      public_email: '',
      email_type: '',
      email_status: '',
      email_checked_at: '',
      public_phone: phone,
      linkedin_url: '',
      instagram_username: '',
      x_username: '',
      quality_score: String(quality),
      filter_pass: filterPass,
      review_status: 'New',
      website_status: 'found',
      enriched_at: '',
      outreach_status: 'Not contacted',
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
      notes: 'place_id=' + placeId + (rating ? ('; rating=' + rating) : '')
    }
  });
  if (out.length >= maxCand) break;
}

if (!out.length) {
  return [{
    json: {
      _empty: true,
      notes: 'query=' + (brief.query || '') + '; rejected=' + rejected.slice(0, 8).map(r => (r.org || '?') + ':' + r.reason).join(' | ')
    }
  }];
}
return out;

