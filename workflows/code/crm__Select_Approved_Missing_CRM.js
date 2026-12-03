// Why Code: pick Approved leads with no twenty_company_id; map lane -> leadSegment.
const cfgRows = $('Read Config').all().map(i => i.json);
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
if (String(cfg.crm_sync_enabled || 'TRUE').toUpperCase() === 'FALSE') {
  return [{ json: { _empty: true, notes: 'crm_sync_enabled=FALSE' } }];
}
const baseUrl = String(cfg.twenty_base_url || '').replace(/\/$/, '');
if (!baseUrl) {
  return [{ json: { _empty: true, error: 'missing_twenty_base_url', notes: 'Set config.twenty_base_url to your Contabo Twenty origin, e.g. https://twenty.example.com' } }];
}
const laneMap = {
  developer: 'SOLAR_DEVELOPERS',
  asset_owner: 'ASSET_OWNERS',
  c_and_i: 'C_I_OWNERS',
  installer: 'INSTALLER'
};
const out = [];
for (const r of $input.all().map(i => i.json)) {
  const org = String(r.organization_name || '').trim();
  if (!org) continue;
  const review = String(r.review_status || '').trim().toLowerCase();
  const approvedToSend = String(r.approved_to_send || '').toUpperCase() === 'TRUE';
  // Either approval signal counts: review_status=Approved or approved_to_send=TRUE.
  if (!(review === 'approved' || approvedToSend)) continue;
  if (String(r.twenty_company_id || '').trim()) continue;
  const lane = String(r.lane || '').trim().toLowerCase();
  const leadSegment = laneMap[lane] || 'SOLAR_DEVELOPERS';
  let domainHost = String(r.public_website || '').trim();
  if (domainHost) {
    domainHost = domainHost.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].trim();
  }
  // Twenty REST expects LINKS shape for domainName (primaryLinkUrl), not a bare host string.
  const domainName = domainHost ? ('https://' + domainHost) : '';
  const capacity = r.capacity_kwp === '' || r.capacity_kwp == null ? null : Number(r.capacity_kwp);
  out.push({
    json: {
      ...r,
      twenty_base_url: baseUrl,
      leadSegment,
      domainName,
      estimatedCapacityKwp: Number.isFinite(capacity) ? capacity : null,
      state: String(r.region_or_state || '').trim(),
      linkedinUrl: String(r.linkedin_url || '').trim(),
      sourceUrl: String(r.source_url || '').trim()
    }
  });
}
if (!out.length) {
  return [{ json: { _empty: true, notes: 'No Approved rows missing twenty_company_id' } }];
}
return out.slice(0, 25);