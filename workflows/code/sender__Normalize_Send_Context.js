// Workflow: ecoWise Outreach Sender (QYQXdFKp4X1vGOyL)
// Node: Normalize Send Context

// Why Code: merges QEV verdict, builds CC list from config (semicolon separated), and renders the branded HTML email from the plain-text draft.
const base = $('Loop Approved').item.json;
const cfg = {};
for (const r of $('Read Config').all().map(x => x.json)) { if (r && r.key) cfg[String(r.key).trim()] = String(r.value ?? '').trim(); }

let status = String(base.email_status || '').trim().toLowerCase();
try {
  const qev = $('Map QEV Result').item.json;
  if (qev && qev.lead_id === base.lead_id && qev.email_status) status = String(qev.email_status).trim().toLowerCase();
} catch (e) {}
const verifyOn = Boolean(base._verify_on);
const allowCatchAll = Boolean(base._allow_catch_all);
const safe = !verifyOn || status === 'valid' || (allowCatchAll && status === 'catch_all_risky');

const to = String(base.public_email || '').toLowerCase();
const ccList = Array.from(new Set(String(cfg.sender_cc_emails || '').split(/[;,]/).map(s => s.trim().toLowerCase()).filter(s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s !== to))).join(',');

const fromName = cfg.draft_from_name || 'Ayodele';
const replyTo = cfg.draft_reply_to || '';
const logoUrl = /^https:\/\//i.test(cfg.email_logo_url || '') ? cfg.email_logo_url : '';

const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let body = String(base.active_body || '').replace(/\r/g, '').trim();
body = body.replace(/\n+\s*(reply stop[^\n]*)\s*$/i, '').replace(/\n+\s*vectar energy limited \(ecowise\)\s*$/i, '');
const fn = fromName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
body = body.replace(new RegExp('\\n+\\s*' + fn + '\\s*$', 'i'), '').trim();

const font = 'font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1a1a1a;';
const paras = body.split(/\n{2,}/).map(p => '<p style="margin:0 0 14px 0;">' + esc(p).replace(/\n/g, '<br>') + '</p>').join('');
const logoHtml = logoUrl ? '<p style="margin:10px 0 6px 0;"><img src="' + esc(logoUrl) + '" alt="ecoWise by Vectar Energy" width="170" style="display:block;border:0;height:auto;width:170px;"></p>' : '';
const sig = '<p style="margin:0;">' + esc(fromName) + '<br>Vectar Energy Limited (ecoWise)</p>' + logoHtml + '<p style="margin:8px 0 0 0;font-size:12px;color:#777777;">Reply stop if this is not relevant.</p>';
const html = '<div style="' + font + '">' + paras + sig + '</div>';

return [{ json: { ...base, email_status: status || base.email_status, _safe_to_send: safe, cc_list: ccList, from_name: fromName, reply_to: replyTo, active_body_html: html } }];
