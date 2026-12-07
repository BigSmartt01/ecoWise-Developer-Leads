// Workflow: ecoWise Website Finder (5H7pHyoUJr3mjVc1)
// Node: Summarize Finder Run

// Why Code: count the writes that actually happened in this run for the sources_log entry.
let rows = [];
try { rows = rows.concat($('Upsert Places Website').all().map(function(i){ return i.json || {}; })); } catch (e) {}
try { rows = rows.concat($('Upsert Exa Website').all().map(function(i){ return i.json || {}; })); } catch (e) {}
const found = rows.filter(function(r){ return String(r.public_website || '').trim() !== ''; }).length;
return [{ json: { items_found: found, checked: rows.length, status: 'ok', notes: 'website_found=' + found + ' of ' + rows.length } }];
