import { workflow, node, trigger, expr, ifElse, splitInBatches, nextBatch } from '@n8n/workflow-sdk';

const SHEET = '1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4';
const sheetsCred = { googleSheetsOAuth2Api: { id: 'vBYGqwZZrVR1UbAV', name: 'Google Sheets account' } };
const crawlCred = { httpHeaderAuth: { id: 'bkSBEM4xFQf24Qec', name: 'Crawl4AI Local' } };

const start = trigger({
  type: 'n8n-nodes-base.manualTrigger',
  version: 1,
  config: { name: 'Run Crawl4AI Enrich' }
});

const readConfig = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Read Config',
    parameters: {
      resource: 'sheet',
      operation: 'read',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'config' },
      options: {}
    },
    credentials: sheetsCred,
    executeOnce: true
  }
});

const readLeads = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Read Leads',
    parameters: {
      resource: 'sheet',
      operation: 'read',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'leads' },
      options: {}
    },
    credentials: sheetsCred,
    executeOnce: true
  }
});

const selectNeeding = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Select Leads Needing Enrichment',
    notes: 'Why Code: pick rows missing email/social/website that have a crawlable URL; build deep URL list.',
    parameters: {
      jsCode: `// Why Code: pick incomplete leads and expand website into contact/about/social crawl targets.
const cfgRows = $('Read Config').all().map(i => i.json);
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
const maxRows = Math.max(1, Math.min(15, Number(cfg.enrich_max_rows || 5)));

function absUrl(base, path) {
  try {
    const b = new URL(base.startsWith('http') ? base : ('https://' + base));
    return new URL(path, b.origin).toString();
  } catch (e) {
    return '';
  }
}

function normalizeSite(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (!/^https?:\\/\\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    if (!u.hostname || u.hostname.indexOf('.') < 0) return '';
    return u.origin + (u.pathname === '/' ? '' : u.pathname.replace(/\\/$/, ''));
  } catch (e) {
    return '';
  }
}

const out = [];
for (const r of $input.all().map(i => i.json)) {
  const org = String(r.organization_name || '').trim();
  if (!org) continue;
  const email = String(r.public_email || '').trim();
  const phone = String(r.public_phone || '').trim();
  const website = String(r.public_website || '').trim();
  const linkedin = String(r.linkedin_url || '').trim();
  const ig = String(r.instagram_username || '').trim();
  const x = String(r.x_username || '').trim();
  const missing = !email || !phone || !website || !linkedin || !ig || !x;
  if (!missing) continue;

  const site = normalizeSite(website) || normalizeSite(r.source_url);
  const urls = [];
  const push = (u) => {
    const s = String(u || '').trim();
    if (!s) return;
    if (urls.indexOf(s) === -1) urls.push(s);
  };
  if (site) {
    push(site);
    push(absUrl(site, '/contact'));
    push(absUrl(site, '/contact-us'));
    push(absUrl(site, '/contactus'));
    push(absUrl(site, '/about'));
    push(absUrl(site, '/about-us'));
    push(absUrl(site, '/en/contact'));
  }
  if (linkedin && /^https?:\\/\\//i.test(linkedin)) push(linkedin);
  if (!urls.length && String(r.source_url || '').trim()) push(String(r.source_url).trim());
  if (!urls.length) continue;

  out.push({
    json: {
      ...r,
      enrich_urls: urls.slice(0, 8),
      enrich_site: site,
      _needs_email: !email,
      _needs_phone: !phone,
      _needs_website: !website,
      _needs_linkedin: !linkedin,
      _needs_instagram: !ig,
      _needs_x: !x
    }
  });
}
if (!out.length) {
  return [{ json: { _empty: true, notes: 'No leads need Crawl4AI enrichment' } }];
}
return out.slice(0, maxRows);`
    }
  }
});

const hasRows = ifElse({
  version: 2.2,
  config: {
    name: 'Has Enrichment Candidates?',
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
        combinator: 'and',
        conditions: [
          {
            id: 'has-org',
            leftValue: expr('={{ $json.organization_name }}'),
            operator: { type: 'string', operation: 'notEmpty' },
            rightValue: ''
          }
        ]
      }
    }
  }
});

const loop = splitInBatches({
  version: 3,
  config: {
    name: 'Loop Enrich Rows',
    parameters: { batchSize: 1 }
  }
});

