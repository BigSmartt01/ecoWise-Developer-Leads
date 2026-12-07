// Workflow: ecoWise Outreach Sender (QYQXdFKp4X1vGOyL)
// Node: Normalize Send Context

// Why Code: merges QEV verdict, parses semicolon CC list, builds dual inline CTAs (1-page estimate + prefilled Cal.com/Calendly booking link), and renders pure-white executive ecoWise HTML with logo ONLY in signature.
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
const rawBookingUrl = /^https:\/\//i.test(cfg.booking_url || '') ? cfg.booking_url.trim() : '';
const touchNum = Number(base.next_touch_count || 1);

const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Ensure subject is never bland all-lowercase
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
    // Pure white scannable visual strip with thin #FF6600 left accent (zero box fill, zero newsletter feel)
    const rowsHtml = lines.map(line => {
      const cleanLine = line.replace(/^[•\-\*]\s+/, '');
      const colonIdx = cleanLine.indexOf(':');
      let formatted = esc(cleanLine);
      if (colonIdx > 1 && colonIdx < 56) {
        const label = esc(cleanLine.slice(0, colonIdx + 1));
        const rest = esc(cleanLine.slice(colonIdx + 1).trim());
        formatted = '<strong style="color:#111111;font-weight:600;">' + label + '</strong> ' + rest;
      }
      return '<tr><td valign="top" style="padding:4px 8px 6px 0;color:#FF6600;font-size:13px;line-height:1.55;font-weight:700;">&#9679;</td>' +
             '<td valign="top" style="padding:4px 0 6px 0;' + font + 'font-size:14.5px;line-height:1.6;color:#27272A;">' + formatted + '</td></tr>';
    }).join('');
    bodyHtmlParts.push(
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px 0;border-left:3px solid #FF6600;padding-left:14px;">' +
      rowsHtml +
      '</table>'
    );
  } else {
    const pHtml = esc(blk).replace(/\n/g, '<br>');
    const color = (idx === 0 || idx === 1) ? '#111111' : '#27272A';
    const margin = (idx === 0 && /^hi\s+/i.test(blk)) ? '0 0 12px 0' : '0 0 15px 0';
    bodyHtmlParts.push(
      '<p style="margin:' + margin + ';' + font + 'font-size:15px;line-height:1.65;color:' + color + ';">' + pHtml + '</p>'
    );
  }
}

// Dual personal inline CTAs on Touch 1 & Touch 2 (Estimate + Call Booking with auto-prefilled lead context)
let ctaHtml = '';
if (touchNum <= 2) {
  const links = [];
  const org = base.organization_name || 'our solar site';
  if (replyTo) {
    const estSubj = encodeURIComponent('Re: ' + subject);
    const estBody = encodeURIComponent('Hi ' + fromName.split(' ')[0] + ',\n\nPlease send over the 1-page carbon revenue estimate for ' + org + '.\n');
    const estHref = 'mailto:' + encodeURIComponent(replyTo) + '?subject=' + estSubj + '&body=' + estBody;
    links.push('<a href="' + estHref + '" style="color:#FF6600;font-weight:600;text-decoration:none;border-bottom:1.5px solid #FF6600;padding-bottom:1px;">Send me the 1-page estimate &rarr;</a>');
  }
  let bookHref = '';
  if (rawBookingUrl) {
    const sep = rawBookingUrl.includes('?') ? '&' : '?';
    const noteText = 'ecoWise Carbon Revenue Call - ' + org + (base.lead_id ? ' (' + base.lead_id + ')' : '');
    bookHref = rawBookingUrl + sep + 'email=' + encodeURIComponent(to) + '&notes=' + encodeURIComponent(noteText);
  } else if (replyTo) {
    const callSubj = encodeURIComponent('20-Min Call: ecoWise Carbon Revenue for ' + org);
    const callBody = encodeURIComponent('Hi ' + fromName.split(' ')[0] + ',\n\nI would like to book a quick 20-minute call with the ecoWise programs team regarding ' + org + '. Here are two times that work for me:\n\n1. \n2. \n');
    bookHref = 'mailto:' + encodeURIComponent(replyTo) + '?subject=' + callSubj + '&body=' + callBody;
  }
  if (bookHref) {
    links.push('<a href="' + esc(bookHref) + '" style="color:#111111;font-weight:600;text-decoration:none;border-bottom:1.5px solid #D4D4D8;padding-bottom:1px;">Book a 20-min call &rarr;</a>');
  }
  if (links.length) {
    ctaHtml = '<p style="margin:2px 0 22px 0;' + font + 'font-size:14.5px;line-height:1.7;">' + links.join('&nbsp;&nbsp;&middot;&nbsp;&nbsp;') + '</p>';
  }
}

// NO duplicate top logo — just a whisper-clean 36px ecoWise #FF6600 accent mark at top, keeping the logo strictly in the signature!
const topAccentHtml = '<div style="width:36px;height:3px;background-color:#FF6600;border-radius:2px;margin:0 0 16px 0;font-size:0;line-height:0;">&nbsp;</div>';

// Crisp ecoWise signature (logo says it all — zero duplicate company text)
const footerLogoHtml = logoUrl
  ? '<div style="margin-top:10px;"><img src="' + esc(logoUrl) + '" alt="ecoWise by Vectar" width="132" style="display:block;border:0;height:auto;width:132px;max-width:132px;font-family:Arial,sans-serif;font-size:15px;font-weight:700;color:#FF6600;"></div>'
  : '<div style="margin-top:6px;font-size:14px;font-weight:700;color:#FF6600;">ecoWise by Vectar</div>';

const html =
  '<div style="background-color:#FFFFFF;max-width:580px;margin:0;padding:8px 4px;' + font + 'color:#18181B;">' +
  topAccentHtml +
  bodyHtmlParts.join('') +
  ctaHtml +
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
