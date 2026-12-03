// Why Code: deterministic ICP + geo + gov blocklist after LLM classification.
const pack = $('Flatten Exa Results').first().json;
const brief = pack.brief || {};
const cfg = brief.cfg || {};
const rawIn = $input.first().json;
let payload = {};
const blob = rawIn.output || rawIn.text || rawIn;
if (typeof blob === 'string') {
  try { payload = JSON.parse(blob); } catch (e) {
    const m = blob.match(/\{[\s\S]*\}/);
    if (m) { try { payload = JSON.parse(m[0]); } catch (e2) { payload = {}; } }
  }
} else if (blob && typeof blob === 'object') {
  payload = blob;
}
const list = Array.isArray(payload.candidates) ? payload.candidates : [];
const allowedLanes = String(brief.lanes || 'developer,asset_owner,c_and_i,installer')
  .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const govRe = /(ministry|minister|federal government|state government|local government|\bMDA\b|\bNERC\b|rural electrification agency|\bREA\b(?!\w)|national assembly|presidency|government of nigeria|civil service)/i;
const assocOnlyRe = /(association of|chamber of commerce|\bREAN\b)/i;
const requireEmail = String(cfg.require_public_email || 'FALSE').toUpperCase() === 'TRUE';
const countryWant = String(brief.country || '').toLowerCase();
const regionWant = String(brief.region || '').toLowerCase();
const cityWant = String(brief.city || '').toLowerCase();
const minKw = Number(brief.minKw || 10);
const maxKw = Number(brief.maxKw || 15000);
const maxCand = Number(brief.maxCand || 8);
const allowedUrls = new Set((pack.sources_pack || []).map(s => String(s.url || '').trim()).filter(Boolean));
const now = new Date().toISOString();
function normKey(s) {
  return String(s || '').toLowerCase().replace(/dev/g, 'development').replace(/[^a-z0-9]+/g, ' ').trim();
}
function domainOf(u) {
  try {
    return String(u || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].toLowerCase();
  } catch (e) { return ''; }
}
let existing = [];
try { existing = $('ReadExistingLeads').all().map(i => i.json); } catch (e) { existing = []; }
const seenOrg = new Set(existing.map(r => normKey(r.organization_name)).filter(Boolean));
const seenDomain = new Set(existing.map(r => domainOf(r.public_website)).filter(Boolean));
const out = [];
const rejected = [];
for (const c of list) {
  const org = String(c.organization_name || '').trim();
  const source = String(c.source_url || '').trim();
  const lane = String(c.lane || '').trim().toLowerCase();
  const signal = String(c.signal_summary || '').trim();
  if (!org || !source || !signal) { rejected.push({ org, reason: 'missing_core_fields' }); continue; }
  if (!/^https?:\/\//i.test(source)) { rejected.push({ org, reason: 'bad_url' }); continue; }
  if (allowedUrls.size && ![...allowedUrls].some(u => source === u || source.startsWith(u) || u.startsWith(source))) {
    // soft check: still allow if host appears in pack
    const host = source.replace(/^https?:\/\//i,'').split('/')[0];
    const okHost = [...allowedUrls].some(u => u.includes(host));
    if (!okHost) { rejected.push({ org, reason: 'url_not_in_exa_pack' }); continue; }
  }
  if (!allowedLanes.includes(lane)) { rejected.push({ org, reason: 'lane_not_allowed:' + lane }); continue; }
  if (govRe.test(org) || govRe.test(signal)) { rejected.push({ org, reason: 'government_or_agency' }); continue; }
  if (assocOnlyRe.test(org) && !/(member|portfolio|project|commissioned|kWp|MW)/i.test(signal)) {
    rejected.push({ org, reason: 'association_without_asset_signal' }); continue;
  }
  const email = String(c.public_email || '').trim();
  let phone = String(c.public_phone || '').trim();
  if (phone && /^[+\d]/.test(phone)) phone = "'" + phone;
  const website = String(c.public_website || '').trim();
  if (requireEmail && !email) { rejected.push({ org, reason: 'email_required' }); continue; }
  const country = String(c.country || brief.country || '').trim();
  const region = String(c.region_or_state || '').trim();
  const city = String(c.city || '').trim();
  if (countryWant && country && country.toLowerCase() !== countryWant) { rejected.push({ org, reason: 'country_mismatch' }); continue; }
  if (regionWant && region && region.toLowerCase() !== regionWant) { rejected.push({ org, reason: 'region_mismatch' }); continue; }
  if (cityWant && city && city.toLowerCase() !== cityWant) { rejected.push({ org, reason: 'city_mismatch' }); continue; }
  let capacity = c.capacity_kwp;
  if (capacity === undefined || capacity === null || capacity === '') capacity = '';
  else capacity = Number(capacity);
  let filterPass = 'TRUE';
  let quality = 75;
  if (capacity !== '' && !Number.isNaN(capacity)) {
    if (capacity < minKw || capacity > maxKw) { filterPass = 'FALSE'; quality -= 25; }
    else quality += 10;
  } else quality -= 8;
  const minQuality = Number(cfg.min_quality_score || 0);
  if (quality < minQuality) filterPass = 'FALSE';
  if (seenOrg.has(normKey(org))) { rejected.push({ org, reason: 'dup_organization_name' }); continue; }
  const dom = domainOf(website);
  if (dom && seenDomain.has(dom)) { rejected.push({ org, reason: 'dup_website_domain' }); continue; }
  // Prefer rows with public email: heavier quality hit when missing.
  if (!email) quality -= 20;
  else quality += 12;
  if (out.length >= maxCand) break;
  seenOrg.add(normKey(org));
  if (dom) seenDomain.add(dom);
  const leadId = 'lr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  out.push({
    json: {
      date_found: now,
      source_name: 'Exa Lead Research',
      source_type: 'research_agent',
      source_url: source,
      organization_name: org,
      developer_type: String(c.developer_type || ''),
      lane,
      signal_summary: signal,
      capacity_mentioned: String(c.capacity_mentioned || ''),
      program_reference: String(c.program_reference || ''),
      location_mentioned: String(c.location_mentioned || city || region || country),
      public_email: email,
      public_phone: phone,
      public_website: website,
      review_status: 'New',
      outreach_status: 'Not contacted',
      lead_id: leadId,
      country,
      region_or_state: region,
      city,
      capacity_kwp: capacity === '' ? '' : String(capacity),
      source_channel: 'research',
      email_status: email ? 'unverified' : '',
      email_checked_at: '',
      quality_score: String(quality),
      filter_pass: filterPass,
      draft_subject: '',
      draft_body_text: '',
      draft_body_html: '',
      approved_to_send: 'FALSE',
      sent_at: '',
      twenty_company_id: '',
      research_brief: String(brief.user_prompt || ''),
      linkedin_url: String(c.linkedin_url || '').trim(),
      instagram_username: String(c.instagram_username || '').trim(),
      x_username: String(c.x_username || '').trim(),
      notes: (function () {
        let angle = String(c.suggested_angle || '').trim();
        const bad = /(supply|O\&M|subcontract|module|inverter sales|manufactur|co-develop|equipment sales|EPC partner for supply)/i;
        if (!angle || bad.test(angle)) {
          angle = 'Ask about carbon revenue on their ' + (String(c.capacity_mentioned || c.signal_summary || 'solar asset').slice(0, 80)) + ' - ecoWise digital MRV / climate finance only.';
        }
        const bits = [];
        const li = String(c.linkedin_url || '').trim();
        const ig = String(c.instagram_username || '').trim();
        const xu = String(c.x_username || '').trim();
        if (li) bits.push('linkedin:' + li);
        if (ig) bits.push('ig:@' + ig.replace(/^@/, ''));
        if (xu) bits.push('x:@' + xu.replace(/^@/, ''));
        return bits.length ? angle + ' | ' + bits.join(' ') : angle;
      })()
    }
  });
}
if (!out.length) {
  return [{
    json: {
      _empty: true,
      date_run: now,
      source_name: 'Exa Lead Research',
      source_url: 'research://exa',
      items_found: 0,
      status: 'ok_no_candidates',
      notes: 'rejected=' + rejected.slice(0, 8).map(r => (r.org || '?') + ':' + r.reason).join(' | ')
    }
  }];
}
return out;