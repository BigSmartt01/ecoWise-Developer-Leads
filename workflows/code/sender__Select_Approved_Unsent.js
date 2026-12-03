// Why Code: pick approved unsent rows; mark whether live QEV verify is needed.
const cfgRows = $('Read Config').all().map(i => i.json);
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
if (String(cfg.sender_enabled || 'FALSE').toUpperCase() !== 'TRUE') {
  return [{ json: { _empty: true, notes: 'sender_enabled=FALSE' } }];
}
const verifyOn = String(cfg.email_verification_enabled || 'FALSE').toUpperCase() === 'TRUE';
const rows = $input.all().map(i => i.json);
const out = [];
for (const r of rows) {
  if (String(r.approved_to_send || '').toUpperCase() !== 'TRUE') continue;
  if (String(r.outreach_status || '').toLowerCase() === 'sent') continue;
  const email = String(r.public_email || '').trim();
  const subject = String(r.draft_subject || '').trim();
  const html = String(r.draft_body_html || r.draft_body_text || '').trim();
  if (!email || !subject || !html) continue;
  const status = String(r.email_status || 'unverified').toLowerCase();
  const alreadyOk = status === 'valid' || status === 'catch_all_ok';
  if (verifyOn && (status === 'invalid' || status === 'rejected')) continue;
  out.push({
    json: {
      ...r,
      _verify_on: verifyOn,
      _needs_verify: verifyOn && !alreadyOk,
      _from_name: cfg.draft_from_name || 'ecoWise by Vectar',
      _reply_to: cfg.draft_reply_to || 'support@vectar.io'
    }
  });
}
return out.slice(0, 10);