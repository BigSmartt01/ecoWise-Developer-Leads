// Workflow: ecoWise Outreach Sender (QYQXdFKp4X1vGOyL)
// Node: Normalize Send Context

// Why Code: merges QEV verdict, parses semicolon CC list, strips any legacy sign-offs, and renders the branded ecoWise (#FF6600) executive HTML email.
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
const ccList = Array.from(new Set(
  String(cfg.sender_cc_emails || '')
    .split(/[;,]/)
    .map(s => s.trim().toLowerCase())
    .filter(s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s !== to)
)).join(',');

const fromName = cfg.draft_from_name || 'Smart Ayodele';
const replyTo = cfg.draft_reply_to || '';
const logoUrl = /^https:\/\//i.test(cfg.email_logo_url || '') ? cfg.email_logo_url : '';
const touchNum = Number(base.next_touch_count || 1);

const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Clean any legacy sign-off / footer lines so there is NEVER a double sign-off
let rawBody = String(base.active_body || '').replace(/\r/g, '').trim();
for (let pass = 0; pass < 4; pass++) {
  rawBody = rawBody
    .replace(/\n+\s*(reply\s+stop|reply\s+"?no\s+thanks"?|if\s+this\s+is\s+not\s+relevant)[^\n]*$/i, '')
    .replace(/\n+\s*vectar\s+energy[^\n]*$/i, '')
    .replace(/\n+\s*ecowise\s+by\s+vectar[^\n]*$/i, '')
    .replace(/\n+\s*(best|regards|warm\s+regards|kind\s+regards|thanks),?\s*$/i, '')
    .replace(/\n+\s*(smart\s+)?ayodele\s*$/i, '')
    .trim();
}
const fnRe = new RegExp('\\n+\\s*' + fromName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i');
rawBody = rawBody.replace(fnRe, '').trim();

// Split into structured paragraphs; if legacy single-blob paragraph, split cleanly into Hook / Proof / CTA
let paras = rawBody.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
if (paras.length === 1) {
  const sents = paras[0].match(/[^.!?]+[.!?]+(?:\s|$)/g) || [paras[0]];
  if (sents.length >= 4) {
    paras = [
      sents.slice(0, 2).join('').trim(),
      sents.slice(2, -1).join('').trim(),
      sents.slice(-1).join('').trim()
    ].filter(Boolean);
  } else if (sents.length === 3) {
    paras = sents.map(s => s.trim());
  }
}

// Render body paragraphs with an ecoWise solar-orange (#FF6600) proof highlight on paragraph 2 for Touch 1
const bodyHtmlParts = [];
for (let idx = 0; idx < paras.length; idx++) {
  const pHtml = esc(paras[idx]).replace(/\n/g, '<br>');
  if (touchNum === 1 && paras.length >= 3 && idx === 1) {
    bodyHtmlParts.push(
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px 0;">' +
      '<tr><td style="background-color:#FFF7F0;border-left:3px solid #FF6600;border-radius:0 6px 6px 0;padding:14px 16px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:14.5px;line-height:1.65;color:#1F2937;">' +
      pHtml +
      '</td></tr></table>'
    );
  } else {
    bodyHtmlParts.push(
      '<p style="margin:0 0 16px 0;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#1F2937;">' +
      pHtml +
      '</p>'
    );
  }
}

// Clean zero-redirect mailto CTA button on Touch 1 & Touch 2
let ctaHtml = '';
if (touchNum <= 2 && replyTo) {
  const mailtoSubj = encodeURIComponent('Re: ' + String(base.active_subject || 'ecoWise carbon revenue estimate'));
  const mailtoBody = encodeURIComponent('Hi ' + fromName.split(' ')[0] + ',\n\nPlease send over the 1-page carbon revenue estimate for ' + (base.organization_name || 'our solar portfolio') + '.\n');
  const mailtoHref = 'mailto:' + encodeURIComponent(replyTo) + '?subject=' + mailtoSubj + '&body=' + mailtoBody;
  ctaHtml =
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 22px 0;">' +
    '<tr><td align="left" bgcolor="#FF6600" style="border-radius:6px;">' +
    '<a href="' + mailtoHref + '" style="display:inline-block;padding:11px 20px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:6px;">Request Your 1-Page Revenue Estimate</a>' +
    '</td></tr></table>';
}

const headerLogo = logoUrl
  ? '<img src="' + esc(logoUrl) + '" alt="ecoWise by Vectar" width="136" style="display:block;border:0;height:auto;width:136px;max-width:136px;font-family:Arial,sans-serif;font-size:18px;font-weight:700;color:#FF6600;">'
  : '<span style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;color:#FF6600;">ecoWise</span>';

const footerLogo = logoUrl
  ? '<div style="margin-top:10px;"><img src="' + esc(logoUrl) + '" alt="ecoWise by Vectar" width="124" style="display:block;border:0;height:auto;width:124px;max-width:124px;font-family:Arial,sans-serif;font-size:15px;font-weight:700;color:#FF6600;"></div>'
  : '<div style="margin-top:4px;font-size:13px;font-weight:600;color:#FF6600;">ecoWise by Vectar</div>';

const html =
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F9F7F4;padding:20px 12px;">' +
  '<tr><td align="center">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #ECEAE4;border-radius:10px;overflow:hidden;">' +
  '<tr><td height="4" style="background-color:#FF6600;font-size:0;line-height:0;">&nbsp;</td></tr>' +
  '<tr><td style="padding:20px 28px 16px 28px;border-bottom:1px solid #F3F0EB;">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
  '<td align="left" valign="middle">' + headerLogo + '</td>' +
  '<td align="right" valign="middle"><span style="display:inline-block;background-color:#FFF3EB;color:#C2410C;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:600;letter-spacing:0.3px;padding:4px 10px;border-radius:999px;border:1px solid #FFD8BF;">Gold Standard &middot; GS23750</span></td>' +
  '</tr></table>' +
  '</td></tr>' +
  '<tr><td style="padding:24px 28px 10px 28px;">' +
  bodyHtmlParts.join('') +
  ctaHtml +
  '</td></tr>' +
  '<tr><td style="padding:0 28px 22px 28px;">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #F3F0EB;padding-top:16px;">' +
  '<tr><td style="padding-top:16px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;">' +
  '<div style="font-size:14.5px;font-weight:600;color:#111827;line-height:1.4;">' + esc(fromName) + '</div>' +
  '<div style="font-size:12.5px;color:#6B7280;line-height:1.4;margin-top:2px;">Climate Finance &amp; Developer Partnerships</div>' +
  footerLogo +
  '<div style="margin-top:14px;font-size:11.5px;color:#9CA3AF;line-height:1.5;">Gold Standard PoA GS23750 &middot; Audited by SustainCERT &middot; If carbon finance isn&#39;t a priority right now, just reply &ldquo;no thanks&rdquo; and I won&#39;t follow up.</div>' +
  '</td></tr></table>' +
  '</td></tr>' +
  '</table>' +
  '</td></tr></table>';

return [{
  json: {
    ...base,
    email_status: status || base.email_status,
    _safe_to_send: safe,
    cc_list: ccList,
    from_name: fromName,
    reply_to: replyTo,
    active_body_html: html
  }
}];
