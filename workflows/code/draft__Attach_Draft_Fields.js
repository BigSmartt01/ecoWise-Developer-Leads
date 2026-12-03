// Why Code: merge LLM draft fields into Claude segment HTML shells (no em dashes).
const lead = $('Loop Draft Rows').item.json;
const rawIn = $input.first().json;
let draft = {};
const blob = rawIn.output || rawIn.text || rawIn;
if (typeof blob === 'string') {
  try { draft = JSON.parse(blob); } catch (e) {
    const m = blob.match(/\{[\s\S]*\}/);
    if (m) { try { draft = JSON.parse(m[0]); } catch (e2) { draft = {}; } }
  }
} else if (blob && typeof blob === 'object') {
  draft = blob;
}

const roleMap = {
  'owner-operator': 'Since you hold the asset directly, carbon rights sit with you from day one.',
  'owner_operator': 'Since you hold the asset directly, carbon rights sit with you from day one.',
  'developer': 'Since you developed this for a client, we\'d just need a quick carbon-rights assignment from the owner to move forward - common, and we can walk you through it.',
  'epc': 'Since you delivered this for a client, we would just need a quick carbon-rights assignment from the owner to move forward - common, and we can walk you through it.',
  'mini-grid': 'As the mini-grid operator, you\'re the direct point of contact for carbon rights on this one.',
  'mini_grid': 'As the mini-grid operator, you\'re the direct point of contact for carbon rights on this one.'
};

function pickRoleKey(leadRow, d) {
  const explicit = String(d.role_key || '').trim().toLowerCase();
  if (roleMap[explicit]) return explicit;
  const dt = String(leadRow.developer_type || '').toLowerCase();
  const lane = String(leadRow.lane || '').toLowerCase();
  const signal = String(leadRow.signal_summary || '').toLowerCase();
  if (/mini-?grid|payg|off-?grid/.test(dt + ' ' + signal)) return 'mini-grid';
  if (/epc|o&m|om\b/.test(dt)) return 'epc';
  if (/owner|asset/.test(dt) || lane === 'asset_owner') return 'owner-operator';
  if (/developer|resco|ipp/.test(dt) || lane === 'developer') return 'developer';
  return 'owner-operator';
}

function pickSegment(leadRow, d) {
  const s = String(d.segment || '').trim().toLowerCase();
  if (['a', 'b', 'c', 'generic'].includes(s)) return s;
  const blob2 = (String(leadRow.signal_summary || '') + ' ' + String(leadRow.notes || '')).toLowerCase();
  if (/generator|diesel|genset|decommission/.test(blob2)) return 'c';
  if (/off-?grid|mini-?grid|payg|rural|household/.test(blob2)) return 'a';
  if (/c&i|rooftop|brewery|factory|warehouse|commercial|industrial|grid-?tied|ppa/.test(blob2)) return 'b';
  return 'generic';
}

const hooks = {
  a: 'Saw {{signal_text}}. Reaching communities with no prior grid access is exactly the kind of site that qualifies for off-grid carbon credits, and it\'s revenue most mini-grid and off-grid developers never claim.',
  b: 'Saw {{signal_text}}. That\'s a real operating asset, and grid-tied or C&I sites like it often qualify for carbon revenue most developers never claim.',
  c: 'Saw {{signal_text}}. Permanently replacing a diesel generator with solar is one of the clearest routes into carbon finance under Gold Standard\'s Just Transition track, and it\'s revenue most developers phasing out gensets never claim.',
  generic: 'Saw {{signal_text}}. Solar assets like this often qualify for carbon revenue most developers never claim, whether the site is off-grid, grid-tied, or replacing a generator.'
};
const invites = {
  a: 'If useful, I can walk through how a site like this usually screens for off-grid eligibility, in about 20 minutes. Worth a look?',
  b: 'If useful, I can walk through how a portfolio like {{company_name}}\'s usually screens, in about 20 minutes. Worth a look?',
  c: 'If useful, I can walk through what evidence a generator-replacement site like this usually needs, in about 20 minutes. Worth a look?',
  generic: 'If useful, I can take 10 minutes to find out whether {{company_name}}\'s site(s) qualify, and what the next step would look like. Worth a look?'
};
const bodyMid = {
  a: 'We turn your generation data into Gold Standard-aligned carbon credits, so the site earns a maintenance-budget line without you building a carbon team internally.',
  b: 'We turn your generation data into Gold Standard-aligned carbon credits, so the site earns a maintenance-budget line without you building a carbon team internally.',
  c: 'We turn your generation and decommissioning data into Gold Standard-aligned carbon credits, so the site earns a maintenance-budget line without you building a carbon team internally.',
  generic: 'We turn your generation data into Gold Standard-aligned carbon credits, so the site earns a maintenance-budget line without you building a carbon team internally.'
};

