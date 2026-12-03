import { workflow, node, trigger } from '@n8n/workflow-sdk';

const SHEET = '1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4';
const cred = { googleSheetsOAuth2Api: { id: 'vBYGqwZZrVR1UbAV', name: 'Google Sheets account' } };

const start = trigger({ type: 'n8n-nodes-base.manualTrigger', version: 1, config: { name: 'Run Sheet Setup' } });

const configRows = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Config Rows',
    parameters: { jsCode: "return [{\"json\": {\"key\": \"audience_description\", \"value\": \"Private-sector distributed solar developers, asset owners, C&I solar operators, installers/EPCs, and major solar brands/distributors in {country}.\", \"notes\": \"Injected into the research classifier. Edit this to reuse the whole system for another audience or region.\"}}, {\"json\": {\"key\": \"client_positioning\", \"value\": \"ecoWise by Vectar sells carbon-credit and climate-finance access for distributed solar (digital MRV, Gold Standard programme). Never pitch module supply, inverter sales, EPC subcontracting, O&M contracts, manufacturing, or co-developing plants.\", \"notes\": \"Injected into the research classifier and used as draft guardrails.\"}}, {\"json\": {\"key\": \"research_topic\", \"value\": \"solar\", \"notes\": \"Topic word used by the built-in query banks. Change for a different sector.\"}}, {\"json\": {\"key\": \"enrich_enabled\", \"value\": \"TRUE\", \"notes\": \"TRUE runs Crawl4AI enrichment. FALSE skips it.\"}}, {\"json\": {\"key\": \"draft_enabled\", \"value\": \"TRUE\", \"notes\": \"TRUE generates outreach drafts. FALSE skips drafting.\"}}, {\"json\": {\"key\": \"sender_enabled\", \"value\": \"FALSE\", \"notes\": \"MASTER SWITCH. Keep FALSE until you explicitly approve live sending.\"}}, {\"json\": {\"key\": \"crm_sync_enabled\", \"value\": \"TRUE\", \"notes\": \"TRUE syncs approved leads to Twenty. FALSE skips CRM sync.\"}}, {\"json\": {\"key\": \"draft_max_rows\", \"value\": \"5\", \"notes\": \"Max drafts generated per run.\"}}, {\"json\": {\"key\": \"min_quality_score\", \"value\": \"60\", \"notes\": \"Research rows scoring below this are flagged filter_pass=FALSE for review.\"}}];" }
  }
});

const appendConfig = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Append Config Rows',
    parameters: {
      resource: 'sheet',
      operation: 'append',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'config' },
      columns: { mappingMode: 'autoMapInputData', value: {}, schema: [] },
      options: { useAppend: true }
    },
    credentials: cred
  }
});

const deleteLogNoise = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Delete Sources Log Noise',
    parameters: {
      resource: 'sheet',
      operation: 'delete',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'sources_log' },
      toDelete: 'rows',
      startIndex: 2,
      numberToDelete: 24
    },
    credentials: cred
  }
});

export default workflow('ecowise-sheet-setup', 'ecoWise Sheet Setup')
  .add(start)
  .to(configRows)
  .to(appendConfig)
  .to(deleteLogNoise);
