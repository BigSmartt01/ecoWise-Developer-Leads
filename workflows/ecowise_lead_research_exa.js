import { workflow, node, trigger, expr, ifElse, languageModel } from '@n8n/workflow-sdk';

const SHEET = '1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4';
const sheetsCred = { googleSheetsOAuth2Api: { id: 'vBYGqwZZrVR1UbAV', name: 'Google Sheets account' } };
const openAiCred = { openAiApi: { id: 'kHsT1mCexD0QO90V', name: 'OpenAI account' } };

const start = trigger({
  type: 'n8n-nodes-base.manualTrigger',
  version: 1,
  config: { name: 'Run Lead Research' }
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

const buildBrief = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Build Research Queries',
    parameters: {
      jsCode: `// Why Code: turn config filters into Exa queries and classifier rules (templates editable on config tab).
const rows = $input.all().map(i => i.json);
const cfg = {};
for (const r of rows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
const country = cfg.country || 'Nigeria';
const region = cfg.region_or_state || '';
const city = cfg.city || '';
if (city && !country) {
  return [{ json: { error: 'city_requires_country', cfg } }];
}
const place = [city, region, country].filter(Boolean).join(', ');
const minKw = Number(cfg.min_capacity_kwp || 10);
const maxKw = Number(cfg.max_capacity_kwp || 15000);
const maxCand = Number(cfg.research_max_candidates || 8);
const lanes = cfg.lanes || 'developer,asset_owner,c_and_i,installer';
const brands = cfg.research_brand_seeds || 'Felicity Solar, SunKing, Greenlight Planet, Arnergy, Daystar, Lumos, CrossBoundary, Starsight';

function fill(tpl) {
  let s = String(tpl || '');
  const pairs = [
    ['{country}', country],
    ['{region_or_state}', region],
    ['{city}', city],
    ['{place}', place],
    ['{min_capacity_kwp}', String(minKw)],
    ['{max_capacity_kwp}', String(maxKw)],
    ['{brands}', brands]
  ];
  for (const [a, b] of pairs) s = s.split(a).join(b);
  return s;
}

let queries = [];
const customExa = fill(cfg.research_exa_queries || '').trim();
if (customExa) {
  queries = customExa.split(';').map(s => s.trim()).filter(Boolean);
} else {
  const dayBucket = Math.floor(Date.now() / 86400000) % 4;
  const queryBanks = [
    [
      'linkedin solar commissioned OR "successfully installed" OR "project completed" ' + place,
      'C&I rooftop solar EPC OR installer commissioned kWp OR MW ' + place,
      'mini-grid developer awarded OR commissioned ' + place,
      brands.split(',').slice(0, 4).map(b => b.trim()).filter(Boolean).join(' OR ') + ' solar Nigeria'
    ],
    [
      'site:linkedin.com/posts solar PPA OR hybrid OR "went live" ' + place,
      'solar asset owner OR IPP OR RESCO plant commissioned ' + place + ' kWp OR MW',
      'brewery OR factory OR warehouse solar installation ' + place
    ],
    [
      'solar hybrid storage commissioned Guzape OR Lekki OR Abuja OR Lagos Nigeria',
      'EPC solar "MW installed" OR "projects delivered" Nigeria West Africa',
      'captive industrial solar plant Nigeria developer OR RESCO'
    ],
    [
      'REA NEP mini-grid developer consortium Nigeria private company',
      'commercial industrial solar portfolio Nigeria kWp carbon OR climate',
      'linkedin solar win OR milestone OR commissioning Nigeria developer OR EPC'
    ]
  ];
  queries = queryBanks[dayBucket];
}

const defaultPrompt = [
  'Find private-sector solar developers, asset owners, C&I solar operators, installers/EPCs, and major solar brands/distributors in ' + place + '.',
  'Must try to surface well-known names when public: ' + brands + '.',
  'Prefer sources that include a public email (info@, contact@, sales@, support@) or a Contact page with a visible email.',
  'Prefer public project wins: commissioned sites, PPAs, hybrid installs, LinkedIn posts, capacity between ' + minKw + ' and ' + maxKw + ' kWp when stated.',
  'Exclude ministries, government agencies, regulators, and associations-without-assets.',
  'These orgs are research targets for carbon-credit / climate-finance conversations only (ecoWise), never for equipment sales or EPC subcontracting.'
].join(' ');

const tpl = fill(cfg.research_query_template || '').trim();
const user_prompt = tpl || defaultPrompt;
const dayBucket = Math.floor(Date.now() / 86400000) % 4;

return [{
  json: {
    cfg, country, region, city, place, minKw, maxKw, maxCand, lanes, brands,
    query: queries.join(' ; '),
    queries,
    dayBucket,
    user_prompt
  }
}];`
    }
  }
});

