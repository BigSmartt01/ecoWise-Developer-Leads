// Why Code: turn config filters into a Places Text Search query (template on config tab).
const rows = $input.all().map(i => i.json);
const cfg = {};
for (const r of rows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
const country = cfg.country || 'Nigeria';
const region = cfg.region_or_state || '';
const city = cfg.city || '';
if (city && !country) {
  return [{ json: { error: 'city_requires_country', cfg } }];
}
const place = [city, region, country].filter(Boolean).join(', ');
const minKw = Number(cfg.min_capacity_kwp || 10);
const maxKw = Number(cfg.max_capacity_kwp || 15000);
const maxCand = Number(cfg.maps_max_candidates || cfg.research_max_candidates || 8);

function fill(tpl) {
  let s = String(tpl || '');
  const pairs = [
    ['{country}', country],
    ['{region_or_state}', region],
    ['{city}', city],
    ['{place}', place],
    ['{min_capacity_kwp}', String(minKw)],
    ['{max_capacity_kwp}', String(maxKw)]
  ];
  for (const [a, b] of pairs) s = s.split(a).join(b);
  return s;
}

const tpl = fill(cfg.maps_query_template || '').trim();
let query = tpl || ('solar installer OR solar EPC OR rooftop solar company in ' + place);
const extra = fill(cfg.maps_query_extra || '').trim();
if (extra) query = query + ' OR ' + extra;

return [{
  json: {
    cfg, country, region, city, place, minKw, maxKw, maxCand,
    query,
    user_prompt: query
  }
}];
