// Workflow: ecoWise Maps Leads (AINonShEKSPMZHJl)
// Node: Build Places Query

// Why Code: check maps_enabled kill switch and rotate across Nigerian commercial/industrial states by day.
const cfgRows = $('Read Config').all().map(i => i.json || {});
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
if (String(cfg.maps_enabled || 'FALSE').toUpperCase() !== 'TRUE') {
  return [{ json: { _skip: true, reason: 'maps_enabled=FALSE', cfg } }];
}
const country = cfg.country || 'Nigeria';
let region = cfg.region_or_state || '';
const city = cfg.city || '';
if (!region && !city) {
  const states = String(cfg.maps_states_rotation || 'Lagos,FCT,Ogun,Rivers,Oyo,Kano,Enugu,Kaduna,Anambra,Delta')
    .split(',').map(s => s.trim()).filter(Boolean);
  if (states.length) {
    const dayIdx = Math.floor(Date.now() / 86400000) % states.length;
    region = states[dayIdx];
  }
}
const place = [city, region, country].filter(Boolean).join(', ');
const minKw = Number(cfg.min_capacity_kwp || 10);
const maxKw = Number(cfg.max_capacity_kwp || 15000);
const minQuality = Number(cfg.min_quality_score || 60);
const maxCand = Math.max(1, Math.min(20, Number(cfg.maps_max_candidates || 8)));

let tpl = String(cfg.maps_query_template || 'commercial industrial solar EPC developer in {place}').trim();
const pairs = [
  ['{country}', country],
  ['{region_or_state}', region],
  ['{city}', city],
  ['{place}', place]
];
for (const [a, b] of pairs) tpl = tpl.split(a).join(b);
const extra = String(cfg.maps_query_extra || '').trim();
const query = extra ? (tpl + ' ' + extra) : tpl;

return [{
  json: {
    _skip: false,
    cfg,
    country,
    region,
    city,
    place,
    minKw,
    maxKw,
    minQuality,
    maxCand,
    query
  }
}];

