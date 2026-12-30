/**
 * AI Thời Đại — full-content helpers for the raw archive.
 *
 * Shared by ingest-raw.mjs (raw summary shape), fetch-full.mjs (fetch full
 * source page before translating) and apply-translations.mjs (refuse to
 * promote a raw story whose full content cannot be obtained).
 */
import { stripHtml } from './lib.mjs';
import { extractArticle } from './extract.mjs';
import { SOURCES } from './sources.mjs';

export const FULL_CONTENT_STAGE = 'fetch-full';

/** Compact raw summary stored in manifest.rawArticles / manifest.errorArticles. */
export function rawSummaryFromArticle(article) {
  const src = article.source || {};
  return {
    id: article.id,
    untranslated: true,
    status: 'raw',
    title: article.title,
    dek: article.dek,
    category: article.category,
    source: { id: src.id, name: src.name, region: src.region, lang: src.lang, langName: src.langName },
    originalUrl: article.originalUrl,
    publishedAt: article.publishedAt,
    ingestedAt: article.ingestedAt,
    readingMinutes: article.readingMinutes,
    wordCount: article.wordCount,
    region: article.region || src.region || '',
    lang: article.lang || src.lang || '',
    contentSource: article.contentSource,
    hasBody: article.contentSource === 'feed' || article.contentSource === 'page',
    hasSummary: Boolean(article.summary),
    translation: {
      status: 'pending',
      engine: null,
      sourceLang: article.translation.sourceLang,
      sourceLangName: article.translation.sourceLangName,
    },
  };
}

/** A raw article counts as "full" only after extractArticle succeeded on it. */
export function isFullContent(article) {
  return Boolean(article && article.extraction && article.extraction.fullText === true);
}

export function describeFullError(error) {
  const rawName = String(error && error.name ? error.name : 'Error');
  const message = String(error && error.message ? error.message : error || 'unknown error').trim();
  const code = rawName && rawName !== 'Error' ? rawName : 'FullContentUnavailable';
  return { code, reason: `${code}: ${message}`.slice(0, 300) };
}

/**
 * Fetch the full article body (page via Readability, or a substantial feed
 * body) using the same extractor as pipeline.mjs. Throws on any failure:
 * network error, paywall/login wall, teaser-only feed, body too short, ...
 */
export async function loadFullContent(article, { log = () => {}, timeout = 22000 } = {}) {
  const sourceId = article && article.source && article.source.id;
  const source = SOURCES.find((item) => item.id === sourceId);
  if (!source) throw new Error(`unknown source: ${sourceId || '(missing)'}`);
  if (!article.originalUrl) throw new Error('missing originalUrl');
  const item = {
    url: article.originalUrl,
    title: article.originalTitle || article.title,
    contentHtml: article.bodyHtml || '',
    summary: article.summary || '',
    author: article.author || '',
  };
  const res = await extractArticle(item, source, { allowPageFetch: true, timeout, log });
  if (!res || !res.contentHtml || !stripHtml(res.contentHtml)) {
    throw new Error('extracted body empty');
  }
  return res;
}

/** Return a copy of the raw article JSON enriched with the extracted full body. */
export function applyFullContent(article, res, nowIso) {
  const { fetchError: _dropError, ...clean } = article;
  const bodyText = stripHtml(res.contentHtml || '');
  const sourceLang = article.lang || (article.source && article.source.lang) || '';
  const cjk = ['ja', 'ko', 'zh'].includes(sourceLang);
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(cjk ? bodyText.length / 450 : wordCount / 220));
  const contentSource = res.usedFeedContent ? 'feed' : 'page';
  const totalImages = res.totalImages || ((String(res.contentHtml || '').match(/<img\b/gi) || []).length);
  return {
    ...clean,
    status: 'raw',
    title: article.title || res.title,
    dek: article.dek || (res.excerpt ? String(res.excerpt).slice(0, 230) : article.dek),
    summary: article.summary || res.excerpt || '',
    author: article.author || res.byline || '',
    wordCount,
    sourceWordCount: wordCount,
    readingMinutes,
    bodyHtml: res.contentHtml,
    contentSource,
    extraction: {
      ...(article.extraction || {}),
      source: contentSource === 'page' ? 'page' : 'feed',
      usedFeedContent: Boolean(res.usedFeedContent),
      fullText: true,
      fullTextFetchedAt: nowIso,
      textLength: bodyText.length,
      localImages: 0,
      totalImages,
    },
  };
}

/** Error-list entry stored in manifest.errorArticles. */
export function buildErrorEntry(summaryEntry, info, nowIso, prev = null) {
  const prevErr = prev && prev.error ? prev.error : {};
  return {
    ...summaryEntry,
    status: 'error',
    error: {
      stage: FULL_CONTENT_STAGE,
      code: info.code,
      reason: info.reason,
      attempts: (Number.isFinite(prevErr.attempts) ? prevErr.attempts : 0) + 1,
      firstFailedAt: prevErr.firstFailedAt || nowIso,
      lastAttemptAt: nowIso,
    },
  };
}

/** Recompute derived raw/stats fields from manifest.rawArticles + manifest.errorArticles. */
export function refreshRawDerived(manifest, nowIso) {
  const rawList = Array.isArray(manifest.rawArticles) ? manifest.rawArticles : [];
  const errors = Array.isArray(manifest.errorArticles) ? manifest.errorArticles : [];
  const translated = Array.isArray(manifest.articles) ? manifest.articles : [];
  const sorted = [...rawList].sort((a, b) => (new Date(b.publishedAt) - new Date(a.publishedAt)) || (new Date(b.ingestedAt) - new Date(a.ingestedAt)));
  const countBy = (source) => sorted.filter((a) => a.contentSource === source).length;
  const languages = [...new Set(sorted.map((a) => a.lang).filter(Boolean))].sort();
  const regions = [...new Set(sorted.map((a) => a.region).filter(Boolean))].sort();
  const sourceIds = [...new Set(sorted.map((a) => a.source && a.source.id).filter(Boolean))].sort();
  const prevRaw = manifest.raw || {};
  manifest.raw = {
    ...prevRaw,
    count: sorted.length,
    from: sorted.length ? sorted[sorted.length - 1].publishedAt : null,
    to: sorted.length ? sorted[0].publishedAt : null,
    languages,
    regions,
    sources: sourceIds.length,
    withBody: countBy('feed') + countBy('page'),
    summaryOnly: countBy('summary'),
    noContent: countBy('none'),
    errorCount: errors.length,
  };
  manifest.stats = {
    ...(manifest.stats || {}),
    totalArticles: translated.length,
    rawArticles: sorted.length,
    errorArticles: errors.length,
    totalItems: translated.length + sorted.length,
    totalSources: SOURCES.length,
    activeSources: new Set([...translated, ...sorted].map((a) => a.source && a.source.id).filter(Boolean)).size,
    rawLanguages: languages,
    rawRegions: regions,
  };
  return manifest;
}
