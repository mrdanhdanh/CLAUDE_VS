import * as cheerio from 'cheerio';
import { canonicalUrl, fetchText, normalizeWhitespace, stripHtml, toIsoDate } from './lib.mjs';

function cleanTitle(value) {
  return normalizeWhitespace(
    String(value || '')
      .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/g, '$1')
      .replace(/<[^>]+>/g, ' '),
  );
}

function nodeName(node) {
  return String(node?.name || node?.tagName || '').toLowerCase();
}

/** item must be a cheerio wrapper. */
function childrenNamed(item, names) {
  const wanted = new Set(names.map((name) => name.toLowerCase()));
  return item.children().toArray().filter((node) => wanted.has(nodeName(node)));
}

function firstChildText($, item, names) {
  for (const node of childrenNamed(item, names)) {
    const text = normalizeWhitespace($(node).text());
    if (text) return text;
  }
  return '';
}

function extractLink($, item) {
  let fallback = '';
  for (const node of childrenNamed(item, ['link'])) {
    const rel = String(node.attribs?.rel || 'alternate').toLowerCase();
    const href = node.attribs?.href;
    const text = normalizeWhitespace($(node).text());
    const candidate = normalizeWhitespace(href || text);
    if (!candidate) continue;
    if (rel === 'alternate' || rel === '') return candidate;
    if (!fallback && rel !== 'self' && rel !== 'replies' && rel !== 'enclosure') fallback = candidate;
  }
  if (fallback) return fallback;
  const guid = childrenNamed(item, ['guid', 'id'])[0];
  if (guid && String(guid.attribs?.isPermaLink || 'true') !== 'false') {
    const text = normalizeWhitespace($(guid).text());
    if (/^https?:\/\//i.test(text)) return text;
  }
  return '';
}

function extractContent($, item) {
  const encoded = childrenNamed(item, ['content:encoded'])[0];
  if (encoded) {
    const raw = normalizeWhitespace($(encoded).text());
    if (raw) return raw;
  }
  const content = childrenNamed(item, ['content'])[0];
  if (content) {
    const text = normalizeWhitespace($(content).text());
    if (/<\/?[a-z][\s\S]*>/i.test(text)) return text;
    // Some Atom feeds wrap XHTML nodes directly instead of escaping them.
    const inner = normalizeWhitespace($(content).html() || '');
    if (inner && /<\/?[a-z][\s\S]*>/i.test(inner)) return inner;
  }
  const description = childrenNamed(item, ['description', 'summary'])[0];
  if (description) return normalizeWhitespace($(description).text());
  return '';
}

function extractDate($, item, names) {
  const raw = firstChildText($, item, names);
  if (!raw) return null;
  let normalized = raw;
  // Korean feeds often omit timezone: "2026-12-26 22:48:28" → assume KST (+09:00).
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(raw)) normalized = raw.replace(' ', 'T') + '+09:00';
  return toIsoDate(normalized);
}

/**
 * Parse an RSS 2.0 / RSS 1.0 (RDF) / Atom document into normalized items.
 */
export function parseFeed(xml, source, feedUrl) {
  const $ = cheerio.load(xml, { xmlMode: true });
  let nodes = $('item').toArray();
  if (nodes.length === 0) nodes = $('entry').toArray();
  const items = [];
  const seen = new Set();

  for (const node of nodes) {
    const item = $(node);
    const title = cleanTitle(firstChildText($, item, ['title']));
    const rawLink = extractLink($, item);
    if (!title || !rawLink) continue;
    const url = canonicalUrl(rawLink, feedUrl);
    if (!/^https?:\/\//i.test(url) || seen.has(url)) continue;
    seen.add(url);

    const contentHtml = extractContent($, item);
    const summaryRaw = firstChildText($, item, ['description', 'summary', 'subtitle']);
    const summary = stripHtml(summaryRaw || contentHtml).slice(0, 600);
    const publishedAt = extractDate($, item, ['pubDate', 'published', 'updated', 'dc:date', 'date']);
    const author = firstChildText($, item, ['dc:creator', 'author', 'byline', 'creator']).slice(0, 120);
    const categories = childrenNamed(item, ['category', 'subject'])
      .map((cat) => normalizeWhitespace($(cat).text()))
      .filter(Boolean)
      .slice(0, 6);

    items.push({
      sourceId: source.id,
      sourceName: source.name,
      title,
      url,
      publishedAt: publishedAt || new Date().toISOString(),
      hasPublishedAt: Boolean(publishedAt),
      summary,
      contentHtml,
      author,
      categories,
      lang: source.lang,
    });
  }

  items.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  return items;
}

export async function fetchFeed(source, { timeout = 15000, maxItems = 30 } = {}) {
  const started = Date.now();
  const result = await fetchText(source.feed, {
    timeout,
    retries: 1,
    accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5',
  });
  const items = parseFeed(result.text, source, result.finalUrl || source.feed).slice(0, maxItems);
  return {
    sourceId: source.id,
    items,
    status: items.length > 0 ? 'ok' : 'empty',
    durationMs: Date.now() - started,
    fetchedAt: new Date().toISOString(),
  };
}
