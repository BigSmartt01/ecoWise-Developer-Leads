// Workflow: ecoWise Developer Leads (xc2ywAuGsGgiPy0n)
// Node: Summarize Source Result

const items = $input.all();
const src = $('Check Content Hash').item.json;
return [{
  json: {
    source_name: src.source_name,
    source_url: src.source_url,
    contentHash: src.contentHash,
    items_found: items.length,
    status: 'ok',
    notes: 'added=' + items.length
  }
}];
