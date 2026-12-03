import { workflow, node, trigger, expr, ifElse, splitInBatches, nextBatch, newCredential } from '@n8n/workflow-sdk';

const SHEET = '1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4';
const sheetsCred = { googleSheetsOAuth2Api: { id: 'vBYGqwZZrVR1UbAV', name: 'Google Sheets account' } };
const gmailCred = { gmailOAuth2: { id: 'U5DD9YbGCER7pVwP', name: 'Gmail account' } };

const start = trigger({
  type: 'n8n-nodes-base.manualTrigger',
  version: 1,
  config: { name: 'Send Approved Outreach' }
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
    name: 'Read Leads For Send',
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
    name: 'Select Approved Unsent',
    parameters: {
      jsCode: `// Why Code: pick approved unsent rows; mark whether live QEV verify is needed.
const cfgRows = $('Read Config').all().map(i => i.json);
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
const verifyOn = String(cfg.email_verification_enabled || 'FALSE').toUpperCase() === 'TRUE';
const rows = $input.all().map(i => i.json);
const out = [];
for (const r of rows) {
  if (String(r.approved_to_send || '').toUpperCase() !== 'TRUE') continue;
  if (String(r.outreach_status || '').toLowerCase() === 'sent') continue;
  const email = String(r.public_email || '').trim();
  const subject = String(r.draft_subject || '').trim();
  const html = String(r.draft_body_html || r.draft_body_text || '').trim();
  if (!email || !subject || !html) continue;
  const status = String(r.email_status || 'unverified').toLowerCase();
  const alreadyOk = status === 'valid' || status === 'catch_all_ok';
  if (verifyOn && (status === 'invalid' || status === 'rejected')) continue;
  out.push({
    json: {
      ...r,
      _verify_on: verifyOn,
      _needs_verify: verifyOn && !alreadyOk,
      _from_name: cfg.draft_from_name || 'ecoWise by Vectar',
      _reply_to: cfg.draft_reply_to || 'support@vectar.io'
    }
  });
}
return out.slice(0, 10);`
    }
  }
});

const loop = splitInBatches({
  version: 3,
  config: { name: 'Loop Approved', parameters: { batchSize: 1 } }
});

const hasAny = ifElse({
  version: 2.2,
  config: {
    name: 'Any Approved?',
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' },
        combinator: 'and',
        conditions: [
          {
            leftValue: expr('={{ $json.public_email }}'),
            operator: { type: 'string', operation: 'notEmpty' },
            rightValue: ''
          }
        ]
      }
    }
  }
});

const needsVerify = ifElse({
  version: 2.2,
  config: {
    name: 'Needs QEV Verify?',
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' },
        combinator: 'and',
        conditions: [
          {
            leftValue: expr('={{ $json._needs_verify }}'),
            operator: { type: 'boolean', operation: 'true' },
            rightValue: ''
          }
        ]
      }
    }
  }
});

const qevVerify = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.5,
  config: {
    name: 'QuickEmailVerification',
    notes: 'Why HTTP: QuickEmailVerification REST. Create httpTemplatedCustomAuth named QuickEmailVerification API with query apikey={{api_key}}. Or set Contabo env QUICK_EMAIL_VERIFICATION_API_KEY. Do not put the raw key in git.',
    parameters: {
      method: 'GET',
      url: expr("={{ 'https://api.quickemailverification.com/v1/verify?email=' + encodeURIComponent($json.public_email) }}"),
      authentication: 'genericCredentialType',
      genericAuthType: 'httpTemplatedCustomAuth',
      options: { timeout: 30000 }
    },
    credentials: {
      httpTemplatedCustomAuth: newCredential('QuickEmailVerification API')
    }
  }
});

const mapQev = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Map QEV Result',
    parameters: {
      jsCode: `// Why Code: normalize QuickEmailVerification result onto the lead row.
const lead = $('Needs QEV Verify?').item.json;
const res = $input.first().json || {};
const raw = String(res.result || res.status || '').toLowerCase();
let email_status = 'unknown';
if (raw === 'valid') email_status = 'valid';
else if (raw === 'invalid') email_status = 'invalid';
else if (raw === 'unknown') email_status = 'unknown';
else if (String(res.disposable || '').toLowerCase() === 'true') email_status = 'invalid';
else if (String(res.accept_all || res.acceptAll || '').toLowerCase() === 'true') email_status = 'catch_all_ok';
const safe = String(res.safe_to_send || res.safeToSend || '').toLowerCase();
if (safe === 'true' && email_status === 'unknown') email_status = 'valid';
if (safe === 'false' && email_status === 'valid') email_status = 'invalid';
return [{
  json: {
    ...lead,
    email_status,
    email_checked_at: new Date().toISOString(),
    _qev_result: raw,
    _qev_reason: String(res.reason || res.message || '')
  }
}];`
    }
  }
});