const exaSearch = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.5,
  config: {
    name: 'Exa Search',
    notes: 'Why HTTP: Exa Search API. Contabo credential Exa AI APIKey (httpHeaderAuth, header x-api-key).',
    parameters: {
      method: 'POST',
      url: 'https://api.exa.ai/search',
      authentication: 'genericCredentialType',
      genericAuthType: 'httpHeaderAuth',
      sendBody: true,
      specifyBody: 'json',
      jsonBody: expr('={{ JSON.stringify({ query: $json.queries.join(" OR "), type: "auto", numResults: 15, contents: { text: true } }) }}'),
      options: { timeout: 60000 }
    },
    credentials: {
      httpHeaderAuth: { id: 'j0BIxHVuttck7LAh', name: 'Exa AI APIKey' }
    }
  }
});

const flatten = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Flatten Exa Results',
    parameters: {
      jsCode: `// Why Code: normalize Exa hits into one text pack for classification.
const brief = $('Build Research Queries').first().json;
const raw = $input.first().json || {};
const results = Array.isArray(raw.results) ? raw.results : [];
const packed = results.slice(0, 12).map((r, idx) => ({
  i: idx + 1,
  title: r.title || '',
  url: r.url || '',
  text: String(r.text || r.highlights || '').slice(0, 2500)
}));
return [{
  json: {
    brief,
    result_count: packed.length,
    sources_pack: packed,
    classify_input: JSON.stringify({ filters: {
      country: brief.country,
      region: brief.region,
      city: brief.city,
      minKw: brief.minKw,
      maxKw: brief.maxKw,
      lanes: brief.lanes,
      maxCand: brief.maxCand
    }, sources: packed })
  }
}];`
    }
  }
});

const model = languageModel({
  type: '@n8n/n8n-nodes-langchain.lmChatOpenAi',
  version: 1.3,
  config: {
    name: 'Classifier Model',
    parameters: {
      model: { __rl: true, mode: 'list', value: 'gpt-5-mini', cachedResultName: 'gpt-5-mini' },
      options: { temperature: 0.1, maxTokens: 2200 }
    },
    credentials: openAiCred
  }
});

const classify = node({
  type: '@n8n/n8n-nodes-langchain.agent',
  version: 3.1,
  config: {
    name: 'Classify ICP Candidates',
    parameters: {
      promptType: 'define',
      text: expr('={{ $json.classify_input }}'),
      hasOutputParser: false,
      options: {
        systemMessage: `You classify public web sources into ecoWise leads for Vectar Energy Limited.
ecoWise ONLY sells carbon-credit / climate-finance access for distributed solar (digital MRV). Never pitch module supply, inverter sales, EPC subcontracting, O&M contracts, manufacturing, or co-developing solar plants.
ALLOWED lanes: developer, asset_owner, c_and_i, installer.
HARD REJECT ministries/MDAs/NERC/REA-as-agency/local governments; associations without assets; news publishers as the org; people without a company.
KEEP private-sector orgs with a project signal and source_url from the pack. Prefer LinkedIn win/commission posts when they name the company. Do not invent capacity or contacts.
suggested_angle: one short human opener about carbon revenue / climate finance for THEIR named signal. Peer tone. No prices or issuance promises. Never suggest Vectar as a supplier or EPC partner.
When public on the page, fill linkedin_url, instagram_username, x_username; else leave blank.
Return JSON only:
{"candidates":[{"organization_name":"","developer_type":"","lane":"","country":"","region_or_state":"","city":"","signal_summary":"","capacity_mentioned":"","capacity_kwp":0,"program_reference":"","location_mentioned":"","public_email":"","public_phone":"","public_website":"","linkedin_url":"","instagram_username":"","x_username":"","source_url":"","suggested_angle":""}],"rejected":[{"organization_name":"","reason":""}]}
Omit capacity_kwp when unknown. Cap at filters.maxCand.`
      }
    },
    subnodes: { model }
  }
});

