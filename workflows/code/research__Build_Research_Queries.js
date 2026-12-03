// Why Code: turn config filters into Exa queries and classifier rules (templates editable on config tab).
// Audience, topic and client positioning are all config-driven so this same engine can serve any region/ICP.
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
const maxCand = Number(cfg.research_max_candidates || 8);
const minQuality = Number(cfg.min_quality_score || 60);
const lanes = cfg.lanes || 'developer,asset_owner,c_and_i,installer';
const topic = cfg.research_topic || 'solar';
const brands = cfg.research_brand_seeds || 'Felicity Solar, SunKing, Greenlight Planet, Arnergy, Daystar, Lumos, CrossBoundary, Starsight';
const audience = cfg.audience_description || ('Private-sector ' + topic + ' developers, asset owners, C&I operators, installers/EPCs, and major brands/distributors in ' + place + '.');
const positioning = cfg.client_positioning || 'ecoWise by Vectar sells carbon-credit and climate-finance access for distributed solar (digital MRV, Gold Standard programme). Never pitch module supply, inverter sales, EPC subcontracting, O&M contracts, manufacturing, or co-developing plants.';

function fill(tpl) {
  let s = String(tpl || '');
  const pairs = [
    ['{country}', country],
    ['{region_or_state}', region],
    ['{city}', city],
    ['{place}', place],
    ['{min_capacity_kwp}', String(minKw)],
    ['{max_capacity_kwp}', String(maxKw)],
    ['{brands}', brands],
    ['{topic}', topic],
    ['{audience}', audience],
    ['{positioning}', positioning]
  ];
  for (const [a, b] of pairs) s = s.split(a).join(b);
  return s;
}

let queries = [];
const customExa = fill(cfg.research_exa_queries || '').trim();
if (customExa) {
  queries = customExa.split(';').map(s => s.trim()).filter(Boolean);
} else {
  const dayBucket = Math.floor(Date.now() / 86400000) % 4;
  const brandOr = brands.split(',').slice(0, 4).map(b => b.trim()).filter(Boolean).join(' OR ');
  const queryBanks = [
    [
      'linkedin ' + topic + ' commissioned OR "successfully installed" OR "project completed" ' + place,
      'C&I rooftop ' + topic + ' EPC OR installer commissioned kWp OR MW ' + place,
      'mini-grid developer awarded OR commissioned ' + place,
      (brandOr || topic) + ' ' + topic + ' ' + country
    ],
    [
      'site:linkedin.com/posts ' + topic + ' PPA OR hybrid OR "went live" ' + place,
      topic + ' asset owner OR IPP OR RESCO plant commissioned ' + place + ' kWp OR MW',
      'brewery OR factory OR warehouse ' + topic + ' installation ' + place
    ],
    [
      topic + ' hybrid storage commissioned ' + place,
      'EPC ' + topic + ' "MW installed" OR "projects delivered" ' + country,
      'captive industrial ' + topic + ' plant ' + country + ' developer OR RESCO'
    ],
    [
      'mini-grid developer consortium ' + country + ' private company',
      'commercial industrial ' + topic + ' portfolio ' + country + ' kWp carbon OR climate',
      'linkedin ' + topic + ' win OR milestone OR commissioning ' + country + ' developer OR EPC'
    ]
  ];
  queries = queryBanks[dayBucket];
}

const defaultPrompt = [
  'Find ' + audience,
  'Must try to surface well-known names when public: ' + brands + '.',
  'Prefer sources that include a public email (info@, contact@, sales@, support@) or a Contact page with a visible email.',
  'Prefer public project wins: commissioned sites, PPAs, hybrid installs, LinkedIn posts, capacity between ' + minKw + ' and ' + maxKw + ' kWp when stated.',
  'Exclude ministries, government agencies, regulators, and associations-without-assets.',
  'Client positioning: ' + positioning
].join(' ');

const tpl = fill(cfg.research_query_template || '').trim();
const user_prompt = tpl || defaultPrompt;
const dayBucket = Math.floor(Date.now() / 86400000) % 4;

return [{
  json: {
    cfg, country, region, city, place, minKw, maxKw, maxCand, minQuality,
    lanes, brands, topic, audience, positioning,
    query: queries.join(' ; '),
    queries,
    dayBucket,
    user_prompt
  }
}];