const writeEmailStatus = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Write Email Status',
    parameters: {
      resource: 'sheet',
      operation: 'appendOrUpdate',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'leads' },
      columns: {
        mappingMode: 'defineBelow',
        matchingColumns: ['organization_name', 'source_url'],
        value: {
          organization_name: expr('={{ $json.organization_name }}'),
          source_url: expr('={{ $json.source_url }}'),
          email_status: expr('={{ $json.email_status }}'),
          email_checked_at: expr('={{ $json.email_checked_at }}')
        },
        schema: [
          { id: 'organization_name', displayName: 'organization_name', type: 'string', canBeUsedToMatch: true },
          { id: 'source_url', displayName: 'source_url', type: 'string', canBeUsedToMatch: true },
          { id: 'email_status', displayName: 'email_status', type: 'string', canBeUsedToMatch: true },
          { id: 'email_checked_at', displayName: 'email_checked_at', type: 'string', canBeUsedToMatch: true }
        ]
      },
      options: { cellFormat: 'USER_ENTERED' }
    },
    credentials: sheetsCred
  }
});

const emailOkAfterVerify = ifElse({
  version: 2.2,
  config: {
    name: 'Email OK After Verify?',
    parameters: {
      conditions: {
        options: { caseSensitive: false, leftValue: '', typeValidation: 'loose' },
        combinator: 'or',
        conditions: [
          {
            leftValue: expr('={{ $json.email_status }}'),
            operator: { type: 'string', operation: 'equals' },
            rightValue: 'valid'
          },
          {
            leftValue: expr('={{ $json.email_status }}'),
            operator: { type: 'string', operation: 'equals' },
            rightValue: 'catch_all_ok'
          },
          {
            leftValue: expr('={{ $json._verify_on }}'),
            operator: { type: 'boolean', operation: 'false' },
            rightValue: ''
          }
        ]
      }
    }
  }
});

const emailOkSkipVerify = ifElse({
  version: 2.2,
  config: {
    name: 'Email OK Skip Verify?',
    parameters: {
      conditions: {
        options: { caseSensitive: false, leftValue: '', typeValidation: 'loose' },
        combinator: 'or',
        conditions: [
          {
            leftValue: expr('={{ $json.email_status }}'),
            operator: { type: 'string', operation: 'equals' },
            rightValue: 'valid'
          },
          {
            leftValue: expr('={{ $json.email_status }}'),
            operator: { type: 'string', operation: 'equals' },
            rightValue: 'catch_all_ok'
          },
          {
            leftValue: expr('={{ $json._verify_on }}'),
            operator: { type: 'boolean', operation: 'false' },
            rightValue: ''
          }
        ]
      }
    }
  }
});

const sendAfterVerify = node({
  type: 'n8n-nodes-base.gmail',
  version: 2.2,
  config: {
    name: 'Send After Verify',
    parameters: {
      resource: 'message',
      operation: 'send',
      sendTo: expr('={{ $json.public_email }}'),
      subject: expr('={{ $json.draft_subject }}'),
      emailType: 'html',
      message: expr('={{ $json.draft_body_html }}'),
      options: {
        appendAttribution: false,
        senderName: expr('={{ $json._from_name }}'),
        replyTo: expr('={{ $json._reply_to }}')
      }
    },
    credentials: gmailCred
  }
});

const sendSkipVerify = node({
  type: 'n8n-nodes-base.gmail',
  version: 2.2,
  config: {
    name: 'Send Skip Verify',
    parameters: {
      resource: 'message',
      operation: 'send',
      sendTo: expr('={{ $json.public_email }}'),
      subject: expr('={{ $json.draft_subject }}'),
      emailType: 'html',
      message: expr('={{ $json.draft_body_html }}'),
      options: {
        appendAttribution: false,
        senderName: expr('={{ $json._from_name }}'),
        replyTo: expr('={{ $json._reply_to }}')
      }
    },
    credentials: gmailCred
  }
});

