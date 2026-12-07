// Workflow: ecoWise Lead Research (zmb74Y2JZ0hVQwMI)
// Node: Build Research Queries

// Why Code: read config and generate 2 clean, focused semantic Exa queries (no OR-soup) from 6 rotating Nigerian solar banks.
const cfgRows = $('Read Config').all().map(i => i.json || {});
const cfg = {};
for (const r of cfgRows) {
  const k = String(r.key || '').trim();
  if (!k || k === 'key') continue;
  cfg[k] = String(r.value ?? '').trim();
}
if (String(cfg.research_enabled || 'TRUE').toUpperCase() === 'FALSE') {
  return [{ json: { _skip: true, reason: 'research_enabled=FALSE', cfg } }];
}
const country = cfg.country || 'Nigeria';
const region = cfg.region_or_state || '';
const city = cfg.city || '';
const place = [city, region, country].filter(Boolean).join(', ');
const minKw = Number(cfg.min_capacity_kwp || 10);
const maxKw = Number(cfg.max_capacity_kwp || 15000);
const maxCand = Math.max(1, Math.min(20, Number(cfg.research_max_candidates || 10)));
const minQuality = Number(cfg.min_quality_score || 60);
const lanes = cfg.lanes || 'developer,asset_owner,c_and_i,installer';
const topic = cfg.research_topic || 'distributed solar';
const startDate = new Date(Date.now() - 540 * 86400000).toISOString().slice(0, 10);
const excludeDomains = [
  'facebook.com', 'youtube.com', 'wikipedia.org', 'pinterest.com', 'tiktok.com',
  'reddit.com', 'instagram.com', 'gov.ng', 'edu.ng',
  'punchng.com', 'vanguardngr.com', 'thisdaylive.com', 'guardian.ng', 'businessday.ng'
];

let queries = [];
const customExa = String(cfg.research_exa_queries || '').trim();
if (customExa) {
  queries = customExa.split(';').map(s => s.trim()).filter(Boolean).slice(0, 3);
} else {
  const dayBucket = Math.floor(Date.now() / 86400000) % 6;
  const banks = [
    [
      'private solar mini-grid developer commissioned projects in ' + place + ' kWp MW',
      'commercial industrial C&I solar PPA rooftop plant commissioned in ' + place
    ],
    [
      'distributed solar hybrid power plant factory brewery warehouse in ' + place,
      'REA DARES NEP mini-grid developer company portfolio ' + country
    ],
    [
      'Arnergy Daystar Power Starsight CrossBoundary Energy solar project ' + country,
      'Havenhill Synergy Husk Power Prado Power Darway Coast mini-grid ' + country
    ],
    [
      'ACOB Lighting Rubitec Solar Auxano Rensource Sosai GVE Projects ' + country,
      'diesel generator replacement solar hybrid commercial site ' + place
    ],
    [
      'captive industrial solar IPP RESCO plant commissioned ' + place + ' MWp kWp',
      'agricultural cold storage agro-processing solar mini-grid developer ' + country
    ],
    [
      'commercial solar EPC contractor portfolio projects delivered ' + place + ' kWp',
      'private hospital estate telecom tower solar hybrid developer ' + country
    ]
  ];
  queries = banks[dayBucket];
}

return queries.map((q, idx) => ({
  json: {
    _skip: false,
    query_index: idx + 1,
    exa_query: q,
    start_date: startDate,
    exclude_domains: excludeDomains,
    cfg,
    country,
    region,
    city,
    place,
    minKw,
    maxKw,
    maxCand,
    minQuality,
    lanes,
    topic
  }
}));

