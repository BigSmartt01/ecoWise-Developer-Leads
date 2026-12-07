// Workflow: ecoWise Crawl4AI Enrich (3KYjBPAVPY5pvQ3f)
// Node: Select Leads Needing Enrichment

const cfgRows = $('Read Config').all().map(r => r.json);
const cfg = {};
for (const r of cfgRows) { if (r.key) cfg[String(r.key).trim()] = String(r.value ?? '').trim(); }
if (String(cfg.enrich_enabled || 'true').toLowerCase() !== 'true') {
  return [{ json: { _has_candidates: false, notes: 'enrich_enabled=FALSE' } }];
}
const maxRows = Math.max(1, Number(cfg.enrich_max_rows || 8));
const recheckDays = Math.max(1, Number(cfg.enrich_recheck_days || 30));
const cutoffMs = Date.now() - recheckDays * 86400 * 1000;

const supRows = $('Read Suppression').all().map(r => r.json).filter(r => r && r.entry_key);
const supDomains = new Set();
for (const s of supRows) {
  if (String(s.entry_type || '').toLowerCase() !== 'email') supDomains.add(String(s.entry_key).trim().toLowerCase().replace(/^www\./, ''));
}
const hostOf = u => {
  const s = String(u || '').trim().replace(/^https?:\/\//i, '');
  const h = s.split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  return h.indexOf('.') < 0 ? '' : h;
};
const originOf = u => {
  const m = String(u || '').trim().match(/^(https?:\/\/[^/?#]+)/i);
  return m ? m[1].replace(/\/+$/, '') : '';
};
const isSup = h => { for (const d of supDomains) { if (h === d || h.endsWith('.' + d)) return true; } return false; };

const leads = $('Read Leads').all().map(r => r.json).filter(r => r && r.lead_id && r.organization_name);
const candidates = [];

for (const r of leads) {
  if (String(r.review_status || '').toLowerCase() === 'rejected') continue;
  const web = String(r.public_website || '').trim();
  if (!web || !/^https?:\/\//i.test(web)) continue;
  const h = hostOf(web);
  if (!h || isSup(h) || /(linkedin|facebook|instagram|twitter|x|youtube)\.com$/i.test(h)) continue;

  const enrichedAt = String(r.enriched_at || '').trim();
  if (enrichedAt) {
    const t = Date.parse(enrichedAt);
    if (!isNaN(t) && t > cutoffMs) continue;
  }

  const missingEmail = !String(r.public_email || '').trim();
  const missingPerson = !String(r.contact_first_name || '').trim();
  const missingAbout = !String(r.company_about || '').trim();
  if (!missingEmail && !missingPerson && !missingAbout && enrichedAt) continue;

  const origin = originOf(web) || ('https://' + h);
  const urls = Array.from(new Set([
    web.replace(/\/+$/, ''),
    origin + '/contact',
    origin + '/about',
    origin + '/team'
  ]));

  const tierRank = String(r.account_tier || '').includes('1') ? 3 : (String(r.account_tier || '').includes('2') ? 2 : 1);
  const priority = tierRank * 100 + (missingEmail ? 40 : 0) + (missingPerson ? 25 : 0) + Number(r.quality_score || 0);

  candidates.push({
    priority,
    json: {
      _has_candidates: true,
      lead_id: r.lead_id,
      organization_name: r.organization_name,
      public_website: web,
      website_host: h,
      enrich_urls: urls,
      contact_first_name: String(r.contact_first_name || '').trim(),
      contact_last_name: String(r.contact_last_name || '').trim(),
      contact_role: String(r.contact_role || '').trim(),
      contact_linkedin_url: String(r.contact_linkedin_url || '').trim(),
      public_email: String(r.public_email || '').trim().toLowerCase(),
      email_type: String(r.email_type || '').trim(),
      email_status: String(r.email_status || '').trim(),
      public_phone: String(r.public_phone || '').trim(),
      linkedin_url: String(r.linkedin_url || '').trim(),
      instagram_username: String(r.instagram_username || '').trim(),
      x_username: String(r.x_username || '').trim(),
      company_about: String(r.company_about || '').trim()
    }
  });
}

candidates.sort((a, b) => b.priority - a.priority);
const picked = candidates.slice(0, maxRows).map(c => ({ json: c.json }));
if (!picked.length) {
  return [{ json: { _has_candidates: false, notes: 'all_leads_enriched_within_' + recheckDays + 'd_or_missing_website' } }];
}
return picked;