const markSentAfterVerify = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Mark Sent After Verify',
    parameters: {
      resource: 'sheet',
      operation: 'appendOrUpdate',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'leads' },
      columns: {
        mappingMode: 'defineBelow',
        matchingColumns: ['organization_name', 'source_url'],
        value: {
          organization_name: expr('={{ $json.organization_name }}'),
          source_url: expr('={{ $json.source_url }}'),
          outreach_status: 'Sent',
          sent_at: expr('={{ $now.toISO() }}'),
          approved_to_send: 'FALSE',
          email_status: expr('={{ $json.email_status }}'),
          email_checked_at: expr('={{ $json.email_checked_at || $now.toISO() }}')
        },
        schema: [
          { id: 'organization_name', displayName: 'organization_name', type: 'string', canBeUsedToMatch: true },
          { id: 'source_url', displayName: 'source_url', type: 'string', canBeUsedToMatch: true },
          { id: 'outreach_status', displayName: 'outreach_status', type: 'string', canBeUsedToMatch: true },
          { id: 'sent_at', displayName: 'sent_at', type: 'string', canBeUsedToMatch: true },
          { id: 'approved_to_send', displayName: 'approved_to_send', type: 'string', canBeUsedToMatch: true },
          { id: 'email_status', displayName: 'email_status', type: 'string', canBeUsedToMatch: true },
          { id: 'email_checked_at', displayName: 'email_checked_at', type: 'string', canBeUsedToMatch: true }
        ]
      },
      options: { cellFormat: 'USER_ENTERED' }
    },
    credentials: sheetsCred
  }
});

const markSentSkipVerify = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.7,
  config: {
    name: 'Mark Sent Skip Verify',
    parameters: {
      resource: 'sheet',
      operation: 'appendOrUpdate',
      documentId: { __rl: true, mode: 'id', value: SHEET },
      sheetName: { __rl: true, mode: 'name', value: 'leads' },
      columns: {
        mappingMode: 'defineBelow',
        matchingColumns: ['organization_name', 'source_url'],
        value: {
          organization_name: expr('={{ $json.organization_name }}'),
          source_url: expr('={{ $json.source_url }}'),
          outreach_status: 'Sent',
          sent_at: expr('={{ $now.toISO() }}'),
          approved_to_send: 'FALSE',
          email_status: expr('={{ $json.email_status }}'),
          email_checked_at: expr('={{ $json.email_checked_at || $now.toISO() }}')
        },
        schema: [
          { id: 'organization_name', displayName: 'organization_name', type: 'string', canBeUsedToMatch: true },
          { id: 'source_url', displayName: 'source_url', type: 'string', canBeUsedToMatch: true },
          { id: 'outreach_status', displayName: 'outreach_status', type: 'string', canBeUsedToMatch: true },
          { id: 'sent_at', displayName: 'sent_at', type: 'string', canBeUsedToMatch: true },
          { id: 'approved_to_send', displayName: 'approved_to_send', type: 'string', canBeUsedToMatch: true },
          { id: 'email_status', displayName: 'email_status', type: 'string', canBeUsedToMatch: true },
          { id: 'email_checked_at', displayName: 'email_checked_at', type: 'string', canBeUsedToMatch: true }
        ]
      },
      options: { cellFormat: 'USER_ENTERED' }
    },
    credentials: sheetsCred
  }
});

const senderComplete = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Sender Complete',
    parameters: {
      mode: 'manual',
      assignments: {
        assignments: [
          { id: 'done', name: 'done', type: 'boolean', value: true }
        ]
      }
    }
  }
});

export default workflow('ecowise-outreach-sender', 'ecoWise Outreach Sender')
  .add(start)
  .to(readConfig)
  .to(readLeads)
  .to(selectApproved)
  .to(
    loop
      .onEachBatch(
        hasAny
          .onTrue(
            needsVerify
              .onTrue(
                qevVerify
                  .to(mapQev)
                  .to(writeEmailStatus)
                  .to(
                    emailOkAfterVerify
                      .onTrue(sendAfterVerify.to(markSentAfterVerify.to(nextBatch(loop))))
                      .onFalse(nextBatch(loop))
                  )
              )
              .onFalse(
                emailOkSkipVerify
                  .onTrue(sendSkipVerify.to(markSentSkipVerify.to(nextBatch(loop))))
                  .onFalse(nextBatch(loop))
              )
          )
          .onFalse(nextBatch(loop))
      )
      .onDone(senderComplete)
  );
