const brief = $('Build Research Queries').first().json;
const raw = $input.first().json || {};
const results = Array.isArray(raw.results) ? raw.results : [];
const packed = results.slice(0, 6).map((r, idx) => ({ i: idx + 1, title: r.title || '', url: r.url || '', text: String(r.text || r.highlights || '').slice(0, 1000) }));
return [{ json: { brief, result_count: packed.length, sources_pack: packed,
  classify_input: JSON.stringify({ client_positioning: brief.positioning, target_audience: brief.audience, filters: { country: brief.country, region: brief.region, city: brief.city, minKw: brief.minKw, maxKw: brief.maxKw, lanes: brief.lanes, maxCand: 3 }, sources: packed }) } }];
