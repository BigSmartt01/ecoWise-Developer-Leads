// Workflow: ecoWise Developer Leads (xc2ywAuGsGgiPy0n)
// Node: Flatten Crawl Result

const src = $('Loop Sources').item.json;
const resp = $input.first().json || {};
const res = Array.isArray(resp.results) ? resp.results[0] : (resp.result || resp);
let md = '';
if (typeof res?.markdown === 'string') md = res.markdown;
else if (res?.markdown?.raw_markdown) md = res.markdown.raw_markdown;
else if (res?.markdown?.fit_markdown) md = res.markdown.fit_markdown;
else if (typeof res?.cleaned_html === 'string') md = res.cleaned_html.replace(/<[^>]+>/g, ' ');
else if (typeof res?.extracted_content === 'string') md = res.extracted_content;
const cleaned = String(md || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 28000);
const ok = Boolean(cleaned && cleaned.length >= 120 && !resp.error);
return [{
  json: {
    source_name: src.source_name,
    source_url: src.source_url,
    source_type: src.source_type,
    crawl_mode: src.crawl_mode,
    has_text: ok,
    crawl_status: ok ? 'crawled' : (resp.error ? 'crawl_error' : 'empty_page'),
    crawl_error: resp.error ? String(resp.error?.message || resp.error).slice(0, 200) : '',
    page_text: cleaned
  }
}];
