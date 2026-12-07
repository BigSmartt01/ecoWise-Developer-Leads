// Workflow: ecoWise Outreach Sender (QYQXdFKp4X1vGOyL)
// Node: Map QEV Result

const row = $('Loop Approved').item.json;
const q = $input.first().json || {};
const raw = String(q.result || '').toLowerCase();
const disposable = q.disposable === true || String(q.disposable).toLowerCase() === 'true';
const acceptAll = q.accept_all === true || String(q.accept_all).toLowerCase() === 'true';
const safeToSend = q.safe_to_send;

let status = 'unknown';
if (disposable) status = 'invalid';
else if (acceptAll) status = 'catch_all_risky';
else if (raw === 'invalid') status = 'invalid';
else if (safeToSend === false || String(safeToSend).toLowerCase() === 'false') status = 'invalid';
else if (raw === 'valid') status = 'valid';

return [{
  json: {
    lead_id: row.lead_id,
    email_status: status,
    email_checked_at: new Date().toISOString()
  }
}];
