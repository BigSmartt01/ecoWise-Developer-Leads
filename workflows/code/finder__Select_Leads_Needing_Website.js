// Workflow: ecoWise Website Finder (5H7pHyoUJr3mjVc1)
// Node: Select Leads Needing Website

// Why Code: select leads missing a real company website (including social URLs stuck in public_website), prioritize Tier 1, and respect website_status.
const cfgRows = $('Read Config').all().map(i => i.json || {});
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (k && k !== 'key') cfg[k] = String(r.value ?? '').trim();
}
if (String(cfg.website_finder_enabled || 'TRUE').toUpperCase() === 'FALSE') {
  return [{ json: { _empty: true, notes: 'website_finder_enabled=FALSE' } }];
}
const cap = Math.max(1, Math.min(50, Number(cfg.website_finder_max_rows || 10)));
const SOCIAL_OR_DIR = /(^|\.)(linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|google\.[a-z.]+|business\.site|linktr\.ee|gov\.ng|edu\.ng|punchng\.com|vanguardngr\.com|ecofinagency\.com|esi-africa\.com)$/i;

function hostOf(u) {
  const s = String(u || '').trim().replace(/^https?:\/\//i, '');
  const h = s.split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  return h.indexOf('.') < 0 ? '' : h;
}
function clean(v) { return String(v ?? '').trim(); }
function locOf(o) {
  return clean(o.city) || clean(o.region_or_state) || clean(o.country) || 'Nigeria';
}

const leads = $('Read Leads').all().map(i => i.json || {});
const candidates = [];
for (const o of leads) {
  const org = clean(o.organization_name);
  const lid = clean(o.lead_id);
  if (!org || !lid) continue;
  if (clean(o.review_status).toLowerCase() === 'rejected') continue;
  const ws = clean(o.website_status).toLowerCase();
  if (ws === 'not_found' || ws === 'skipped') continue;

  const rawWeb = clean(o.public_website);
  const webHost = hostOf(rawWeb);
  const isRealSite = Boolean(webHost && !SOCIAL_OR_DIR.test(webHost));
  if (isRealSite && ws === 'found') continue;
  if (isRealSite && !ws) continue;

  // Rescue social URL if stuck in public_website (fixes Daystar dead-letter trap).
  let rescuedLinkedin = clean(o.linkedin_url);
  if (!rescuedLinkedin && /linkedin\.com\/company\//i.test(rawWeb)) rescuedLinkedin = rawWeb;

  const priority = clean(o.account_tier) === 'Tier 1' ? 0 : 1;
  candidates.push({
    priority,
    item: {
      json: Object.assign({}, o, {
        lead_id: lid,
        linkedin_url: rescuedLinkedin,
        finder_query: org + ' solar ' + locOf(o)
      })
    }
  });
}

candidates.sort((a, b) => a.priority - b.priority);
const picked = candidates.slice(0, cap).map(c => c.item);
if (!picked.length) return [{ json: { _empty: true, notes: 'no leads need a website' } }];
return picked;

