// Workflow: ecoWise Developer Leads (xc2ywAuGsGgiPy0n)
// Node: Build Active Source List

const cfgRows = $('Read Config').all().map(r => r.json);
const cfg = {};
for (const r of cfgRows) { if (r.key) cfg[String(r.key).trim()] = String(r.value ?? '').trim(); }
const runId = 'run_' + Date.now();
if (String(cfg.crawl_enabled || 'true').toLowerCase() !== 'true') {
  return [{ json: { _skip: true, _run_id: runId, reason: 'crawl_enabled=FALSE' } }];
}
const rows = $('Read Sources').all().map(r => r.json).filter(r => r && r.source_url);
const active = rows.filter(r => ['true','yes','1'].includes(String(r.active || '').trim().toLowerCase()));
if (!active.length) {
  return [{ json: { _skip: true, _run_id: runId, reason: 'no_active_sources' } }];
}
return active.map(r => ({
  json: {
    _skip: false,
    _run_id: runId,
    source_name: String(r.source_name || '').trim(),
    source_url: String(r.source_url || '').trim(),
    source_type: String(r.source_type || 'article').trim(),
    crawl_mode: String(r.crawl_mode || 'article').trim().toLowerCase(),
    source_notes: String(r.notes || '').trim()
  }
}));
