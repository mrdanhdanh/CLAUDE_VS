import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { JSDOM } from 'jsdom';
import { Readability } from '@mozilla/readability';
import { canonicalUrl, fetchText, normalizeWhitespace, pLimit, stripHtml, truncateText } from './lib.mjs';
import {
  AccessWallError, declaredWordCount, detectPageAccessWall, detectTextAccessWall, looksLikeFeedTeaser, looksLikePreview, stripTailChrome,
} from './access.mjs';

const REMOVE_TAGS = new Set([
  'script', 'style', 'noscript', 'iframe', 'form', 'button', 'input', 'select', 'textarea', 'svg', 'canvas',
  'video', 'audio', 'object', 'embed', 'nav', 'aside', 'footer', 'header', 'dialog', 'template', 'link', 'meta',
]);
const ALLOWED_TAGS = new Set([
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'a', 'strong', 'b', 'em',
  'i', 'u', 's', 'del', 'br', 'hr', 'figure', 'figcaption', 'img', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th',
  'td', 'caption', 'div', 'span', 'dl', 'dt', 'dd', 'sup', 'sub', 'mark', 'small',
]);
const BOILERPLATE_RE = /^(the post\b.+\bappeared first on\b|continue reading\b|read more\b|đọc thêm\b|bài viết này xuất hiện đầu tiên|related:\s*$)/i;
const TRACKING_IMG_RE = /(pixel|feedburner|doubleclick|google-analytics|googletagmanager|adservice|scorecardresearch|quantserve|1x1|spacer|blank\.gif|transparent\.png)/i;
const EXT_BY_MIME = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'image/avif': 'avif', 'image/bmp': 'bmp',
};

function parseReadability(html, url) {
  const dom = new JSDOM(html, { url });
  try {
    const doc = dom.window.document;
    doc.querySelectorAll('script, style, noscript, template').forEach((node) => node.remove());
    const reader = new Readability(doc, { charThreshold: 180, keepClasses: false });
    const parsed = reader.parse();
    if (!parsed?.content) return null;
    return {
      title: normalizeWhitespace(parsed.title || ''),
      byline: normalizeWhitespace(parsed.byline || ''),
      siteName: normalizeWhitespace(parsed.siteName || ''),
      excerpt: normalizeWhitespace(parsed.excerpt || ''),
      contentHtml: parsed.content,
      textLength: normalizeWhitespace(parsed.textContent || '').length,
    };
  } finally {
    dom.window.close();
  }
}

function firstSrcsetUrl(srcset) {
  const first = String(srcset || '').split(',')[0]?.trim() || '';
  return first.split(/\s+/)[0] || '';
}

/**
 * Sanitize untrusted article HTML to a strict allowlist, resolve links/images
 * and strip layout-breaking extras. Inline markup is preserved so the
 * translator can keep links and emphasis intact.
 */