const logo = 'https://raw.githubusercontent.com/BigSmartt01/ecoWise-Developer-Leads/main/docs/assets/ecoWise_by_Vectar.png';
const company = String(lead.organization_name || '').trim();
const firstName = String(draft.first_name || 'there').trim() || 'there';
const subject = String(draft.subject_line || draft.draft_subject || '').trim();
const preheader = String(draft.preheader_text || '').trim() || 'Carbon revenue on your solar asset - quick check';
const signalText = String(draft.signal_text || lead.signal_summary || '').trim();
const sender = String(draft.sender_name || 'Ayodele').trim() || 'Ayodele';
const segment = pickSegment(lead, draft);
const roleKey = pickRoleKey(lead, draft);
const roleParagraph = roleMap[roleKey] || roleMap['owner-operator'];

function fill(tpl, map) {
  let out = tpl;
  for (const [k, v] of Object.entries(map)) {
    out = out.split('{{' + k + '}}').join(v);
  }
  return out;
}

const map = {
  logo_url: logo,
  subject_line: subject,
  preheader_text: preheader,
  first_name: firstName,
  signal_text: signalText,
  company_name: company,
  sender_name: sender,
  role_paragraph: roleParagraph
};

const hook = fill(hooks[segment], map);
const invite = fill(invites[segment], map);
const mid = bodyMid[segment];

const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>ecoWise outreach</title></head>
<body style="margin:0;padding:0;background:#f7f7f7;font-family:Arial,Helvetica,sans-serif;color:#111111;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}&nbsp;&zwnj;</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f7f7;">
    <tr><td align="center" style="padding:24px 12px 32px 12px;">
      <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #f0f0f0;">
        <tr><td style="padding:20px 24px 8px 24px;"><img src="${logo}" alt="ecoWise by Vectar" width="180" style="display:block;border:0;" /></td></tr>
        <tr><td style="padding:12px 24px 4px 24px;font-size:18px;font-weight:700;color:#111111;line-height:1.35;">${subject}</td></tr>
        <tr><td style="padding:12px 24px 8px 24px;font-size:15px;line-height:1.55;color:#111111;">
          <p style="margin:0 0 14px 0;">Hi ${firstName},</p>
          <p style="margin:0 0 14px 0;">${hook.replace(/^Saw /, 'Saw ')}</p>
          <p style="margin:0 0 14px 0;">ecoWise (by Vectar) is a digital MRV and climate-finance path for Nigerian distributed solar, registered under Gold Standard (GS23750). ${roleParagraph}</p>
          <p style="margin:0 0 14px 0;">${mid}</p>
          <p style="margin:0 0 14px 0;">${invite}</p>
          <p style="margin:0;">${sender}<br />ecoWise by Vectar</p>
        </td></tr>
        <tr><td style="padding:16px 24px 20px 24px;font-size:13px;line-height:1.45;color:#333333;border-top:3px solid #FF6A00;">
          ecoWise by Vectar - Unlocking Climate Finance<br />
          Vectar Energy Limited &middot; <a href="https://linkedin.com/company/vectarenergy" style="color:#FF6A00;text-decoration:none;">LinkedIn</a> &middot; support@vectar.io
        </td></tr>
        <tr><td style="padding:0 24px 20px 24px;font-size:12px;line-height:1.4;color:#999999;">
          Not a fit, or wrong person? Just reply "not relevant" and we'll close this out, no follow-up.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

const text = [
  'Hi ' + firstName + ',',
  '',
  hook,
  '',
  'ecoWise (by Vectar) is a digital MRV and climate-finance path for Nigerian distributed solar, registered under Gold Standard (GS23750). ' + roleParagraph,
  '',
  mid,
  '',
  invite,
  '',
  sender,
  'ecoWise by Vectar'
].join('\n');

return [{
  json: {
    ...lead,
    draft_subject: subject,
    draft_body_text: text,
    draft_body_html: html,
    outreach_status: subject ? 'Draft ready' : (lead.outreach_status || 'Not contacted'),
    notes: [String(lead.notes || '').trim(), 'segment=' + segment, 'role=' + roleKey].filter(Boolean).join(' | ')
  }
}];
