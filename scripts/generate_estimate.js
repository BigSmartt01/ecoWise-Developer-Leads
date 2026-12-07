#!/usr/bin/env node
/**
 * Generate a branded 1-page ecoWise Carbon Revenue Estimate (HTML + optional PDF via Edge/Chrome)
 * Usage:
 *   node scripts/generate_estimate.js <lead_id>
 *   node scripts/generate_estimate.js --org "Olam Agri" --kwp 1500 --location "Kaduna, Nigeria" --segment B --signal "Commissioned 1,500 kW solar plant"
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const SHEET_ID = '1W_d1GdkVrR5Q7jX-9HZpc4C_70WPrFsasRd0DJ-g1D4';
const REPO = path.resolve(__dirname, '..');
const TEMPLATE_PATH = path.join(REPO, 'templates', 'ecowise_one_page_estimate.html');
const OUT_DIR = path.join(REPO, 'outputs', 'estimates');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      args[argv[i].slice(2)] = argv[i + 1] || '';
      i++;
    } else if (!args.leadId) {
      args.leadId = argv[i];
    }
  }
  return args;
}

function readSheetJson(range) {
  const raw = execSync(`gsheets readonly read ${SHEET_ID} "${range}" --json`, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  return JSON.parse(raw);
}

function fmtUsd(n) {
  return '$' + Math.round(n / 100) * 100 >= 1000
    ? '$' + (Math.round(n / 100) * 100).toLocaleString('en-US')
    : '$' + Math.round(n).toLocaleString('en-US');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  let lead = {
    lead_id: args.leadId || 'custom',
    organization_name: args.org || '',
    capacity_kwp: args.kwp || '',
    location: args.location || 'Nigeria',
    segment: (args.segment || 'B').toUpperCase(),
    signal_summary: args.signal || '',
    public_email: args.email || ''
  };

  let cfg = {
    draft_from_name: 'Smart Ayodele',
    draft_reply_to: 'support@vectar.io',
    booking_url: '',
    email_logo_url: 'https://cdn.jsdelivr.net/gh/BigSmartt01/ecoWise-Developer-Leads@main/docs/assets/ecowise_logo_email.png'
  };

  if (args.leadId && !args.org) {
    const cfgRows = readSheetJson('config!A1:B60');
    for (const r of cfgRows.slice(1)) {
      if (r[0]) cfg[String(r[0]).trim()] = String(r[1] || '').trim();
    }
    const leadRows = readSheetJson('leads!A1:AX200');
    const hdr = leadRows[0];
    const idx = k => hdr.indexOf(k);
    const hit = leadRows.slice(1).find(r => r[0] === args.leadId);
    if (!hit) {
      console.error('Lead ID not found in Sheets:', args.leadId);
      process.exit(1);
    }
    lead.organization_name = hit[idx('organization_name')] || 'Your Organization';
    lead.capacity_kwp = hit[idx('capacity_kwp')] || '';
    lead.location = [hit[idx('city')], hit[idx('region_or_state')], hit[idx('country')]].filter(Boolean).join(', ') || hit[idx('location_mentioned')] || 'Nigeria';
    lead.segment = (hit[idx('segment')] || 'B').toUpperCase();
    lead.signal_summary = hit[idx('signal_summary')] || '';
    lead.public_email = hit[idx('public_email')] || '';
  }

  if (!lead.organization_name) {
    console.error('Usage: node scripts/generate_estimate.js <lead_id> OR --org "Company" --kwp 250 --location "Lagos, Nigeria"');
    process.exit(1);
  }

  const rawKwp = Number(String(lead.capacity_kwp || '').replace(/[^0-9.]/g, ''));
  const hasKwp = !isNaN(rawKwp) && rawKwp > 0;
  const modeledKwp = hasKwp ? rawKwp : 250;

  // Playbook benchmark: 250 kWp -> ~$8,500/yr developer share ($34/kWp/yr midpoint; conservative-to-base range $28-$40/kWp/yr)
  const lowAnnual = modeledKwp * 28;
  const highAnnual = modeledKwp * 40;
  const estMwh = Math.round(modeledKwp * 1.55); // ~1,550 kWh/kWp/yr Nigerian solar yield
  const tco2Low = Math.round(estMwh * 0.55);
  const tco2High = Math.round(estMwh * 0.72);

  const segMap = {
    A: 'Segment A (Off-Grid Mini-Grid)',
    B: 'Segment B (C&I / Interconnected Solar)',
    C: 'Segment C (Generator Replacement / EPC)'
  };
  const segLabel = segMap[lead.segment] || 'Segment B (Distributed Solar)';

  const capDisplay = hasKwp
    ? (rawKwp >= 1000 ? `${rawKwp.toLocaleString('en-US')} kWp (${(rawKwp / 1000).toFixed(2).replace(/\.00$/, '')} MWp)` : `${rawKwp.toLocaleString('en-US')} kWp`)
    : '250 kWp (Illustrative Benchmark)';

  const heroSummary = lead.signal_summary
    ? `Prepared specifically around ${lead.organization_name}'s solar footprint (${lead.signal_summary.replace(/\.$/, '')}). Below is an indicative view of the recurring carbon revenue your clean solar power can unlock under ecoWise.`
    : `Prepared for ${lead.organization_name} in ${lead.location}. Below is an indicative view of the recurring annual carbon revenue your clean solar generation can unlock under ecoWise without manual paperwork bottlenecks.`;

  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const bookingUrl = cfg.booking_url || '';
  const ctaHref = bookingUrl
    ? `${bookingUrl}${bookingUrl.includes('?') ? '&' : '?'}email=${encodeURIComponent(lead.public_email)}&notes=${encodeURIComponent('ecoWise 1-Page Estimate Follow-up - ' + lead.organization_name)}`
    : `mailto:${encodeURIComponent(cfg.draft_reply_to)}?subject=${encodeURIComponent('20-Min ecoWise Screening Call - ' + lead.organization_name)}`;
  const ctaLabel = bookingUrl ? 'Book 20-Min Call ->' : 'Reply to Schedule Call ->';

  // Use embedded base64 logo for standalone local/PDF files so PDF rendering NEVER fails offline!
  const logoFile = path.join(REPO, 'docs', 'assets', 'ecowise_logo_email.png');
  const logoSrc = fs.existsSync(logoFile)
    ? 'data:image/png;base64,' + fs.readFileSync(logoFile).toString('base64')
    : cfg.email_logo_url;

  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const vars = {
    organization_name: esc(lead.organization_name),
    location: esc(lead.location),
    capacity_display: esc(capDisplay),
    segment_label: esc(segLabel),
    date_str: esc(dateStr),
    hero_summary: esc(heroSummary),
    annual_rev_range: `${fmtUsd(lowAnnual)} - ${fmtUsd(highAnnual)}`,
    ten_year_range: `${fmtUsd(lowAnnual * 10)} - ${fmtUsd(highAnnual * 10)}`,
    est_mwh_year: estMwh.toLocaleString('en-US'),
    est_tco2_range: `${tco2Low.toLocaleString('en-US')} - ${tco2High.toLocaleString('en-US')}`,
    from_name: esc(cfg.draft_from_name || 'Smart Ayodele'),
    reply_to: esc(cfg.draft_reply_to || 'support@vectar.io'),
    cta_href: esc(ctaHref),
    cta_label: esc(ctaLabel),
    logo_src: logoSrc
  };

  let html = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  for (const [k, v] of Object.entries(vars)) {
    html = html.split(`{{${k}}}`).join(v);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const slug = lead.organization_name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const htmlOut = path.join(OUT_DIR, `${slug}_ecowise_estimate.html`);
  fs.writeFileSync(htmlOut, html, 'utf8');
  console.log('Generated HTML:', htmlOut);

  // Try headless Edge/Chrome PDF export on Windows automatically
  const pdfOut = path.join(OUT_DIR, `${slug}_ecowise_estimate.pdf`);
  const browsers = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  ];
  const browser = browsers.find(b => fs.existsSync(b));
  if (browser) {
    try {
      const fileUrl = 'file:///' + htmlOut.replace(/\\/g, '/');
      execSync(`"${browser}" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf="${pdfOut}" "${fileUrl}"`, { stdio: 'ignore', timeout: 20000 });
      if (fs.existsSync(pdfOut)) console.log('Generated PDF:', pdfOut);
    } catch (e) {
      console.log('PDF auto-export skipped (open HTML in browser and Ctrl+P -> Save as PDF):', e.message);
    }
  }
}

main();
