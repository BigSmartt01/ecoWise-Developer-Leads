import { workflow, node, trigger, expr, ifElse } from '@n8n/workflow-sdk';

const SHEET = '1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4';
const sheetsCred = { googleSheetsOAuth2Api: { id: 'vBYGqwZZrVR1UbAV', name: 'Google Sheets account' } };

const start = trigger({
  type: 'n8n-nodes-base.manualTrigger',
  version: 1,
  config: { name: 'Run Maps Leads' }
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

const buildQuery = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Build Places Query',
    parameters: {
      jsCode: `// Why Code: turn config filters into a Places Text Search query (template on config tab).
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
const maxCand = Number(cfg.maps_max_candidates || cfg.research_max_candidates || 8);

function fill(tpl) {
  let s = String(tpl || '');
  const pairs = [
    ['{country}', country],
    ['{region_or_state}', region],
    ['{city}', city],
    ['{place}', place],
    ['{min_capacity_kwp}', String(minKw)],
    ['{max_capacity_kwp}', String(maxKw)]
  ];
  for (const [a, b] of pairs) s = s.split(a).join(b);
  return s;
}

const tpl = fill(cfg.maps_query_template || '').trim();
let query = tpl || ('solar installer OR solar EPC OR rooftop solar company in ' + place);
const extra = fill(cfg.maps_query_extra || '').trim();
if (extra) query = query + ' OR ' + extra;

return [{
  json: {
    cfg, country, region, city, place, minKw, maxKw, maxCand,
    query,
    user_prompt: query
  }
}];`
    }
  }
});

const placesSearch = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.5,
  config: {
    name: 'Google Places Text Search',
    notes: 'Why HTTP: Places API (New) searchText. Contabo credential GooglePlaces (httpHeaderAuth, header X-Goog-Api-Key).',
    parameters: {
      method: 'POST',
      url: 'https://places.googleapis.com/v1/places:searchText',
      authentication: 'genericCredentialType',
      genericAuthType: 'httpHeaderAuth',
      sendHeaders: true,
      headerParameters: {
        parameters: [
          {
            name: 'X-Goog-FieldMask',
            value: 'places.id,places.displayName,places.formattedAddress,places.types,places.rating,places.websiteUri,places.nationalPhoneNumber,places.googleMapsUri'
          },
          { name: 'Content-Type', value: 'application/json' }
        ]
      },
      sendBody: true,
      specifyBody: 'json',
      jsonBody: expr("={{ JSON.stringify({ textQuery: $json.query, maxResultCount: Number($json.maxCand || 8), regionCode: 'NG' }) }}"),
      options: { timeout: 45000 }
    },
    credentials: {
      httpHeaderAuth: { id: 'pXD8JTDpxSZXqfft', name: 'GooglePlaces' }
    }
  }
});

const normalize = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Normalize Places Results',
    parameters: {
      jsCode: `// Why Code: map Places API (New) results into Twenty-ready lead rows with ICP hard rejects.
const brief = $('Build Places Query').first().json;
const raw = $input.first().json || {};
const results = Array.isArray(raw.places) ? raw.places : [];
const govRe = /(ministry|federal government|state government|local government|\\bNERC\\b|rural electrification agency|\\bREA\\b(?!\\w))/i;
const now = new Date().toISOString();
const out = [];
const rejected = [];
for (const p of results) {
  const org = String((p.displayName && p.displayName.text) || p.displayName || p.name || '').trim();
  const placeId = String(p.id || '').replace(/^places\\//, '').trim();
  if (!org || !placeId) { rejected.push({ org, reason: 'missing_name_or_id' }); continue; }
  if (govRe.test(org)) { rejected.push({ org, reason: 'government_or_agency' }); continue; }
  const website = String(p.websiteUri || '').trim();
  const phone = String(p.nationalPhoneNumber || '').trim();
  const address = String(p.formattedAddress || '').trim();
  const mapsUrl = String(p.googleMapsUri || ('https://www.google.com/maps/place/?q=place_id:' + placeId));
  const leadId = 'mp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  out.push({
    json: {
      date_found: now,
      source_name: 'Google Places',
      source_type: 'maps',
      source_url: mapsUrl,
      organization_name: org,
      developer_type: 'EPC Contractor',
      lane: 'installer',
      signal_summary: 'Public Maps listing: ' + (p.types || []).slice(0, 4).join(', ') + (address ? (' @ ' + address) : ''),
      capacity_mentioned: '',
      program_reference: '',
      location_mentioned: address || brief.place,
      public_email: '',
      public_phone: phone,
      public_website: website,
      review_status: 'New',
      outreach_status: 'Not contacted',
      lead_id: leadId,
      country: brief.country || '',
      region_or_state: brief.region || '',
      city: brief.city || '',
      capacity_kwp: '',
      source_channel: 'maps',
      email_status: '',
      email_checked_at: '',
      quality_score: '55',
      filter_pass: 'TRUE',
      draft_subject: '',
      draft_body_text: '',
      draft_body_html: '',
      approved_to_send: 'FALSE',
      sent_at: '',
      twenty_company_id: '',
      research_brief: String(brief.query || ''),
      notes: 'place_id=' + placeId + '; rating=' + (p.rating || '')
    }
  });
  if (out.length >= Number(brief.maxCand || 8)) break;
}
if (!out.length) {
  return [{
    json: {
      _empty: true,
      date_run: now,
      source_name: 'Google Places',
      source_url: 'maps://places',
      items_found: 0,
      status: 'ok_no_candidates',
      notes: 'rejected=' + rejected.slice(0, 8).map(r => (r.org || '?') + ':' + r.reason).join(' | ') + '; error=' + String(raw.error && raw.error.message || raw.status || '')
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
    name: 'Has Maps Candidates?',
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' },
        combinator: 'and',
        conditions: [
          {
            leftValue: expr('={{ $json._empty }}'),
            operator: { type: 'boolean', operation: 'notTrue' },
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
    name: 'Append Maps Leads',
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
    name: 'Log Maps Success',
    parameters: {
      resource: 'sheet',
      operation: 'append',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'sources_log' },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          date_run: expr('={{ $now.toISO() }}'),
          source_name: 'Google Places',
          source_url: 'maps://places',
          items_found: '1',
          status: 'ok_maps',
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
    name: 'Log Maps Empty',
    parameters: {
      resource: 'sheet',
      operation: 'append',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'sources_log' },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          date_run: expr('={{ $json.date_run }}'),
          source_name: expr('={{ $json.source_name }}'),
          source_url: expr('={{ $json.source_url }}'),
          items_found: '0',
          status: expr('={{ $json.status }}'),
          notes: expr('={{ $json.notes }}')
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

export default workflow('ecowise-maps-leads', 'ecoWise Maps Leads')
  .add(start)
  .to(readConfig)
  .to(buildQuery)
  .to(placesSearch)
  .to(normalize)
  .to(hasRows.onTrue(appendLeads.to(logOk)).onFalse(logEmpty));
