// Workflow: ecoWise Developer Leads (xc2ywAuGsGgiPy0n)
// Node: Validate & Dedupe Candidates

const src = $('Check Content Hash').item.json;
const cfgRows = $('Read Config').all().map(r => r.json);
const cfg = {};
for (const r of cfgRows) { if (r.key) cfg[String(r.key).trim()] = String(r.value ?? '').trim(); }
const allowedLanes = new Set((cfg.lanes || 'developer,asset_owner,c_and_i,installer').split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
const minKw = Number(cfg.min_capacity_kwp || 10);
const maxKw = Number(cfg.max_capacity_kwp || 15000);
const minScore = Number(cfg.min_quality_score || 60);
const targetCountry = (cfg.country || 'Nigeria').trim();

const existingLeads = $('Read Existing Leads').all().map(r => r.json).filter(r => r && (r.lead_id || r.organization_name));
const normKey = s => String(s || '').toLowerCase().replace(/\b(limited|ltd|plc|nigeria|energy|power|solar|solutions|services|systems|group|africa|global|international|technologies|tech|company|co|inc)\b/g, '').replace(/[^a-z0-9]/g, '');
const hostOf = u => { try { return new URL(u.startsWith('http') ? u : 'https://' + u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };

const seenNames = new Set();
const seenHosts = new Set();
for (const r of existingLeads) {
  const k = normKey(r.organization_name); if (k) seenNames.add(k);
  const h = hostOf(r.public_website || ''); if (h) seenHosts.add(h);
}
const staticData = $getWorkflowStaticData('global');
if (!staticData.runSeen) staticData.runSeen = {};
const runId = $('Build Active Source List').first().json._run_id || 'manual';
if (staticData.lastRunId !== runId) { staticData.lastRunId = runId; staticData.runSeen = {}; }

const supRows = $('Read Suppression').all().map(r => r.json).filter(r => r && r.entry_key);
const supEmails = new Set();
const supDomains = new Set();
for (const s of supRows) {
  const k = String(s.entry_key || '').trim().toLowerCase();
  const t = String(s.entry_type || '').trim().toLowerCase();
  if (t === 'email') supEmails.add(k);
  else if (k) supDomains.add(k.replace(/^www\./, ''));
}
const isSupDomain = h => {
  if (!h) return false;
  for (const d of supDomains) { if (h === d || h.endsWith('.' + d)) return true; }
  return false;
};

const rawOut = $input.first().json.output || $input.first().json;
const cands = Array.isArray(rawOut?.candidates) ? rawOut.candidates : [];
const pageLower = String(src.page_text || '').toLowerCase();

const bannedOrgRe = /\b(ministry|federal government|state government|rural electrification agency|nerc|nigeria electrification project|university|polytechnic|college of education|teaching hospital|world bank|african development bank|afdb|usaid|giz|seforal|rocky mountain institute|renewable energy association|amda|africa minigrids? developers association|punch|vanguard|guardian|businessday|thisday|premium times|channels tv|reuters|bloomberg|all\s*on)\b/i;
const captionRe = /^(photo|image|figure|source|credit|left to right|l-r|a \d|the \d|nigeria'?s |how |why |top \d)/i;
const tier1Set = new Set(['arnergy','daystar','starsight','crossboundary','havenhill','husk','prado','darway','acob','rubitec','auxano','rensource','sosai','gve','powergen','sunking','lumos','engie','winch','kudura','nayo','cloudenergy','bluecamel','emeralde','manocapital']);

function normPhone(p) {
  const d = String(p || '').replace(/[^\d+]/g, '');
  if (!d) return '';
  let clean = '';
  if (/^\+234[789]\d{9}$/.test(d)) clean = d;
  else if (/^234[789]\d{9}$/.test(d)) clean = '+' + d;
  else if (/^0[789]\d{9}$/.test(d)) clean = '+234' + d.slice(1);
  else if (/^\+234[12]\d{7,8}$/.test(d)) clean = d;
  return clean ? "'" + clean : '';
}

const out = [];
const rejectedReasons = [];
const today = new Date().toISOString().slice(0, 10);

for (const c of cands) {
  const org = String(c.organization_name || '').trim().replace(/\s+/g, ' ');
  if (!org || org.length < 3 || org.length > 90) { rejectedReasons.push(org + ':bad_len'); continue; }
  if (bannedOrgRe.test(org) || captionRe.test(org)) { rejectedReasons.push(org + ':banned_or_caption'); continue; }
  const nk = normKey(org);
  if (!nk || nk.length < 3) { rejectedReasons.push(org + ':weak_key'); continue; }
  if (seenNames.has(nk) || staticData.runSeen[nk]) { rejectedReasons.push(org + ':duplicate'); continue; }

  let lane = String(c.lane || 'developer').trim().toLowerCase();
  if (!allowedLanes.has(lane)) { rejectedReasons.push(org + ':lane_' + lane); continue; }

  let website = String(c.public_website || '').trim();
  if (website && !/^https?:\/\//i.test(website)) website = 'https://' + website;
  const host = hostOf(website);
  if (host && (isSupDomain(host) || /\.(gov|edu)\.ng$/i.test(host) || /(facebook|linkedin|instagram|twitter|x|youtube)\.com$/i.test(host))) {
    website = '';
  }
  if (host && seenHosts.has(host)) { rejectedReasons.push(org + ':dup_host'); continue; }

  let email = String(c.public_email || '').trim().toLowerCase();
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !pageLower.includes(email))) email = '';
  if (email && (supEmails.has(email) || isSupDomain(email.split('@')[1] || ''))) email = '';

  const kw = (c.capacity_kwp !== null && c.capacity_kwp !== undefined && !isNaN(Number(c.capacity_kwp))) ? Number(c.capacity_kwp) : '';
  if (kw !== '' && (kw < minKw || kw > maxKw)) { rejectedReasons.push(org + ':kw_out_of_range_' + kw); continue; }

  const sig = String(c.signal_summary || '').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 180);
  const sigLower = sig.toLowerCase();
  let segment = String(c.segment || 'A').trim().toUpperCase();
  if (!['A','B','C'].includes(segment)) segment = 'A';
  if (sigLower.includes('interconnected')) segment = 'B';
  else if (lane === 'c_and_i') segment = 'B';
  else if (lane === 'installer') segment = 'C';

  let score = 55;
  if (lane === 'developer' || lane === 'asset_owner') score += 15;
  else if (lane === 'c_and_i') score += 12;
  else score += 8;
  if (kw !== '' && kw >= 50) score += 10;
  else if (kw !== '') score += 5;
  if (c.program_reference) score += 8;
  if (c.region_or_state || c.city) score += 5;
  if (website) score += 5;
  if (email) score += 7;
  if (tier1Set.has(nk)) score += 10;
  score = Math.min(100, Math.max(0, score));
  if (score < minScore) { rejectedReasons.push(org + ':low_score_' + score); continue; }

  const tier = (tier1Set.has(nk) || (kw !== '' && kw >= 250) || score >= 85) ? 'Tier 1' : (score >= 70 ? 'Tier 2' : 'Tier 3');
  const emailType = email ? (/^(info|sales|contact|hello|support|admin|office|enquiries|inquiries|projects|team|hr|careers|media|press)@/.test(email) ? 'role' : 'direct') : '';
  const leadId = 'crawl_' + today.replace(/-/g, '') + '_' + nk.slice(0, 16) + '_' + Math.random().toString(36).slice(2, 6);

  seenNames.add(nk);
  staticData.runSeen[nk] = true;
  if (host) seenHosts.add(host);

  out.push({
    json: {
      _is_candidate: true,
      lead_id: leadId,
      date_found: today,
      account_tier: tier,
      organization_name: org,
      lane,
      developer_type: String(c.developer_type || '').trim(),
      segment,
      country: String(c.country || targetCountry).trim() || targetCountry,
      region_or_state: String(c.region_or_state || '').trim(),
      city: String(c.city || '').trim(),
      location_mentioned: String(c.location_mentioned || '').trim(),
      capacity_kwp: kw === '' ? '' : String(kw),
      capacity_mentioned: String(c.capacity_mentioned || '').trim(),
      program_reference: String(c.program_reference || '').trim(),
      signal_summary: sig,
      source_channel: 'crawl',
      source_name: src.source_name,
      source_type: src.source_type,
      source_url: src.source_url,
      public_website: website,
      contact_first_name: String(c.contact_first_name || '').trim(),
      contact_last_name: String(c.contact_last_name || '').trim(),
      contact_role: String(c.contact_role || '').trim(),
      contact_linkedin_url: '',
      public_email: email,
      email_type: emailType,
      email_status: email ? 'unchecked' : '',
      email_checked_at: '',
      public_phone: normPhone(c.public_phone),
      linkedin_url: '',
      instagram_username: '',
      x_username: '',
      quality_score: String(score),
      filter_pass: 'TRUE',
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
}

if (out.length === 0) {
  return [{
    json: {
      _is_candidate: false,
      source_name: src.source_name,
      source_url: src.source_url,
      contentHash: src.contentHash,
      items_found: 0,
      status: 'no_new_candidates',
      notes: rejectedReasons.slice(0, 8).join(' | ') || 'zero_candidates_extracted'
    }
  }];
}
return out;
