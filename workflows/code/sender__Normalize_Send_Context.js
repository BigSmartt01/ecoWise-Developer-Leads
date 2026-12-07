// Workflow: ecoWise Outreach Sender (QYQXdFKp4X1vGOyL)
// Node: Normalize Send Context

// Why Code: merges QEV verdict, builds semicolon CC list, strips legacy sign-offs, and renders a free, pure-white, visually scannable ecoWise (#FF6600) personal email (zero newsletter boxes).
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

// Ensure subject is never stuck in bland all-lowercase (even for older drafts)
let subject = String(base.active_subject || '').trim();
if (subject && subject === subject.toLowerCase()) {
  subject = subject.replace(/\b([a-z])/g, m => m.toUpperCase());
}

// Strip any legacy sign-off / footer lines so there is NEVER a double sign-off
let rawBody = String(base.active_body || '').replace(/\r/g, '').trim();
for (let pass = 0; pass < 4; pass++) {
  rawBody = rawBody
    .replace(/\n+\s*(reply\s+stop|not\s+a\s+priority|if\s+this\s+is\s+not\s+relevant|if\s+carbon\s+finance)[^\n]*$/i, '')
    .replace(/\n+\s*vectar\s+energy[^\n]*$/i, '')
    .replace(/\n+\s*ecowise\s+by\s+vectar[^\n]*$/i, '')
    .replace(/\n+\s*(best|regards|warm\s+regards|kind\s+regards|thanks),?\s*$/i, '')
    .replace(/\n+\s*(smart\s+)?ayodele\s*$/i, '')
    .trim();
}
const fnRe = new RegExp('\\n+\\s*' + fromName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i');
rawBody = rawBody.replace(fnRe, '').trim();

const font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
let blocks = rawBody.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);

// Split greeting onto its own airy opening line if glued onto paragraph 1
if (blocks.length && /^hi\s+[^,\n]{1,50},\s+\S/i.test(blocks[0])) {
  const m = blocks[0].match(/^(hi\s+[^,\n]{1,50},)\s+([\s\S]+)$/i);
  if (m) blocks = [m[1].trim(), m[2].trim(), ...blocks.slice(1)];
}

const bodyHtmlParts = [];
for (let idx = 0; idx < blocks.length; idx++) {
  const blk = blocks[idx];
  const lines = blk.split(/\n/).map(l => l.trim()).filter(Boolean);
  const isBulletBlock = lines.length >= 2 && lines.every(l => /^[•\-\*]\s+/.test(l));

  if (isBulletBlock) {
    // Clean, open, pure-white scannable strip with thin #FF6600 left accent (NO box background, NO newsletter feel)
    const rowsHtml = lines.map(line => {
      const cleanLine = line.replace(/^[•\-\*]\s+/, '');
      const colonIdx = cleanLine.indexOf(':');
      let formatted = esc(cleanLine);
      if (colonIdx > 1 && colonIdx < 52) {
        const label = esc(cleanLine.slice(0, colonIdx + 1));
        const rest = esc(cleanLine.slice(colonIdx + 1).trim());
        formatted = '<strong style="color:#111111;font-weight:600;">' + label + '</strong> ' + rest;
      }
      return '<tr><td valign="top" style="padding:4px 8px 6px 0;color:#FF6600;font-size:14px;line-height:1.5;font-weight:700;">&#9679;</td>' +
             '<td valign="top" style="padding:4px 0 6px 0;' + font + 'font-size:14.5px;line-height:1.6;color:#27272A;">' + formatted + '</td></tr>';
    }).join('');
    bodyHtmlParts.push(
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px 0;border-left:3px solid #FF6600;padding-left:14px;">' +
      rowsHtml +
      '</table>'
    );
  } else {
    const pHtml = esc(blk).replace(/\n/g, '<br>');
    // Make the very first hook sentence slightly sharper (#111111) for instant visual pull
    const color = (idx === 0 || idx === 1) ? '#111111' : '#27272A';
    const margin = (idx === 0 && /^hi\s+/i.test(blk)) ? '0 0 12px 0' : '0 0 15px 0';
    bodyHtmlParts.push(
      '<p style="margin:' + margin + ';' + font + 'font-size:15px;line-height:1.65;color:' + color + ';">' + pHtml + '</p>'
    );
  }
}

