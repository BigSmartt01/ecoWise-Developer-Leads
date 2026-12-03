// Why Code: choose incomplete draft rows with public email and filter_pass.
// Approved rows are included on purpose: approval gates sending, not drafting.
const cfgRows = $('Read Config').all().map(i => i.json);
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
if (String(cfg.draft_enabled || 'TRUE').toUpperCase() === 'FALSE') {
  return [{ json: { _empty: true, notes: 'draft_enabled=FALSE' } }];
}
const maxRows = Math.max(1, Math.min(25, Number(cfg.draft_max_rows || 10)));
const rows = $input.all().map(i => i.json);
const out = [];
for (const r of rows) {
  const org = String(r.organization_name || '').trim();
  const email = String(r.public_email || '').trim();
  if (!org || !email) continue;
  if (String(r.review_status || '').toLowerCase() === 'rejected') continue;
  if (String(r.outreach_status || '').toLowerCase() === 'sent') continue;
  if (String(r.filter_pass || 'TRUE').toUpperCase() === 'FALSE') continue;
  // Regenerate drafts that still carry retired template language (e.g. the old O&M paragraph).
  const stale = /running o&m on this site/i.test(String(r.draft_body_text || '') + ' ' + String(r.draft_body_html || ''));
  if (String(r.draft_subject || '').trim() && !stale) continue;
  out.push({ json: r });
}
return out.slice(0, maxRows);