const validate = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Validate And Filter Leads',
    parameters: {
      jsCode: `// Why Code: deterministic ICP + geo + gov blocklist after LLM classification.
const pack = $('Flatten Exa Results').first().json;
const brief = pack.brief || {};
const cfg = brief.cfg || {};
const rawIn = $input.first().json;
let payload = {};
const blob = rawIn.output || rawIn.text || rawIn;
if (typeof blob === 'string') {
  try { payload = JSON.parse(blob); } catch (e) {
    const m = blob.match(/\\{[\\s\\S]*\\}/);
    if (m) { try { payload = JSON.parse(m[0]); } catch (e2) { payload = {}; } }
  }
} else if (blob && typeof blob === 'object') {
  payload = blob;
}
const list = Array.isArray(payload.candidates) ? payload.candidates : [];
const allowedLanes = String(brief.lanes || 'developer,asset_owner,c_and_i,installer')
  .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const govRe = /(ministry|minister|federal government|state government|local government|\\bMDA\\b|\\bNERC\\b|rural electrification agency|\\bREA\\b(?!\\w)|national assembly|presidency|government of nigeria|civil service)/i;
const assocOnlyRe = /(association of|chamber of commerce|\\bREAN\\b)/i;
const requireEmail = String(cfg.require_public_email || 'FALSE').toUpperCase() === 'TRUE';
const countryWant = String(brief.country || '').toLowerCase();
const regionWant = String(brief.region || '').toLowerCase();
const cityWant = String(brief.city || '').toLowerCase();
const minKw = Number(brief.minKw || 10);
const maxKw = Number(brief.maxKw || 15000);
const maxCand = Number(brief.maxCand || 8);
const allowedUrls = new Set((pack.sources_pack || []).map(s => String(s.url || '').trim()).filter(Boolean));
const now = new Date().toISOString();
const out = [];
const rejected = [];
for (const c of list) {
  const org = String(c.organization_name || '').trim();
  const source = String(c.source_url || '').trim();
  const lane = String(c.lane || '').trim().toLowerCase();
  const signal = String(c.signal_summary || '').trim();
  if (!org || !source || !signal) { rejected.push({ org, reason: 'missing_core_fields' }); continue; }
  if (!/^https?:\\/\\//i.test(source)) { rejected.push({ org, reason: 'bad_url' }); continue; }
  if (allowedUrls.size && ![...allowedUrls].some(u => source === u || source.startsWith(u) || u.startsWith(source))) {
    // soft check: still allow if host appears in pack
    const host = source.replace(/^https?:\\/\\//i,'').split('/')[0];
    const okHost = [...allowedUrls].some(u => u.includes(host));
    if (!okHost) { rejected.push({ org, reason: 'url_not_in_exa_pack' }); continue; }
  }
  if (!allowedLanes.includes(lane)) { rejected.push({ org, reason: 'lane_not_allowed:' + lane }); continue; }
  if (govRe.test(org) || govRe.test(signal)) { rejected.push({ org, reason: 'government_or_agency' }); continue; }
  if (assocOnlyRe.test(org) && !/(member|portfolio|project|commissioned|kWp|MW)/i.test(signal)) {
    rejected.push({ org, reason: 'association_without_asset_signal' }); continue;
  }
  const email = String(c.public_email || '').trim();
  const phone = String(c.public_phone || '').trim();
  const website = String(c.public_website || '').trim();
  if (requireEmail && !email) { rejected.push({ org, reason: 'email_required' }); continue; }
  const country = String(c.country || brief.country || '').trim();
  const region = String(c.region_or_state || '').trim();
  const city = String(c.city || '').trim();
  if (countryWant && country && country.toLowerCase() !== countryWant) { rejected.push({ org, reason: 'country_mismatch' }); continue; }
  if (regionWant && region && region.toLowerCase() !== regionWant) { rejected.push({ org, reason: 'region_mismatch' }); continue; }
  if (cityWant && city && city.toLowerCase() !== cityWant) { rejected.push({ org, reason: 'city_mismatch' }); continue; }
  let capacity = c.capacity_kwp;
  if (capacity === undefined || capacity === null || capacity === '') capacity = '';
  else capacity = Number(capacity);
  let filterPass = 'TRUE';
  let quality = 75;
  if (capacity !== '' && !Number.isNaN(capacity)) {
    if (capacity < minKw || capacity > maxKw) { filterPass = 'FALSE'; quality -= 25; }
    else quality += 10;
  } else quality -= 8;
  if (!email) quality -= 5;
  if (out.length >= maxCand) break;
  const leadId = 'lr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  out.push({
    json: {
      date_found: now,
      source_name: 'Exa Lead Research',
      source_type: 'research_agent',
      source_url: source,
      organization_name: org,
      developer_type: String(c.developer_type || ''),
      lane,
      signal_summary: signal,
      capacity_mentioned: String(c.capacity_mentioned || ''),
      program_reference: String(c.program_reference || ''),
      location_mentioned: String(c.location_mentioned || city || region || country),
      public_email: email,
      public_phone: phone,
      public_website: website,
      review_status: 'New',
      outreach_status: 'Not contacted',
      lead_id: leadId,
      country,
      region_or_state: region,
      city,
      capacity_kwp: capacity === '' ? '' : String(capacity),
      source_channel: 'research',
      email_status: email ? 'unverified' : '',
      email_checked_at: '',
      quality_score: String(quality),
      filter_pass: filterPass,
      draft_subject: '',
      draft_body_text: '',
      draft_body_html: '',
      approved_to_send: 'FALSE',
      sent_at: '',
      twenty_company_id: '',
      research_brief: String(brief.user_prompt || ''),
      linkedin_url: String(c.linkedin_url || '').trim(),
      instagram_username: String(c.instagram_username || '').trim(),
      x_username: String(c.x_username || '').trim(),
      notes: (function () {
        let angle = String(c.suggested_angle || '').trim();
        const bad = /(supply|O\&M|subcontract|module|inverter sales|manufactur|co-develop|equipment sales|EPC partner for supply)/i;
        if (!angle || bad.test(angle)) {
          angle = 'Ask about carbon revenue on their ' + (String(c.capacity_mentioned || c.signal_summary || 'solar asset').slice(0, 80)) + ' - ecoWise digital MRV / climate finance only.';
        }
        const bits = [];
        const li = String(c.linkedin_url || '').trim();
        const ig = String(c.instagram_username || '').trim();
        const xu = String(c.x_username || '').trim();
        if (li) bits.push('linkedin:' + li);
        if (ig) bits.push('ig:@' + ig.replace(/^@/, ''));
        if (xu) bits.push('x:@' + xu.replace(/^@/, ''));
        return bits.length ? angle + ' | ' + bits.join(' ') : angle;
      })()
    }
  });
}
if (!out.length) {
  return [{
    json: {
      _empty: true,
      date_run: now,
      source_name: 'Exa Lead Research',
      source_url: 'research://exa',
      items_found: 0,
      status: 'ok_no_candidates',
      notes: 'rejected=' + rejected.slice(0, 8).map(r => (r.org || '?') + ':' + r.reason).join(' | ')
    }
  }];
}
return out;`
    }
  }
});

