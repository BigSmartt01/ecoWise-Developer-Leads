// Workflow: ecoWise Draft Outreach (lZO2wvNWYDfYmglg)
// Node: Select Rows Needing Draft

const cfgRows = $('Read Config').all().map(r => r.json);
const cfg = {};
for (const r of cfgRows) { if (r.key) cfg[String(r.key).trim()] = String(r.value ?? '').trim(); }
if (String(cfg.draft_enabled || 'true').toLowerCase() !== 'true') {
  return [{ json: { _has_candidates: false, notes: 'draft_enabled=FALSE' } }];
}
const maxRows = Math.max(1, Number(cfg.draft_max_rows || 8));
const requireEmail = String(cfg.require_public_email || 'false').toLowerCase() === 'true';
const fromName = cfg.draft_from_name || 'Ayodele';

const supRows = $('Read Suppression').all().map(r => r.json).filter(r => r && r.entry_key);
const supEmails = new Set();
const supDomains = new Set();
for (const s of supRows) {
  const k = String(s.entry_key || '').trim().toLowerCase();
  if (String(s.entry_type || '').toLowerCase() === 'email') supEmails.add(k);
  else if (k) supDomains.add(k.replace(/^www\./, ''));
}
const hostOf = u => {
  const s = String(u || '').trim().replace(/^https?:\/\//i, '');
  const h = s.split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  return h.indexOf('.') < 0 ? '' : h;
};
const isSupDom = h => { for (const d of supDomains) { if (h === d || h.endsWith('.' + d)) return true; } return false; };

const leads = $('Read Leads').all().map(r => r.json).filter(r => r && r.lead_id && r.organization_name);
const candidates = [];

for (const r of leads) {
  if (String(r.review_status || '').toLowerCase() === 'rejected') continue;
  if (String(r.filter_pass || '').toUpperCase() === 'FALSE') continue;
  if (String(r.draft_body_text || '').trim()) continue;
  const oStatus = String(r.outreach_status || '').trim().toLowerCase();
  if (oStatus && !['new', 'not contacted'].includes(oStatus)) continue;

  const email = String(r.public_email || '').trim().toLowerCase();
  if (requireEmail && !email) continue;
  if (email && (supEmails.has(email) || isSupDom(email.split('@')[1] || ''))) continue;
  const webHost = hostOf(r.public_website || '');
  if (webHost && isSupDom(webHost)) continue;

  const lane = String(r.lane || 'developer').trim().toLowerCase();
  const sig = String(r.signal_summary || '').trim();
  let seg = String(r.segment || '').trim().toUpperCase();
  if (sig.toLowerCase().includes('interconnected')) seg = 'B';
  else if (lane === 'c_and_i') seg = 'B';
  else if (lane === 'installer') seg = 'C';
  else if (!['A','B','C'].includes(seg)) seg = 'A';

  const loc = [r.city, r.region_or_state, r.country].filter(Boolean).join(', ') || r.location_mentioned || 'Nigeria';
  const tierRank = String(r.account_tier || '').includes('1') ? 3 : (String(r.account_tier || '').includes('2') ? 2 : 1);
  const priority = tierRank * 100 + (email ? 50 : 0) + (r.contact_first_name ? 25 : 0) + Number(r.quality_score || 0);

  candidates.push({
    priority,
    json: {
      _has_candidates: true,
      lead_id: r.lead_id,
      organization_name: r.organization_name,
      account_tier: r.account_tier || 'Tier 2',
      lane,
      segment: seg,
      location: loc,
      capacity_mentioned: r.capacity_mentioned || (r.capacity_kwp ? r.capacity_kwp + ' kWp' : ''),
      program_reference: r.program_reference || '',
      signal_summary: sig,
      company_about: r.company_about || '',
      contact_first_name: r.contact_first_name || '',
      contact_role: r.contact_role || '',
      from_name: fromName
    }
  });
}

candidates.sort((a, b) => b.priority - a.priority);
const picked = candidates.slice(0, maxRows).map(c => ({ json: c.json }));
if (!picked.length) {
  return [{ json: { _has_candidates: false, notes: 'no_undrafted_eligible_leads' } }];
}
return picked;