export function sanitizeArticleHtml(rawHtml, baseUrl, { title = '' } = {}) {
  const $ = cheerio.load(`<div id="article-root">${rawHtml || ''}</div>`);
  const root = $('#article-root');

  // 1. Drop dangerous / non-editorial nodes.
  root.find('*').each((_, el) => {
    const tag = String(el.tagName || '').toLowerCase();
    if (REMOVE_TAGS.has(tag)) $(el).remove();
  });

  // 2. Resolve images before attributes are stripped.
  root.find('img').each((_, el) => {
    const $el = $(el);
    const raw = $el.attr('data-src') || $el.attr('data-original') || $el.attr('data-lazy-src')
      || $el.attr('src') || firstSrcsetUrl($el.attr('srcset'));
    const width = parseInt($el.attr('width') || '0', 10);
    const height = parseInt($el.attr('height') || '0', 10);
    if (!raw || /^data:/i.test(raw.trim()) || TRACKING_IMG_RE.test(raw) || (width && width <= 2) || (height && height <= 2)) {
      $el.remove();
      return;
    }
    let absolute;
    try { absolute = new URL(raw.trim(), baseUrl).toString(); } catch { $el.remove(); return; }
    if (!/^https?:\/\//i.test(absolute)) { $el.remove(); return; }
    $el.attr('data-abs-src', absolute);
  });

  // 3. Resolve links, then strip every attribute from every element.
  root.find('a').each((_, el) => {
    const $el = $(el);
    const href = $el.attr('href');
    if (!href) { $el.replaceWith($el.contents()); return; }
    try {
      const absolute = new URL(href.trim(), baseUrl).toString();
      if (/^(https?:|mailto:)/i.test(absolute)) $el.attr('data-abs-href', absolute);
      else $el.replaceWith($el.contents());
    } catch {
      $el.replaceWith($el.contents());
    }
  });

  root.find('*').each((_, el) => {
    const attribs = el.attribs || {};
    const keep = {};
    if (el.tagName?.toLowerCase() === 'img') {
      keep['data-abs-src'] = attribs['data-abs-src'] || '';
      keep.alt = normalizeWhitespace(attribs.alt || '');
      keep.title = normalizeWhitespace(attribs.title || '');
    }
    if (el.tagName?.toLowerCase() === 'a') {
      keep['data-abs-href'] = attribs['data-abs-href'] || '';
    }
    if (['td', 'th'].includes(el.tagName?.toLowerCase())) {
      if (attribs.colspan) keep.colspan = String(parseInt(attribs.colspan, 10) || 1);
      if (attribs.rowspan) keep.rowspan = String(parseInt(attribs.rowspan, 10) || 1);
    }
    el.attribs = keep;
  });

  // 4. Unwrap unknown tags, normalize headings.
  root.find('*').each((_, el) => {
    const tag = String(el.tagName || '').toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) {
      $(el).replaceWith($(el).contents());
      return;
    }
    if (tag === 'h1') {
      el.tagName = 'h2';
    } else if (/^h[5-6]$/.test(tag)) {
      el.tagName = 'h4';
    }
  });

  // 5. Turn protocol attributes into safe public attributes.
  root.find('a[data-abs-href]').each((_, el) => {
    const $el = $(el);
    const href = $el.attr('data-abs-href');
    $el.attr('href', href);
    $el.attr('target', '_blank');
    $el.attr('rel', 'noopener noreferrer nofollow');
    $el.removeAttr('data-abs-href');
  });
  root.find('img[data-abs-src]').each((_, el) => {
    const $el = $(el);
    $el.attr('src', $el.attr('data-abs-src'));
    $el.removeAttr('data-abs-src');
  });

  // 5b. Strip comments and literal escaped markup that some CMS exports leave
  // as text (e.g. "&lt; img id=... &gt;" on 量子位 pages).
  root.find('*').contents().each((_, node) => {
    if (node.type === 'comment') { $(node).remove(); return; }
    if (node.type === 'text' && /<\s*\/?\s*(?:img|div|span|p|br|a|figure|section|script)\b[^>]*>/i.test(node.data || '')) {
      node.data = String(node.data || '')
        .replace(/<\s*\/?\s*(?:img|div|span|p|br|a|figure|section|script)\b[^>]*>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ');
    }
  });

  // 6. Remove empty nodes and WordPress boilerplate.
  root.find('p, figcaption, div, span, li, blockquote').each((_, el) => {
    const $el = $(el);
    const text = normalizeWhitespace($el.text());
    if (BOILERPLATE_RE.test(text)) { $el.remove(); return; }
    if (!text && $el.find('img, br, hr, table, ul, ol').length === 0) $el.remove();
  });

  // 7. A leading heading duplicating the title is redundant on our page.
  const titleKeyText = normalizeWhitespace(title).toLowerCase();
  const firstHeading = root.find('h2, h3').first();
  if (firstHeading.length && titleKeyText && normalizeWhitespace(firstHeading.text()).toLowerCase() === titleKeyText) {
    firstHeading.remove();
  }

  // 8. Drop figures that no longer contain an image or caption.
  root.find('figure').each((_, el) => {
    const $el = $(el);
    if ($el.find('img').length === 0 && $el.find('figcaption').length === 0) $el.remove();
  });

  return normalizeWhitespace(root.html() || '');
}

export function cleanEditorialText(value) {
  return normalizeWhitespace(
    String(value || '')
      .replace(/\s*(?:<|\[)?\s*(?:…|\.\.\.)\s*(?:>|\])?\s*(?:Continue reading|Read more).*$/i, '')
      .replace(/^The post\b.+\bappeared first on\b.+$/i, ''),
  );
}

/**
 * Re-apply the allowlist to already-translated HTML, keeping only inline tags
 * and safe links. Used after the translator returns HTML fragments.
 */
export function sanitizeTranslatedFragment(html, baseUrl) {
  const $ = cheerio.load(`<div id="frag-root">${html || ''}</div>`);
  const root = $('#frag-root');
  const inlineAllowed = new Set(['a', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'code', 'br', 'span', 'sup', 'sub', 'mark', 'small']);
  root.find('*').each((_, el) => {
    const tag = String(el.tagName || '').toLowerCase();
    if (!inlineAllowed.has(tag)) {
      $(el).replaceWith($(el).contents());
      return;
    }
    const attribs = el.attribs || {};
    const keep = {};
    if (tag === 'a') {
      const href = attribs.href || '';
      if (/^(https?:|mailto:)/i.test(href)) {
        keep.href = href;
        keep.target = '_blank';
        keep.rel = 'noopener noreferrer nofollow';
      }
    }
    el.attribs = keep;
  });
  return (root.html() || '').trim();
}

export async function localizeImages(html, { pageUrl, imageDir, assetBase, maxImages = 10, maxBytes = 6 * 1024 * 1024, log = () => {} }) {
  const $ = cheerio.load(`<div id="img-root">${html || ''}</div>`);
  const root = $('#img-root');
  const imgs = root.find('img').toArray();
  if (imgs.length === 0) return { html: root.html() || '', localImages: 0, totalImages: 0 };

  await fs.mkdir(imageDir, { recursive: true });
  const limit = pLimit(4);
  const cache = new Map();
  let index = 0;
  let localImages = 0;

  const download = async (url, slot) => {
    const result = await fetchText(url, {
      timeout: 18000,
      retries: 0,
      accept: 'image/avif,image/webp,image/apng,image/png,image/jpeg,image/gif,image/*,*/*;q=0.6',
      headers: { Referer: pageUrl || url },
    });
    const mime = (result.contentType || '').split(';')[0].trim().toLowerCase();
    const ext = EXT_BY_MIME[mime];
    if (!ext || result.buffer.length < 400 || result.buffer.length > maxBytes) throw new Error(`unsupported image (${mime || 'unknown'}, ${result.buffer.length}b)`);
    const filename = `img-${String(slot + 1).padStart(2, '0')}.${ext}`;
    await fs.writeFile(path.join(imageDir, filename), result.buffer);
    return `${assetBase.replace(/\/$/, '')}/${filename}`;
  };

  const tasks = imgs.map((el, rawIndex) => {
    if (rawIndex >= maxImages) {
      $(el).remove();
      return Promise.resolve();
    }
    const $el = $(el);
    const url = $el.attr('src');
    if (!url) { $el.remove(); return Promise.resolve(); }
    const slot = index;
    index += 1;
    return limit(async () => {
      try {
        const cached = cache.get(url);
        let local = cached;
        if (!local) {
          local = await download(url, slot);
          cache.set(url, local);
          localImages += 1;
        }
        $el.attr('src', local);
        $el.removeAttr('srcset');
        $el.attr('loading', 'lazy');
        $el.attr('decoding', 'async');
        $el.attr('referrerpolicy', 'no-referrer');
      } catch (error) {
        // Keep the remote image as fallback; the frontend hides broken images.
        log(`    image fallback (${error.message}): ${url.slice(0, 80)}`);
        $el.attr('loading', 'lazy');
        $el.attr('decoding', 'async');
        $el.attr('referrerpolicy', 'no-referrer');
      }
    });
  });
  await Promise.all(tasks);
  root.find('img').each((_, el) => {
    const $el = $(el);
    const src = $el.attr('src') || '';
    if (src && !src.startsWith(assetBase)) {
      // remote fallback kept
    }
  });
  return { html: root.html() || '', localImages, totalImages: root.find('img').length };
}

async function tryReadability(html, url) {
  try {
    return parseReadability(html, url);
  } catch {
    return null;
  }
}

/**
 * Extract and sanitize one article. Prefers a substantial feed body; otherwise
 * downloads the source page and runs Mozilla Readability.
 */
export async function extractArticle(item, source, options = {}) {
  const {
    imageDir, assetBase, maxImages = 10, timeout = 22000, log = () => {}, allowPageFetch = true,
  } = options;
  const baseUrl = item.url;
  const feedPlainText = stripHtml(item.contentHtml || '');
  const feedTextLength = feedPlainText.length;
  const candidates = [];
  let usedFeedContent = false;
  let pageDeclaredWords = 0;

  if (feedTextLength >= 450) {
    const parsed = await tryReadability(`<!doctype html><html><head><meta charset="utf-8"></head><body><article>${item.contentHtml}</article></body></html>`, baseUrl);
    if (parsed && parsed.textLength >= 300) candidates.push({ ...parsed, source: 'feed' });
  }

  // For short/medium feed bodies, fetching the page gives fuller layout. If the
  // feed already contains a long body, skip the extra request entirely — except
  // for mixed free/paid sources, where the page MUST be checked for a lock on
  // every story before we trust the feed preview.
  const mustVerifyPage = Boolean(source.mixedAccess) && allowPageFetch;
  if (allowPageFetch && (feedTextLength < 1800 || mustVerifyPage)) {
    try {
      const page = await fetchText(baseUrl, { timeout, retries: 1 });
      const contentType = page.contentType || '';
      if (!/html|xml/i.test(contentType) || page.buffer.length > 8 * 1024 * 1024) throw new Error(`unexpected content-type ${contentType}`);
      // Mixed free/premium sources: refuse stories the page itself marks as locked.
      const pageWall = detectPageAccessWall(page.text);
      if (pageWall.walled) throw new AccessWallError(pageWall.reason);
      pageDeclaredWords = declaredWordCount(page.text);
      const parsed = await tryReadability(page.text, page.finalUrl || baseUrl);
      if (parsed && parsed.textLength >= 220) candidates.push({ ...parsed, source: 'page' });
    } catch (error) {
      if (error instanceof AccessWallError) throw error;
      if (error && error.name === 'HttpError' && (error.status === 401 || error.status === 402)) {
        throw new AccessWallError(`login/payment required (HTTP ${error.status})`);
      }
      // A mixed source we cannot inspect could be hiding a login wall: only
      // verified free stories are published.
      if (mustVerifyPage) throw new AccessWallError(`could not verify free access (${error.message.slice(0, 80)})`);
      log(`    page fetch failed for ${item.url}: ${error.message}`);
    }
  }

  if (candidates.length === 0) {
    // Last resort: use the feed HTML directly if it is long enough.
    if (feedTextLength >= 900) {
      if (looksLikeFeedTeaser(feedPlainText)) throw new AccessWallError('feed carries a teaser only');
      candidates.push({
        title: item.title,
        byline: item.author || '',
        siteName: source.name,
        excerpt: item.summary || '',
        contentHtml: `<article>${item.contentHtml}</article>`,
        textLength: feedTextLength,
        source: 'feed-direct',
      });
    } else {
      throw new Error('no article body extracted');
    }
  }

  candidates.sort((a, b) => b.textLength - a.textLength);
  const best = candidates[0];
  if (best.source === 'feed-direct') {
    // Unwrap the direct feed wrapper later through sanitizeArticleHtml.
    usedFeedContent = true;
  } else {
    usedFeedContent = best.source === 'feed';
  }

  // Feed-only bodies can still be previews that end in a login/subscribe prompt.
  const bestPlainText = stripHtml(best.contentHtml);
  if (best.source !== 'page') {
    if (looksLikeFeedTeaser(bestPlainText)) throw new AccessWallError('feed carries a teaser only');
    const feedWall = detectTextAccessWall(bestPlainText);
    if (feedWall.walled) throw new AccessWallError(feedWall.reason);
  } else {
    const pageWall = detectTextAccessWall(bestPlainText);
    if (pageWall.walled) throw new AccessWallError(pageWall.reason);
  }
  if (pageDeclaredWords) {
    const actualWords = bestPlainText.split(/\s+/).filter(Boolean).length;
    if (looksLikePreview({ actualWords, declaredWords: pageDeclaredWords, lang: source.lang })) {
      throw new AccessWallError(`preview only (${actualWords}/${pageDeclaredWords} words)`);
    }
  }

  const title = cleanEditorialText(best.title || item.title) || item.title;
  let html = stripTailChrome(sanitizeArticleHtml(best.contentHtml, baseUrl, { title }));
  const textBefore = stripHtml(html).length;
  if (textBefore < 180) throw new Error(`extracted body too short (${textBefore} chars)`);

  let localImages = 0;
  let totalImages = 0;
  if (imageDir && assetBase) {
    const localized = await localizeImages(html, { pageUrl: baseUrl, imageDir, assetBase, maxImages, log });
    html = localized.html;
    localImages = localized.localImages;
    totalImages = localized.totalImages;
  }

  const finalText = stripHtml(html);
  // Drop a leading image-only figure/empty paragraphs etc. handled by CSS.
  const excerptSource = cleanEditorialText(best.excerpt || item.summary || '') || finalText.slice(0, 260);

  return {
    title,
    byline: cleanEditorialText(best.byline || item.author || ''),
    siteName: best.siteName || source.name,
    excerpt: truncateText(excerptSource, 240),
    contentHtml: html,
    textLength: finalText.length,
    wordCount: finalText.split(/\s+/).filter(Boolean).length,
    usedFeedContent,
    localImages,
    totalImages,
    pageUrl: baseUrl,
  };
}