const crawl = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.5,
  config: {
    name: 'Crawl4AI Deep Fetch',
    notes: 'Why HTTP: Contabo Crawl4AI deep scrape of site + contact + social URLs for missing fields.',
    parameters: {
      method: 'POST',
      url: 'http://crawl4ai:11235/crawl',
      authentication: 'genericCredentialType',
      genericAuthType: 'httpHeaderAuth',
      sendBody: true,
      specifyBody: 'json',
      jsonBody: expr('={{ JSON.stringify({ urls: $json.enrich_urls, word_count_threshold: 10, exclude_external_links: false, remove_overlay_elements: true, process_iframes: true, magic: true, scan_full_page: true, wait_for_images: false }) }}'),
      options: { timeout: 120000 }
    },
    credentials: crawlCred,
    onError: 'continueRegularOutput',
    retryOnFail: true,
    maxTries: 2,
    waitBetweenTries: 3000
  }
});

const extract = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Extract Contacts From Crawl',
    notes: 'Why Code: deterministic regex extraction of email/phone/social from Crawl4AI markdown; fill blanks only.',
    parameters: {
      jsCode: `// Why Code: parse Crawl4AI results into public contact fields; never overwrite non-empty sheet values.
const lead = $('Loop Enrich Rows').item.json;
const results = $input.all();
const CHALLENGE_RE = /(just a moment\\.\\.\\.|performing security verification|enable javascript and cookies to continue|cf-browser-verification|attention required!? \\| cloudflare|ddos-guard|bot protection|access denied|403 forbidden|request blocked)/i;
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}/g;
const BAD_EMAIL = /(example\\.com|domain\\.com|email\\.com|sentry\\.io|wixpress\\.com|cloudflare|schema\\.org|github\\.com|googleapis|w3\\.org)/i;
const PHONE_RE = /(?:\\+?234|0)[\\s\-.]?(?:\\d[\\s\-.]?){8,12}\\d/g;
const LI_RE = /https?:\\/\\/(?:[a-z]+\\.)?linkedin\\.com\\/(?:company|in)\\/[a-zA-Z0-9\\-_%]+/gi;
const IG_RE = /(?:https?:\\/\\/(?:www\\.)?instagram\\.com\\/|@)([A-Za-z0-9._]{2,30})/gi;
const X_RE = /(?:https?:\\/\\/(?:www\\.)?(?:twitter|x)\\.com\\/|@)([A-Za-z0-9_]{2,30})/gi;

let pages = [];
for (const it of results) {
  const j = it.json || {};
  if (Array.isArray(j.results)) pages = pages.concat(j.results);
  else if (j.markdown || j.html || j.cleaned_html || j.fit_html) pages.push(j);
}

let textBlob = '';
const pageNotes = [];
for (const p of pages) {
  let md = '';
  const mdObj = p.markdown;
  if (mdObj && typeof mdObj === 'object') md = mdObj.fit_markdown || mdObj.raw_markdown || mdObj.markdown_with_citations || '';
  else if (typeof mdObj === 'string') md = mdObj;
  if (!md) md = typeof p.extracted_content === 'string' ? p.extracted_content : (p.text || p.cleaned_html || '');
  md = String(md || '').trim();
  if (!md) continue;
  if (CHALLENGE_RE.test(md.slice(0, 800))) {
    pageNotes.push('challenged');
    continue;
  }
  textBlob += '\\n' + md.slice(0, 12000);
}

const foundEmails = [];
for (const m of (textBlob.match(EMAIL_RE) || [])) {
  const e = m.toLowerCase();
  if (BAD_EMAIL.test(e)) continue;
  if (foundEmails.indexOf(e) === -1) foundEmails.push(e);
}
const foundPhones = [];
for (const m of (textBlob.match(PHONE_RE) || [])) {
  let p = m.replace(/[^\\d+]/g, '');
  if (p.startsWith('234') && !p.startsWith('+')) p = '+' + p;
  if (p.length < 10) continue;
  if (foundPhones.indexOf(p) === -1) foundPhones.push(p);
}
const foundLi = [];
for (const m of (textBlob.match(LI_RE) || [])) {
  const u = m.split('?')[0].replace(/\\/$/, '');
  if (foundLi.indexOf(u) === -1) foundLi.push(u);
}
const foundIg = [];
for (const m of textBlob.matchAll(IG_RE)) {
  const handle = String(m[1] || '').replace(/^@/, '');
  if (!handle || /instagram|http/.test(handle.toLowerCase())) continue;
  if (foundIg.indexOf(handle) === -1) foundIg.push(handle);
}
const foundX = [];
for (const m of textBlob.matchAll(X_RE)) {
  const handle = String(m[1] || '').replace(/^@/, '');
  if (!handle || /^(intent|share|home|explore|i|search)$/i.test(handle)) continue;
  if (foundX.indexOf(handle) === -1) foundX.push(handle);
}

function keep(existing, discovered) {
  const cur = String(existing || '').trim();
  if (cur) return cur;
  return discovered || '';
}

const email = keep(lead.public_email, foundEmails[0] || '');
let phone = keep(lead.public_phone, foundPhones[0] || '');
if (phone && phone.startsWith('+') && !String(lead.public_phone || '').trim()) {
  phone = "'" + phone;
}
const website = keep(lead.public_website, lead.enrich_site || '');
const linkedin = keep(lead.linkedin_url, foundLi[0] || '');
const ig = keep(lead.instagram_username, foundIg[0] || '');
const xUser = keep(lead.x_username, foundX[0] || '');

const filled = [];
if (!String(lead.public_email || '').trim() && email) filled.push('email');
if (!String(lead.public_phone || '').trim() && phone) filled.push('phone');
if (!String(lead.public_website || '').trim() && website) filled.push('website');
if (!String(lead.linkedin_url || '').trim() && linkedin) filled.push('linkedin');
if (!String(lead.instagram_username || '').trim() && ig) filled.push('instagram');
if (!String(lead.x_username || '').trim() && xUser) filled.push('x');

const noteBits = [
  String(lead.notes || '').trim(),
  filled.length ? ('crawl4ai_filled=' + filled.join(',')) : 'crawl4ai_no_new_fields',
  pageNotes.length ? ('crawl_flags=' + pageNotes.join(',')) : ''
].filter(Boolean);

return [{
  json: {
    ...lead,
    public_email: email,
    public_phone: phone,
    public_website: website,
    linkedin_url: linkedin,
    instagram_username: ig,
    x_username: xUser,
    email_status: email && !String(lead.public_email || '').trim() ? 'unverified' : lead.email_status,
    notes: noteBits.join(' | '),
    enrich_urls: undefined,
    enrich_site: undefined,
    _needs_email: undefined,
    _needs_phone: undefined,
    _needs_website: undefined,
    _needs_linkedin: undefined,
    _needs_instagram: undefined,
    _needs_x: undefined
  }
}];`
    }
  }
});

