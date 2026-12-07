// Workflow: ecoWise Developer Leads (xc2ywAuGsGgiPy0n)
// Node: Check Content Hash

const item = $input.first().json;
const knownRows = $('Get Known Source Hashes').all().map(r => r.json).filter(r => r && r.sourceUrl);
const prev = knownRows.find(r => String(r.sourceUrl || '').trim() === String(item.source_url || '').trim());
const prevHash = prev ? String(prev.contentHash || '').trim() : '';
const currHash = String(item.contentHash || '').trim();
const unchanged = Boolean(prevHash && currHash && prevHash === currHash);
return [{
  json: {
    ...item,
    _unchanged: unchanged,
    prevUnchangedStreak: Number(prev?.unchangedStreak || 0),
    prevLeadCount: Number(prev?.lastLeadCount || 0)
  }
}];