// Subtle personal inline reply link (NO chunky marketing button)
let ctaLinkHtml = '';
if (touchNum <= 2 && replyTo) {
  const mailtoSubj = encodeURIComponent('Re: ' + subject);
  const mailtoBody = encodeURIComponent('Hi ' + fromName.split(' ')[0] + ',\n\nYes, please send over the 1-page revenue estimate for ' + (base.organization_name || 'our solar site') + '.\n');
  const mailtoHref = 'mailto:' + encodeURIComponent(replyTo) + '?subject=' + mailtoSubj + '&body=' + mailtoBody;
  ctaLinkHtml =
    '<p style="margin:2px 0 22px 0;' + font + 'font-size:14.5px;line-height:1.5;">' +
    '<a href="' + mailtoHref + '" style="color:#FF6600;font-weight:600;text-decoration:none;border-bottom:1.5px solid #FF6600;padding-bottom:1px;">Send me the 1-page estimate &rarr;</a>' +
    '</p>';
}

// Subtle top ecoWise brand cue (pure white, minimalist, zero banner)
const topBrandHtml = logoUrl
  ? '<div style="margin:0 0 18px 0;">' +
    '<img src="' + esc(logoUrl) + '" alt="ecoWise by Vectar" width="114" style="display:block;border:0;height:auto;width:114px;max-width:114px;font-family:Arial,sans-serif;font-size:16px;font-weight:700;color:#FF6600;">' +
    '<div style="width:42px;height:2px;background-color:#FF6600;margin-top:8px;font-size:0;line-height:0;">&nbsp;</div>' +
    '</div>'
  : '<div style="width:42px;height:2px;background-color:#FF6600;margin:0 0 18px 0;font-size:0;line-height:0;">&nbsp;</div>';

// Minimalist logo-only footer (NO duplicate "Vectar Energy / ecoWise" text — logo says it all)
const footerLogoHtml = logoUrl
  ? '<div style="margin-top:10px;"><img src="' + esc(logoUrl) + '" alt="ecoWise by Vectar" width="124" style="display:block;border:0;height:auto;width:124px;max-width:124px;font-family:Arial,sans-serif;font-size:15px;font-weight:700;color:#FF6600;"></div>'
  : '<div style="margin-top:6px;font-size:14px;font-weight:700;color:#FF6600;">ecoWise by Vectar</div>';

const html =
  '<div style="background-color:#FFFFFF;max-width:580px;margin:0;padding:8px 4px;' + font + 'color:#18181B;">' +
  topBrandHtml +
  bodyHtmlParts.join('') +
  ctaLinkHtml +
  '<div style="margin-top:22px;padding-top:14px;border-top:1px solid #F1F1F1;">' +
  '<div style="font-size:14.5px;font-weight:600;color:#111111;line-height:1.4;">' + esc(fromName) + '</div>' +
  '<div style="font-size:12.5px;color:#6B7280;line-height:1.4;margin-top:2px;">Climate Finance &amp; Developer Partnerships</div>' +
  footerLogoHtml +
  '<div style="margin-top:14px;font-size:11.5px;color:#9CA3AF;line-height:1.5;">Not a priority right now? Just reply &ldquo;no thanks&rdquo; and I will close the loop.</div>' +
  '</div>' +
  '</div>';

return [{
  json: {
    ...base,
    active_subject: subject,
    email_status: status || base.email_status,
    _safe_to_send: safe,
    cc_list: ccList,
    from_name: fromName,
    reply_to: replyTo,
    active_body_html: html
  }
}];
