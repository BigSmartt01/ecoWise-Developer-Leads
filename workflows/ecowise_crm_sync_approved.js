import { workflow, node, trigger, expr, ifElse, splitInBatches, nextBatch } from '@n8n/workflow-sdk';

const SHEET = '1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4';
const sheetsCred = { googleSheetsOAuth2Api: { id: 'vBYGqwZZrVR1UbAV', name: 'Google Sheets account' } };
const twentyCred = { httpHeaderAuth: { id: 'zMCNlLildQRM8QYc', name: 'Twenty CRM API' } };

const start = trigger({
  type: 'n8n-nodes-base.manualTrigger',
  version: 1,
  config: { name: 'Sync Approved To Twenty' }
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

const selectApproved = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Select Approved Missing CRM',
    parameters: {
      jsCode: `// Why Code: pick Approved leads with no twenty_company_id; map lane -> leadSegment.
const cfgRows = $('Read Config').all().map(i => i.json);
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
if (String(cfg.crm_sync_enabled || 'TRUE').toUpperCase() === 'FALSE') {
  return [{ json: { _empty: true, notes: 'crm_sync_enabled=FALSE' } }];
}
const baseUrl = String(cfg.twenty_base_url || '').replace(/\\/$/, '');
if (!baseUrl) {
  return [{ json: { _empty: true, error: 'missing_twenty_base_url', notes: 'Set config.twenty_base_url to your Contabo Twenty origin, e.g. https://twenty.example.com' } }];
}
const laneMap = {
  developer: 'SOLAR_DEVELOPERS',
  asset_owner: 'ASSET_OWNERS',
  c_and_i: 'C_I_OWNERS',
  installer: 'INSTALLER'
};
const out = [];
for (const r of $input.all().map(i => i.json)) {
  const org = String(r.organization_name || '').trim();
  if (!org) continue;
  const review = String(r.review_status || '').trim().toLowerCase();
  const sendOk = String(r.approved_to_send || '').trim().toUpperCase() === 'TRUE';
  if (review !== 'approved' && !sendOk) continue;
  if (String(r.twenty_company_id || '').trim()) continue;
  const lane = String(r.lane || '').trim().toLowerCase();
  const leadSegment = laneMap[lane] || 'SOLAR_DEVELOPERS';
  let domainHost = String(r.public_website || '').trim();
  if (domainHost) {
    domainHost = domainHost.replace(/^https?:\\/\\//i, '').replace(/^www\\./i, '').split('/')[0].trim();
  }
  // Twenty REST expects LINKS shape for domainName (primaryLinkUrl), not a bare host string.
  const domainName = domainHost ? ('https://' + domainHost) : '';
  const capacity = r.capacity_kwp === '' || r.capacity_kwp == null ? null : Number(r.capacity_kwp);
  out.push({
    json: {
      ...r,
      twenty_base_url: baseUrl,
      leadSegment,
      domainName,
      estimatedCapacityKwp: Number.isFinite(capacity) ? capacity : null,
      state: String(r.region_or_state || '').trim(),
      linkedinUrl: String(r.linkedin_url || '').trim(),
      sourceUrl: String(r.source_url || '').trim()
    }
  });
}
if (!out.length) {
  return [{ json: { _empty: true, notes: 'No Approved rows missing twenty_company_id' } }];
}
return out.slice(0, 25);`
    }
  }
});

const hasRows = ifElse({
  version: 2.2,
  config: {
    name: 'Has CRM Candidates?',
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
    name: 'Loop CRM Rows',
    parameters: { batchSize: 1 }
  }
});

const createCompany = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.5,
  config: {
    name: 'Create Company Twenty',
    notes: 'POST /rest/companies. Requires config.twenty_base_url and Twenty CRM API Header Auth.',
    parameters: {
      method: 'POST',
      url: expr("={{ $json.twenty_base_url + '/rest/companies' }}"),
      authentication: 'genericCredentialType',
      genericAuthType: 'httpHeaderAuth',
      sendBody: true,
      specifyBody: 'json',
      jsonBody: expr("={{ JSON.stringify({ name: $json.organization_name, domainName: $json.domainName ? { primaryLinkUrl: $json.domainName } : undefined, linkedinLink: $json.linkedinUrl ? { primaryLinkUrl: $json.linkedinUrl } : undefined, address: { addressCity: $json.city || '', addressState: $json.state || '', addressCountry: $json.country || 'Nigeria' }, leadSegment: $json.leadSegment, estimatedCapacityKwp: $json.estimatedCapacityKwp, sourceUrl: $json.sourceUrl ? { primaryLinkUrl: $json.sourceUrl } : undefined }) }}"),
      options: { timeout: 30000 }
    },
    credentials: twentyCred
  }
});

const writeBack = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Attach Twenty Id',
    parameters: {
      jsCode: `// Why Code: pull created company id onto the lead row for sheet upsert.
const lead = $('Loop CRM Rows').item.json;
const raw = $input.first().json || {};
const id = String(
  (raw.data && raw.data.createCompany && raw.data.createCompany.id) ||
  (raw.data && raw.data.id) ||
  raw.id ||
  (raw.company && raw.company.id) ||
  ''
).trim();
return [{
  json: {
    ...lead,
    twenty_company_id: id,
    notes: [String(lead.notes || '').trim(), id ? ('twenty=' + id) : 'twenty_create_failed'].filter(Boolean).join(' | ')
  }
}];`
    }
  }
});

const upsert = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Write twenty_company_id',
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
    name: 'CRM Sync Complete',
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
    name: 'Log CRM Empty',
    parameters: {
      resource: 'sheet',
      operation: 'append',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'sources_log' },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          date_run: expr('={{ $now.toISO() }}'),
          source_name: 'Twenty CRM Sync',
          source_url: 'crm://approved',
          items_found: '0',
          status: expr("={{ $json.error || 'ok_no_candidates' }}"),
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

export default workflow('ecoWise CRM Sync Approved', 'Sheets Approved -> Twenty Company; write back twenty_company_id. Needs config.twenty_base_url.')
  .add(start)
  .to(readConfig)
  .to(readLeads)
  .to(selectApproved)
  .to(
    hasRows
      .onTrue(
        loop
          .onDone(done)
          .onEachBatch(createCompany.to(writeBack.to(upsert.to(nextBatch(loop)))))
      )
      .onFalse(logEmpty)
  );
