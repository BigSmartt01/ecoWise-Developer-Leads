// Why Code: pick leads that have a real company website and are missing public contact fields;
// expand that site into contact/about crawl targets. Rows with no own website are skipped,
// because crawling a press/government source page yields the publisher's email, not the lead's.
// NOTE: n8n's Code sandbox has no global URL class, so parsing is done with plain strings.
const cfgRows = $('Read Config').all().map(i => i.json);
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
if (String(cfg.enrich_enabled || 'TRUE').toUpperCase() === 'FALSE') {
  return [{ json: { _empty: true, notes: 'enrich_enabled=FALSE' } }];
}
const maxRows = Math.max(1, Math.min(25, Number(cfg.enrich_max_rows || 10)));

function splitUrl(raw) {
  let s = String(raw || '').trim();
  if (!s) return null;
  s = s.replace(/^https?:\/\//i, '');
  const m = s.match(/^([^\/?#]+)([^?#]*)/);
  if (!m) return null;
  const host = String(m[1] || '').toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  if (!host || host.indexOf('.') < 0) return null;
  const path = String(m[2] || '').replace(/\/$/, '');
  return { host, origin: 'https://' + host, path };
}
function normalizeSite(raw) {
  const o = splitUrl(raw);
  return o ? (o.origin + o.path) : '';
}
function hostOf(raw) {
  const o = splitUrl(raw);
  return o ? o.host : '';
}
function absUrl(base, path) {
  const o = splitUrl(base);
  return o ? (o.origin + path) : '';
}

// A lead's "website" must be its own domain. Social, directory, government and press hosts are not crawl targets.
const BAD_HOST = /(^|\.)(linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|google\.[a-z.]+|gov\.[a-z.]+|vanguardngr\.com|africaoutlookmag\.com|gogla\.org|globalsolarcouncil\.org)$/i;

function leadKey(org, site) {
  let h = 0;
  const s = String(org || '').toLowerCase() + '|' + String(site || '').toLowerCase();
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 'lead_' + h.toString(36);
}

const out = [];
for (const r of $input.all().map(i => i.json)) {
  const org = String(r.organization_name || '').trim();
  if (!org) continue;
  const website = String(r.public_website || '').trim();
  const site = normalizeSite(website);
  if (!site) continue;
  const host = hostOf(site);
  if (!host || BAD_HOST.test(host)) continue;

  const email = String(r.public_email || '').trim();
  const phone = String(r.public_phone || '').trim();
  const linkedin = String(r.linkedin_url || '').trim();
  const ig = String(r.instagram_username || '').trim();
  const x = String(r.x_username || '').trim();
  const missing = !email || !phone || !linkedin || !ig || !x;
  if (!missing) continue;

  const urls = [];
  const push = (u) => {
    const s = String(u || '').trim();
    if (s && urls.indexOf(s) === -1) urls.push(s);
  };
  push(site);
  for (const path of ['/contact', '/contact-us', '/contactus', '/about', '/about-us', '/company', '/team', '/en/contact']) {
    push(absUrl(site, path));
  }

  out.push({
    json: {
      ...r,
      lead_id: String(r.lead_id || '').trim() || leadKey(org, site),
      enrich_urls: urls.slice(0, 8),
      enrich_site: site,
      _needs_email: !email,
      _needs_phone: !phone,
      _needs_website: !website,
      _needs_linkedin: !linkedin,
      _needs_instagram: !ig,
      _needs_x: !x
    }
  });
}
if (!out.length) {
  return [{ json: { _empty: true, notes: 'No leads with an enrichable company website need enrichment' } }];
}
return out.slice(0, maxRows);
