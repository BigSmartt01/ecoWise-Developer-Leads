// Workflow: ecoWise Outreach Sender (QYQXdFKp4X1vGOyL)
// Node: Select Approved Unsent

const cfgRows = $('Read Config').all().map(r => r.json);
const cfg = {};
for (const r of cfgRows) { if (r.key) cfg[String(r.key).trim()] = String(r.value ?? '').trim(); }
if (String(cfg.sender_enabled || 'false').toLowerCase() !== 'true') {
  return [{ json: { _ready: false, status: 'skipped_disabled', notes: 'sender_enabled=FALSE' } }];
}
const verifyOn = String(cfg.email_verification_enabled || 'true').toLowerCase() === 'true';
const allowCatchAll = String(cfg.allow_catch_all_send || 'false').toLowerCase() === 'true';
const allowRole = String(cfg.allow_role_inbox_send || 'false').toLowerCase() === 'true';
const dailyCap = Math.max(1, Number(cfg.send_daily_cap || 15));
const delay2 = Math.max(1, Number(cfg.followup_delay_days_2 || 4));
const delay3 = Math.max(1, Number(cfg.followup_delay_days_3 || 5));

const supEmails = new Set();
const supDomains = new Set();
const addSup = (key, type) => {
  const k = String(key || '').trim().toLowerCase();
  if (!k) return;
  if (String(type || '').trim().toLowerCase() === 'email') supEmails.add(k);
  else supDomains.add(k.replace(/^www\./, ''));
};
for (const r of $('Read Suppression').all().map(x => x.json)) { if (r && r.entry_key) addSup(r.entry_key, r.entry_type); }
for (const r of $('Get Data Table Suppression').all().map(x => x.json)) { if (r && r.entryKey) addSup(r.entryKey, r.entryType); }
const isSupDom = d => { for (const x of supDomains) { if (d === x || d.endsWith('.' + x)) return true; } return false; };

const roleRe = /^(info|sales|contact|hello|support|admin|office|enquiries|inquiries|projects|team|hr|careers|media|press|customercare|help)@/;
const now = Date.now();
const leads = $('Read Leads For Send').all().map(r => r.json).filter(r => r && r.lead_id);
const ready = [];

for (const r of leads) {
  if (String(r.review_status || '').toLowerCase() === 'rejected') continue;
  const oStatus = String(r.outreach_status || '').trim();
  if (['Replied','Bounced','Do Not Contact','Touch 3 Sent'].includes(oStatus)) continue;

  const email = String(r.public_email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) continue;
  const dom = email.split('@')[1] || '';
  if (supEmails.has(email) || isSupDom(dom)) continue;

  const eType = String(r.email_type || '').trim().toLowerCase() || (roleRe.test(email) ? 'role' : 'direct');
  if (!allowRole && eType === 'role') continue;

  const eStatus = String(r.email_status || 'unchecked').trim().toLowerCase();
  if (eStatus === 'invalid') continue;
  if (eStatus === 'catch_all_risky' && !allowCatchAll) continue;

  const touchCount = Number(r.touch_count || 0);
  const approved = String(r.approved_to_send || '').trim().toUpperCase() === 'TRUE';
  const subj = String(r.draft_subject || '').trim();
  const body1 = String(r.draft_body_text || '').trim();
  const body2 = String(r.draft_followup_2 || '').trim();
  const body3 = String(r.draft_followup_3 || '').trim();
  if (!subj) continue;

  let activeBody = '';
  let activeSubject = subj;
  let nextTouch = 0;
  let nextStatus = '';
  let nextFollowupAt = '';

  if (touchCount === 0 && approved && body1) {
    activeBody = body1;
    nextTouch = 1;
    nextStatus = 'Touch 1 Sent';
    nextFollowupAt = new Date(now + delay2 * 86400 * 1000).toISOString();
  } else if (touchCount === 1 && oStatus === 'Touch 1 Sent' && body2) {
    const due = Date.parse(String(r.next_followup_at || ''));
    if (!isNaN(due) && now >= due) {
      activeBody = body2;
      activeSubject = 'Re: ' + subj;
      nextTouch = 2;
      nextStatus = 'Touch 2 Sent';
      nextFollowupAt = new Date(now + delay3 * 86400 * 1000).toISOString();
    }
  } else if (touchCount === 2 && oStatus === 'Touch 2 Sent' && body3) {
    const due = Date.parse(String(r.next_followup_at || ''));
    if (!isNaN(due) && now >= due) {
      activeBody = body3;
      activeSubject = 'Re: ' + subj;
      nextTouch = 3;
      nextStatus = 'Touch 3 Sent';
      nextFollowupAt = '';
    }
  }
  if (!activeBody) continue;

  const needsQev = verifyOn && !['valid','catch_all_risky','invalid'].includes(eStatus);

  ready.push({
    json: {
      _ready: true,
      _needs_qev: needsQev,
      _verify_on: verifyOn,
      _allow_catch_all: allowCatchAll,
      lead_id: r.lead_id,
      organization_name: r.organization_name,
      public_email: email,
      email_status: eStatus,
      active_subject: activeSubject,
      active_body: activeBody,
      next_touch_count: nextTouch,
      next_outreach_status: nextStatus,
      next_followup_at: nextFollowupAt
    }
  });
  if (ready.length >= dailyCap) break;
}

if (!ready.length) {
  return [{ json: { _ready: false, status: 'ok_no_candidates', notes: 'no_approved_or_due_touches_passing_gates' } }];
}
return ready;
