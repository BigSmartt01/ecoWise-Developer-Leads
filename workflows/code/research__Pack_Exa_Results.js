// Workflow: ecoWise Lead Research (zmb74Y2JZ0hVQwMI)
// Node: Pack Exa Results

// Why Code: aggregate all Exa search hits across queries, strip personal LinkedIn / suppressed / already-seen domains, and pack all fresh sources for Gemini.
const brief = $('Build Research Queries').first().json || {};
let existing = [];
try { existing = $('Read Existing Leads').all().map(i => i.json || {}); } catch (e) { existing = []; }
let suppRows = [];
try { suppRows = $('Read Suppression').all().map(i => i.json || {}); } catch (e) { suppRows = []; }

function hostOf(u) {
  const s = String(u || '').trim().replace(/^https?:\/\//i, '');
  const h = s.split('/')[0].split('?')[0].split('#')[0].toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  return h.indexOf('.') < 0 ? '' : h;
}
const suppDomains = new Set(
  suppRows.filter(r => String(r.entry_type || '').toLowerCase() === 'domain')
    .map(r => String(r.entry_key || '').trim().toLowerCase()).filter(Boolean)
);
const seenUrls = new Set(existing.map(r => String(r.source_url || '').trim().toLowerCase()).filter(Boolean));

function isSuppressedHost(h) {
  if (!h) return false;
  for (const d of suppDomains) {
    if (h === d || h.endsWith('.' + d)) return true;
  }
  return false;
}

const dedupUrls = new Set();
const packed = [];
for (const item of $input.all()) {
  const raw = item.json || {};
  const results = Array.isArray(raw.results) ? raw.results : [];
  for (const r of results) {
    const url = String(r.url || '').trim();
    if (!url || !/^https?:\/\//i.test(url)) continue;
    const lowUrl = url.toLowerCase();
    if (dedupUrls.has(lowUrl) || seenUrls.has(lowUrl)) continue;
    if (/linkedin\.com\/in\//i.test(lowUrl)) continue;
    const h = hostOf(url);
    if (isSuppressedHost(h)) continue;
    const text = String(r.text || r.highlights || '').replace(/\s+/g, ' ').trim();
    if (text.length < 120) continue;
    dedupUrls.add(lowUrl);
    packed.push({
      i: packed.length + 1,
      title: String(r.title || '').slice(0, 140),
      url,
      text: text.slice(0, 1500)
    });
    if (packed.length >= 12) break;
  }
  if (packed.length >= 12) break;
}

return [{
  json: {
    brief,
    result_count: packed.length,
    sources_pack: packed,
    notes: packed.length ? ('packed=' + packed.length) : 'all_exa_results_seen_or_filtered',
    classify_input: JSON.stringify({
      filters: {
        country: brief.country || 'Nigeria',
        region: brief.region || '',
        city: brief.city || '',
        minKw: brief.minKw || 10,
        maxKw: brief.maxKw || 15000,
        lanes: brief.lanes || 'developer,asset_owner,c_and_i,installer',
        maxCand: brief.maxCand || 10
      },
      sources: packed
    })
  }
}];

