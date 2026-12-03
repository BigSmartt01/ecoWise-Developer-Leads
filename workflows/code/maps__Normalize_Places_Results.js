// Why Code: map Places API (New) into lead rows; clean SEO display names; dedupe vs sheet.
const brief = $('Build Places Query').first().json;
const raw = $input.first().json || {};
const results = Array.isArray(raw.places) ? raw.places : [];
const existing = $('ReadExistingLeads').all().map(i => i.json);
function normKey(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function domainOf(u) {
  try {
    return String(u || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].toLowerCase();
  } catch (e) { return ''; }
}
const seenOrg = new Set(existing.map(r => normKey(r.organization_name)).filter(Boolean));
const seenDomain = new Set(existing.map(r => domainOf(r.public_website)).filter(Boolean));
const seenPlace = new Set();
for (const r of existing) {
  const n = String(r.notes || '');
  const m = n.match(/place_id=([A-Za-z0-9_-]+)/);
  if (m) seenPlace.add(m[1]);
}

function cleanOrgName(rawName) {
  let o = String(rawName || '').trim();
  if (!o) return '';
  if (o.includes('|')) {
    const parts = o.split('|').map(p => p.trim()).filter(Boolean);
    const good = parts.filter(p => {
      const pl = p.toLowerCase();
      if (/^(buy|best|top|cheap|solar inverter in nigeria|inverter in nigeria)\b/.test(pl)) return false;
      return /\b(ltd|limited|llc|inc|company|solar|energy|power|tech)\b/i.test(p) || parts.length === 1;
    });
    o = (good.length ? good[good.length - 1] : parts[parts.length - 1]);
  }
  o = o.replace(/^(solar inverter in nigeria|best solar|top solar|buy solar(?: panels)?)\s*[-:]?\s*/i, '').trim();
  o = o.replace(/\s+/g, ' ');
  return o;
}

const govRe = /(ministry|federal government|state government|local government|\bNERC\b|rural electrification agency|\bREA\b(?!\w))/i;
const now = new Date().toISOString();
const out = [];
const rejected = [];
for (const p of results) {
  const rawOrg = String((p.displayName && p.displayName.text) || p.displayName || p.name || '').trim();
  const org = cleanOrgName(rawOrg);
  const placeId = String(p.id || '').replace(/^places\//, '').trim();
  if (!org || !placeId) { rejected.push({ org: rawOrg, reason: 'missing_name_or_id' }); continue; }
  if (govRe.test(org)) { rejected.push({ org, reason: 'government_or_agency' }); continue; }
  if (seenPlace.has(placeId)) { rejected.push({ org, reason: 'dup_place_id' }); continue; }
  if (seenOrg.has(normKey(org))) { rejected.push({ org, reason: 'dup_organization_name' }); continue; }
  const website = String(p.websiteUri || '').trim();
  const dom = domainOf(website);
  if (dom && seenDomain.has(dom)) { rejected.push({ org, reason: 'dup_website_domain' }); continue; }
  const phone = String(p.nationalPhoneNumber || '').trim();
  const address = String(p.formattedAddress || '').trim();
  const mapsUrl = String(p.googleMapsUri || ('https://www.google.com/maps/place/?q=place_id:' + placeId));
  const leadId = 'mp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  seenOrg.add(normKey(org));
  if (dom) seenDomain.add(dom);
  seenPlace.add(placeId);
  out.push({
    json: {
      date_found: now,
      source_name: 'Google Places',
      source_type: 'maps',
      source_url: mapsUrl,
      organization_name: org,
      developer_type: 'EPC Contractor',
      lane: 'installer',
      signal_summary: 'Public Maps listing: ' + (p.types || []).slice(0, 4).join(', ') + (address ? (' @ ' + address) : ''),
      capacity_mentioned: '',
      program_reference: '',
      location_mentioned: address || brief.place,
      public_email: '',
      public_phone: phone,
      public_website: website,
      review_status: 'New',
      outreach_status: 'Not contacted',
      lead_id: leadId,
      country: brief.country || '',
      region_or_state: brief.region || '',
      city: brief.city || '',
      capacity_kwp: '',
      source_channel: 'maps',
      email_status: '',
      email_checked_at: '',
      quality_score: '55',
      filter_pass: 'TRUE',
      draft_subject: '',
      draft_body_text: '',
      draft_body_html: '',
      approved_to_send: 'FALSE',
      sent_at: '',
      twenty_company_id: '',
      research_brief: String(brief.query || ''),
      linkedin_url: '',
      instagram_username: '',
      x_username: '',
      notes: 'place_id=' + placeId + '; rating=' + (p.rating || '') + (rawOrg !== org ? ('; raw_name=' + rawOrg) : '')
    }
  });
  if (out.length >= Number(brief.maxCand || 8)) break;
}
if (!out.length) {
  return [{
    json: {
      _empty: true,
      date_run: now,
      source_name: 'Google Places',
      source_url: 'maps://places',
      items_found: 0,
      status: 'ok_no_candidates',
      notes: 'rejected=' + rejected.slice(0, 12).map(r => (r.org || '?') + ':' + r.reason).join(' | ') + '; error=' + String(raw.error && raw.error.message || raw.status || '')
    }
  }];
}
return out;