const upsert = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Upsert Enriched Lead',
    parameters: {
      resource: 'sheet',
      operation: 'appendOrUpdate',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'leads' },
      columns: {
        mappingMode: 'autoMapInputData',
        matchingColumns: ['lead_id'],
        value: {},
        schema: []
      },
      options: { cellFormat: 'USER_ENTERED' }
    },
    credentials: sheetsCred
  }
});

const done = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Enrichment Complete',
    parameters: {
      mode: 'manual',
      assignments: {
        assignments: [{ id: 'done', name: 'done', type: 'boolean', value: true }]
      }
    }
  }
});

const logEmpty = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Log Enrich Empty',
    parameters: {
      resource: 'sheet',
      operation: 'append',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'sources_log' },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          date_run: expr('={{ $now.toISO() }}'),
          source_name: 'Crawl4AI Enrichment',
          source_url: 'crawl4ai://enrich',
          items_found: '0',
          status: 'ok_no_candidates',
          notes: expr('={{ $json.notes || "" }}')
        },
        schema: [
          { id: 'date_run', displayName: 'date_run', type: 'string', canBeUsedToMatch: true },
          { id: 'source_name', displayName: 'source_name', type: 'string', canBeUsedToMatch: true },
          { id: 'source_url', displayName: 'source_url', type: 'string', canBeUsedToMatch: true },
          { id: 'items_found', displayName: 'items_found', type: 'string', canBeUsedToMatch: true },
          { id: 'status', displayName: 'status', type: 'string', canBeUsedToMatch: true },
          { id: 'notes', displayName: 'notes', type: 'string', canBeUsedToMatch: true }
        ]
      },
      options: { useAppend: true }
    },
    credentials: sheetsCred
  }
});

export default workflow(
  'ecoWise Crawl4AI Enrich',
  'Deep-crawl website/contact/social for leads missing email, phone, website, or social. Fills blanks only. Inactive until proof-run.'
)
  .add(start)
  .to(readConfig)
  .to(readLeads)
  .to(selectNeeding)
  .to(
    hasRows
      .onTrue(
        loop
          .onDone(done)
          .onEachBatch(crawl.to(extract.to(upsert.to(nextBatch(loop)))))
      )
      .onFalse(logEmpty)
  );
