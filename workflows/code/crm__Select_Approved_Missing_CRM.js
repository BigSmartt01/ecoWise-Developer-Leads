// Workflow: ecoWise CRM Sync Approved (nEfvYI9tLpAj1cfZ)
// Node: Select Approved Missing CRM

// Why Code: pick Approved leads needing Twenty Company and/or Person sync, parse E.164 phone safely, and respect crm_sync_create_placeholder_person.
const cfgRows = $('Read Config').all().map(i => i.json || {});
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (k && k !== 'key') cfg[k] = String(r.value ?? '').trim();
}
if (String(cfg.crm_sync_enabled || 'TRUE').toUpperCase() === 'FALSE') {
  return [{ json: { _empty: true, notes: 'crm_sync_enabled=FALSE' } }];
}
const baseUrl = String(cfg.twenty_base_url || '').replace(/\/$/, '');
if (!baseUrl) {
  return [{ json: { _empty: true, notes: 'missing_twenty_base_url' } }];
}
const allowPlaceholder = String(cfg.crm_sync_create_placeholder_person || 'FALSE').toUpperCase() === 'TRUE';

const laneMap = {
  developer: 'SOLAR_DEVELOPERS',
  asset_owner: 'ASSET_OWNERS',
  c_and_i: 'C_I_OWNERS',
  'c&i': 'C_I_OWNERS',
  'c&i buyer': 'C_I_OWNERS',
  c_i: 'C_I_OWNERS',
  installer: 'INSTALLER'
};

function parseTwentyPhone(raw) {
  const s = String(raw || '').trim().replace(/^'/, '').replace(/[^\d+]/g, '');
  if (!s) return null;
  if (/^\+234([789]\d{9})$/.test(s)) {
    return { primaryPhoneNumber: s.slice(4), primaryPhoneCallingCode: '+234', primaryPhoneCountryCode: 'NG' };
  }
  if (/^234([789]\d{9})$/.test(s)) {
    return { primaryPhoneNumber: s.slice(3), primaryPhoneCallingCode: '+234', primaryPhoneCountryCode: 'NG' };
  }
  if (/^0([789]\d{9})$/.test(s)) {
    return { primaryPhoneNumber: s.slice(1), primaryPhoneCallingCode: '+234', primaryPhoneCountryCode: 'NG' };
  }
  return null;
}

const out = [];
for (const r of $input.all().map(i => i.json || {})) {
  const org = String(r.organization_name || '').trim();
  const lid = String(r.lead_id || '').trim();
  if (!org || !lid) continue;
  const review = String(r.review_status || '').trim().toLowerCase();
  const approvedToSend = String(r.approved_to_send || '').toUpperCase() === 'TRUE';
  if (!(review === 'approved' || approvedToSend)) continue;

  const hasCompany = Boolean(String(r.twenty_company_id || '').trim());
  const hasPerson = Boolean(String(r.twenty_person_id || '').trim());
  const firstName = String(r.contact_first_name || '').trim();
  const lastName = String(r.contact_last_name || '').trim();
  const email = String(r.public_email || '').trim();
  const hasNamedHuman = Boolean(firstName || lastName);
  const eligibleForPerson = hasNamedHuman || (allowPlaceholder && Boolean(email));

  const needsCompany = !hasCompany;
  const needsPerson = !hasPerson && eligibleForPerson;
  if (!needsCompany && !needsPerson) continue;

  const lane = String(r.lane || '').trim().toLowerCase();
  const leadSegment = laneMap[lane] || 'SOLAR_DEVELOPERS';
  let domainHost = String(r.public_website || '').trim();
  if (domainHost) domainHost = domainHost.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].trim();
  const domainName = domainHost ? ('https://' + domainHost) : '';
  const capacity = r.capacity_kwp === '' || r.capacity_kwp == null ? null : Number(r.capacity_kwp);

  const os = String(r.outreach_status || '').toLowerCase();
  let personOutreach = 'NEW';
  if (os.includes('replied')) personOutreach = 'REPLIED';
  else if (os.includes('qualified')) personOutreach = 'QUALIFIED';
  else if (os.includes('sent') || os.includes('contacted')) personOutreach = 'CONTACTED';
  else if (os.includes('draft')) personOutreach = 'QUEUED';

  out.push({
    json: {
      lead_id: lid,
      organization_name: org,
      city: String(r.city || '').trim(),
      state: String(r.region_or_state || '').trim(),
      country: String(r.country || 'Nigeria').trim(),
      twenty_company_id: String(r.twenty_company_id || '').trim().replace(/^'/, ''),
      twenty_person_id: String(r.twenty_person_id || '').trim().replace(/^'/, ''),
      contact_first_name: firstName,
      contact_last_name: lastName || (allowPlaceholder ? (org + ' (contact)') : ''),
      contact_role: String(r.contact_role || '').trim(),
      contact_linkedin_url: String(r.contact_linkedin_url || '').trim(),
      public_email: email,
      twenty_phone: parseTwentyPhone(r.public_phone),
      twenty_base_url: baseUrl,
      leadSegment,
      domainName,
      estimatedCapacityKwp: Number.isFinite(capacity) && capacity > 0 ? capacity : null,
      linkedinUrl: String(r.linkedin_url || '').trim(),
      sourceUrl: String(r.source_url || '').trim(),
      person_outreach_status: personOutreach,
      notes: String(r.notes || '').trim(),
      _needs_company: needsCompany,
      _needs_person: needsPerson
    }
  });
}

if (!out.length) {
  return [{ json: { _empty: true, notes: 'No Approved rows missing CRM records' } }];
}
return out.slice(0, 25);