const hasRows = ifElse({
  version: 2.2,
  config: {
    name: 'Has Candidates?',
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
        combinator: 'and',
        conditions: [
          {
            id: 'has-org-name',
            leftValue: expr('={{ $json.organization_name }}'),
            operator: { type: 'string', operation: 'notEmpty' },
            rightValue: ''
          }
        ]
      }
    }
  }
});

const appendLeads = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Append Research Leads',
    parameters: {
      resource: 'sheet',
      operation: 'append',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'leads' },
      columns: { mappingMode: 'autoMapInputData', value: {}, schema: [] },
      options: { handlingExtraData: 'ignoreIt', useAppend: true }
    },
    credentials: sheetsCred
  }
});

const logOk = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Log Research Success',
    parameters: {
      resource: 'sheet',
      operation: 'append',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'sources_log' },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          date_run: expr('={{ $now.toISO() }}'),
          source_name: 'Exa Lead Research',
          source_url: 'research://exa',
          items_found: '1',
          status: 'ok_research',
          notes: expr('={{ $json.organization_name || "" }}')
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

const logEmpty = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Log Research Empty',
    parameters: {
      resource: 'sheet',
      operation: 'append',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'sources_log' },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          date_run: expr('={{ $json.date_run || $now.toISO() }}'),
          source_name: expr("={{ $json.source_name || 'Exa Lead Research' }}"),
          source_url: expr("={{ $json.source_url || 'research://exa' }}"),
          items_found: expr('={{ String($json.items_found ?? 0) }}'),
          status: expr("={{ $json.status || 'ok_no_candidates' }}"),
          notes: expr("={{ $json.notes || '' }}")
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

export default workflow('ecowise-lead-research', 'ecoWise Lead Research')
  .add(start)
  .to(readConfig)
  .to(buildBrief)
  .to(exaSearch)
  .to(flatten)
  .to(classify)
  .to(validate)
  .to(hasRows.onTrue(appendLeads.to(logOk)).onFalse(logEmpty));
