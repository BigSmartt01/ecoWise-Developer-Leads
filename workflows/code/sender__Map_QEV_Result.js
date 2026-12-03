// Why Code: normalize QuickEmailVerification result onto the lead row.
const lead = $('Needs QEV Verify?').item.json;
const res = $input.first().json || {};
const raw = String(res.result || res.status || '').toLowerCase();
let email_status = 'unknown';
if (raw === 'valid') email_status = 'valid';
else if (raw === 'invalid') email_status = 'invalid';
else if (raw === 'unknown') email_status = 'unknown';
else if (String(res.disposable || '').toLowerCase() === 'true') email_status = 'invalid';
else if (String(res.accept_all || res.acceptAll || '').toLowerCase() === 'true') email_status = 'catch_all_ok';
const safe = String(res.safe_to_send || res.safeToSend || '').toLowerCase();
if (safe === 'true' && email_status === 'unknown') email_status = 'valid';
if (safe === 'false' && email_status === 'valid') email_status = 'invalid';
return [{
  json: {
    ...lead,
    email_status,
    email_checked_at: new Date().toISOString(),
    _qev_result: raw,
    _qev_reason: String(res.reason || res.message || '')
  }
}];