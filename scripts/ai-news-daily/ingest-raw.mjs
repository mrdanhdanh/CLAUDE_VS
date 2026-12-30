#!/usr/bin/env node
/**
 * AI Thời Đại — raw (untranslated) archive backfill.
 *
 *   node scripts/ai-news-daily/ingest-raw.mjs [options]
 *
 * Saves every AI-related feed item from the last N days (default 90) as an
 * ORIGINAL, UNTRANSLATED article:
 *   - no translator is imported or called
 *   - no per-article page fetch, no local images, no SVG illustration
 *   - feed HTML is sanitized (allowlist) and stored verbatim in the source language
 *
 * Output:
 *   www/ai-news-daily/data/articles/<id>.json     (untranslated: true, translation.status: "pending")
 *   www/ai-news-daily/data/manifest.json          (rawArticles[] + raw metadata; translated articles[] untouched)
 *   www/ai-news-daily/data/state.json             (seen[...].status = "raw"; run log; lastScanAt untouched)
 *
 * Re-running is idempotent: anything already in state.seen is skipped, and an
 * identical article id is replaced in place.
 *
 * Options:
 *   --days <n>         rolling window in days (default 90)
 *   --since <iso>      explicit cutoff date/time instead of --days
 *   --max-items <n>    max items read per feed (default 200)
 *   --source <id,id>   restrict to specific source ids
 *   --dry-run          fetch feeds + print counts, write nothing
 *   --verbose          log per-source counts and skipped reasons
 *   --help
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canonicalUrl, escapeHtml, formatDateTimeVi, hashHex, normalizeWhitespace, pLimit, stripHtml, titleKey, truncateText,
} from './lib.mjs';
import { fetchFeed } from './feed.mjs';
import { cleanEditorialText, sanitizeArticleHtml } from './extract.mjs';
import { stripTailChrome } from './access.mjs';
import { LANG_NAMES, SOURCES, categorize, isAIRelated, publicSource } from './sources.mjs';
import { rawSummaryFromArticle } from './full-content.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const SITE_DIR = path.join(ROOT, 'www', 'ai-news-daily');
const DATA_DIR = path.join(SITE_DIR, 'data');
const ARTICLES_DIR = path.join(DATA_DIR, 'articles');
const STATE_PATH = path.join(DATA_DIR, 'state.json');
const MANIFEST_PATH = path.join(DATA_DIR, 'manifest.json');

const RAW_DISCLAIMER = 'Bài gốc chưa dịch — nội dung hiển thị nguyên văn theo ngôn ngữ gốc từ bảng tin RSS của nguồn, không qua dịch máy. Vui lòng đối chiếu bài gốc.';

function parseArgs(argv) {
  const options = {
    days: 90, since: null, maxItems: 200, source: null, dryRun: false, verbose: false, reindex: false, help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const readValue = () => {
      if (arg.includes('=')) return arg.slice(arg.indexOf('=') + 1);
      i += 1;
      return argv[i];
    };
    const key = arg.split('=')[0];
    if (key === '--days') options.days = Math.max(1, parseInt(readValue(), 10) || 90);
    else if (key === '--since') options.since = String(readValue() || '').trim() || null;
    else if (key === '--max-items') options.maxItems = Math.max(1, parseInt(readValue(), 10) || 200);
    else if (key === '--source') options.source = String(readValue() || '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (key === '--dry-run') options.dryRun = true;
    else if (key === '--verbose') options.verbose = true;
    else if (key === '--reindex') options.reindex = true;
    else if (key === '--help' || key === '-h') options.help = true;
    else if (key === '--') break;
  }
  return options;
}

function printHelp() {
  console.log(`AI Thời Đại — raw archive backfill (untranslated)

Usage: node scripts/ai-news-daily/ingest-raw.mjs [options]

  --days <n>        Rolling window in days (default 90)
  --since <iso>     Explicit cutoff ISO date/time (overrides --days)
  --max-items <n>   Max feed items read per source (default 200)
  --source <ids>    Comma separated source ids (default: all ${SOURCES.length})
  --dry-run         Fetch feeds + print counts, write nothing
  --verbose         Verbose logging
  --reindex         No feed scan: rebuild rawArticles/raw metadata from saved raw article JSON files
`);
}

/** Rebuild raw manifest summaries + metadata from the saved article JSON files. */
async function reindexRaw(manifest, state, startedAt, log) {
  const rawById = new Map((manifest.rawArticles || []).map((entry) => [entry.id, entry]));
  const errorIds = new Set((manifest.errorArticles || []).map((entry) => entry.id));
  let files = [];
  try {
    files = (await fs.readdir(ARTICLES_DIR)).filter((name) => name.endsWith('.json'));
  } catch { files = []; }
  let repaired = 0;
  let patched = 0;
  let missing = 0;
  const nextById = new Map();

  for (const [id, entry] of rawById.entries()) {
    const file = path.join(ARTICLES_DIR, `${id}.json`);
    const article = await readJson(file, null);
    if (!article) { missing += 1; continue; }
    if (!article.region || !article.lang || !article.untranslated) {
      article.untranslated = true;
      article.status = article.status || 'raw';
      article.region = article.region || article.source?.region || '';
      article.lang = article.lang || article.source?.lang || '';
      await writeJsonAtomic(file, article);
      patched += 1;
    }
    nextById.set(id, rawSummaryFromArticle(article));
    repaired += 1;
  }
  // Pick up raw article JSON files that exist on disk but are not indexed yet.
  for (const name of files) {
    const id = name.replace(/\.json$/, '');
    if (nextById.has(id) || errorIds.has(id)) continue;
    const article = await readJson(path.join(ARTICLES_DIR, name), null);
    if (!article || article.untranslated !== true) continue;
    if (article.fetchError || article.status === 'error') continue;
    if (!article.region || !article.lang) {
      article.region = article.region || article.source?.region || '';
      article.lang = article.lang || article.source?.lang || '';
      await writeJsonAtomic(path.join(ARTICLES_DIR, name), article);
      patched += 1;
    }
    nextById.set(id, rawSummaryFromArticle(article));
  }

  const rawList = [...nextById.values()].sort((a, b) => (new Date(b.publishedAt) - new Date(a.publishedAt)) || (new Date(b.ingestedAt) - new Date(a.ingestedAt)));
  const translated = manifest.articles || [];
  manifest.rawArticles = rawList;
  const errorCount = Array.isArray(manifest.errorArticles) ? manifest.errorArticles.length : 0;
  manifest.raw = buildRawMeta(rawList, manifest.raw, { windowDays: manifest.raw?.windowDays || 90, cutoff: manifest.raw?.cutoff || null, errorCount });
  manifest.generatedAt = new Date().toISOString();
  manifest.stats = {
    ...(manifest.stats || {}),
    totalArticles: translated.length,
    rawArticles: rawList.length,
    errorArticles: errorCount,
    totalItems: translated.length + rawList.length,
    totalSources: SOURCES.length,
    activeSources: new Set([...translated, ...rawList].map((a) => a.source && a.source.id).filter(Boolean)).size,
    rawLanguages: manifest.raw.languages,
    rawRegions: manifest.raw.regions,
  };
  for (const entry of rawList) {
    const urlKey = canonicalUrl(entry.originalUrl);
    if (!state.seen[urlKey]) {
      state.seen[urlKey] = {
        url: entry.originalUrl, titleKey: titleKey(entry.originalTitle || entry.title),
        sourceId: entry.source?.id, firstSeenAt: entry.ingestedAt, status: 'raw', articleId: entry.id,
        untranslated: true, publishedAt: entry.publishedAt,
      };
    }
  }
  await writeJsonAtomic(MANIFEST_PATH, manifest);
  await writeJsonAtomic(STATE_PATH, state);
  log(`Reindexed raw archive: ${rawList.length} entries (${repaired} from manifest, ${rawList.length - repaired} discovered on disk, ${patched} JSON patched, ${missing} missing) · updated ${formatDateTimeVi(startedAt.toISOString())} VN`);
  log(`  Languages: ${(manifest.raw.languages || []).join(', ')} · regions: ${(manifest.raw.regions || []).join(', ')} · withBody ${manifest.raw.withBody} · summaryOnly ${manifest.raw.summaryOnly} · none ${manifest.raw.noContent}`);
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

const TRANSIENT_FS_CODES = new Set(['EPERM', 'EACCES', 'EBUSY']);

async function writeJsonAtomic(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  const payload = `${JSON.stringify(value, null, 2)}\n`;
  await fs.writeFile(temp, payload, 'utf8');
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      await fs.rename(temp, file);
      return;
    } catch (error) {
      if (!TRANSIENT_FS_CODES.has(error.code)) {
        await fs.rm(temp, { force: true }).catch(() => {});
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 80 * (attempt + 1)));
    }
  }
  console.warn(`  ⚠️  rename locked (${path.basename(file)}) — falling back to in-place write`);
  await fs.writeFile(file, payload, 'utf8');
  await fs.rm(temp, { force: true }).catch(() => {});
}

function buildRawMeta(list, existingMeta, { windowDays, cutoff, daySpan, addedCount, errorCount } = {}) {
  const sorted = [...list].sort((a, b) => (new Date(b.publishedAt) - new Date(a.publishedAt)) || (new Date(b.ingestedAt) - new Date(a.ingestedAt)));
  const oldCutoff = existingMeta && existingMeta.cutoff ? new Date(existingMeta.cutoff).getTime() : NaN;
  const newCutoff = cutoff ? new Date(cutoff).getTime() : NaN;
  const cutoffs = [oldCutoff, newCutoff].filter((n) => !Number.isNaN(n));
  const effectiveWindow = Math.max(existingMeta?.windowDays || 0, windowDays || 0);
  const oldest = sorted.length ? sorted[sorted.length - 1].publishedAt : null;
  const newest = sorted.length ? sorted[0].publishedAt : null;
  const countBy = (source) => sorted.filter((a) => a.contentSource === source).length;
  const prev = existingMeta || {};
  const languages = [...new Set(sorted.map((a) => a.lang).filter(Boolean))].sort();
  const regions = [...new Set(sorted.map((a) => a.region).filter(Boolean))].sort();
  const sourceIds = [...new Set(sorted.map((a) => a.source && a.source.id).filter(Boolean))].sort();
  const count = sorted.length;
  // Translated stories are promoted out of rawArticles (apply-translations.mjs),
  // so the waiting list shrinks while new stories are appended by each get run.
  // Keep the archive totals fixed from the first backfill so tests/UI can show
  // "N/756 translated · M remaining" even after many get+translate cycles.
  const hasOriginalCount = Number.isFinite(prev.originalCount);
  const originalCount = hasOriginalCount
    ? prev.originalCount
    : Math.max(Number.isFinite(prev.count) ? prev.count : 0, count + (Number.isFinite(prev.translatedCount) ? prev.translatedCount : 0), count);
  // addedCount = stories appended after the initial backfill; translatedCount =
  // stories promoted out of the waiting list by apply-translations.mjs.
  // Invariant: count + translatedCount === originalCount + addedCount.
  const resolvedAdded = Number.isFinite(addedCount) ? addedCount : (Number.isFinite(prev.addedCount) ? prev.addedCount : 0);
  const translatedCount = Number.isFinite(prev.translatedCount) ? prev.translatedCount : 0;
  return {
    windowDays: effectiveWindow || (daySpan || 90),
    cutoff: cutoffs.length ? new Date(Math.min(...cutoffs)).toISOString() : null,
    from: oldest,
    to: newest,
    count,
    languages,
    regions,
    sources: sourceIds.length,
    withBody: countBy('feed') + countBy('page'),
    summaryOnly: countBy('summary'),
    noContent: countBy('none'),
    errorCount: Number.isFinite(errorCount) ? errorCount : (Number.isFinite(prev.errorCount) ? prev.errorCount : 0),
    untranslated: true,
    disclaimer: prev.disclaimer || 'Toàn bộ bài trong kho gốc được lưu nguyên văn, chưa qua dịch máy.',
    backfilledAt: new Date().toISOString(),
    originalCount,
    addedCount: resolvedAdded,
    originalSources: Number.isFinite(prev.originalSources) ? prev.originalSources : sourceIds.length,
    originalSourceIds: Array.isArray(prev.originalSourceIds) ? prev.originalSourceIds : sourceIds,
    originalLanguages: Array.isArray(prev.originalLanguages) ? prev.originalLanguages : languages,
    originalRegions: Array.isArray(prev.originalRegions) ? prev.originalRegions : regions,
    translatedCount,
    ...(prev.lastTranslatedAt ? { lastTranslatedAt: prev.lastTranslatedAt } : {}),
  };
}

async function fetchAll(sources, maxItems) {
  const limit = pLimit(7);
  const started = Date.now();
  const results = await Promise.all(sources.map((source) => limit(async () => {
    const t0 = Date.now();
    try {
      const result = await fetchFeed(source, { maxItems });
      return { ...result, status: result.items.length > 0 ? 'ok' : 'empty', durationMs: Date.now() - t0 };
    } catch (error) {
      return {
        sourceId: source.id, items: [], status: 'error', durationMs: Date.now() - t0,
        error: String(error && error.message ? error.message : error).slice(0, 180),
      };
    }
  })));
  return { results, durationMs: Date.now() - started };
}

function selectCandidates({ feedResults, state, now, cutoff, verbose, log }) {
  const seenUrls = new Set(Object.keys(state.seen || {}));
  const seenTitles = new Set(Object.values(state.seen || {}).map((entry) => entry.titleKey).filter(Boolean));
  const stats = { feedItems: 0, old: 0, future: 0, notAI: 0, seen: 0, duplicate: 0, eligible: 0 };
  const candidates = [];
  const byUrl = new Map();
  const byTitle = new Map();
  const cutoffMs = cutoff.getTime();

  for (const result of feedResults) {
    const source = SOURCES.find((item) => item.id === result.sourceId);
    if (!source || result.status !== 'ok') continue;
    let eligibleHere = 0;
    for (const item of result.items) {
      stats.feedItems += 1;
      if (!item.hasPublishedAt) { stats.old += 1; continue; }
      const published = new Date(item.publishedAt).getTime();
      if (Number.isNaN(published) || published < cutoffMs) { stats.old += 1; continue; }
      if (published > now + 36 * 3600 * 1000) { stats.future += 1; continue; }
      const urlKey = canonicalUrl(item.url);
      const tKey = titleKey(item.title);
      if (!/^https?:\/\//i.test(urlKey) || !item.title) { stats.notAI += 1; continue; }
      if (!source.aiOnly && !isAIRelated(`${item.title} ${item.summary} ${stripHtml(item.contentHtml || '').slice(0, 500)}`)) {
        stats.notAI += 1;
        continue;
      }
      if (seenUrls.has(urlKey) || (tKey && seenTitles.has(tKey))) { stats.seen += 1; continue; }
      const existing = byUrl.get(urlKey) || (tKey ? byTitle.get(tKey) : null);
      if (existing) {
        stats.duplicate += 1;
        if (existing.source.tier > source.tier) {
          // Replace a duplicate from a less authoritative source.
          const index = candidates.indexOf(existing);
          if (index >= 0) candidates.splice(index, 1);
          byUrl.delete(existing.urlKey);
          if (existing.titleKey) byTitle.delete(existing.titleKey);
        } else {
          continue;
        }
      }
      const candidate = {
        ...item,
        urlKey,
        titleKey: tKey,
        source,
        sourceId: source.id,
        region: source.region,
        lang: source.lang,
      };
      candidates.push(candidate);
      byUrl.set(urlKey, candidate);
      if (tKey) byTitle.set(tKey, candidate);
      eligibleHere += 1;
      if (verbose) log(`    eligible [${source.id}] ${item.publishedAt.slice(0, 10)} ${item.title.slice(0, 76)}`);
    }
    if (verbose) {
      log(`    ✓ ${result.sourceId.padEnd(15)} ${String(result.items.length).padStart(3)} items → ${String(eligibleHere).padStart(3)} eligible (${result.durationMs}ms)`);
    }
  }
  stats.eligible = candidates.length;
  candidates.sort((a, b) => (new Date(b.publishedAt) - new Date(a.publishedAt)) || a.title.localeCompare(b.title));
  return { candidates, stats };
}

/**
 * Some feeds emit placeholder summaries ("·", "-", "...") that carry no text.
 * Treat those as "no summary" so the story is stored as headline-only ("none")
 * instead of a summary body that fails the raw-archive content contract.
 */
function isMeaningfulSummary(text) {
  const letters = stripHtml(String(text || '')).replace(/[\s\p{P}\p{S}]+/gu, '');
  return letters.length >= 10;
}

/**
 * Turn feed HTML into a sanitized, self-contained body in the source language.
 * Never loses the story: when the feed carries only a headline + summary, the
 * summary itself becomes the body (flagged "summary").
 */
function buildRawBody(item) {
  const raw = String(item.contentHtml || '').trim();
  const candidateSummary = cleanEditorialText(item.summary || '') || normalizeWhitespace(item.summary || '');
  const summary = isMeaningfulSummary(candidateSummary) ? candidateSummary : '';
  if (raw) {
    let sourceHtml = raw;
    if (!/<[a-z][\s\S]*?>/i.test(raw)) {
      sourceHtml = raw.split(/\r?\n+/).map((line) => line.trim()).filter(Boolean)
        .map((line) => `<p>${escapeHtml(line)}</p>`).join('\n');
    }
    try {
      const bodyHtml = stripTailChrome(sanitizeArticleHtml(sourceHtml, item.url, { title: item.title }));
      if (stripHtml(bodyHtml).length >= 60) return { bodyHtml, contentSource: 'feed' };
    } catch {
      // fall through to summary below
    }
  }
  if (summary) return { bodyHtml: `<p>${escapeHtml(summary)}</p>`, contentSource: 'summary' };
  return { bodyHtml: '', contentSource: 'none' };
}

function allocateId(sourceId, urlKey, usedIds) {
  for (const len of [8, 10, 12, 16]) {
    const id = `${sourceId}-${hashHex(urlKey, len)}`;
    if (!usedIds.has(id)) {
      usedIds.add(id);
      return id;
    }
  }
  let n = 2;
  for (;;) {
    const id = `${sourceId}-${hashHex(urlKey, 16)}-${n}`;
    if (!usedIds.has(id)) {
      usedIds.add(id);
      return id;
    }
    n += 1;
  }
}

async function run() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) { printHelp(); return; }
  const log = (...args) => console.log(...args);
  const verboseLog = options.verbose ? log : () => {};
  const startedAt = new Date();
  const now = startedAt.getTime();
  const runId = `raw-${startedAt.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}`;

  const sources = options.source ? SOURCES.filter((source) => options.source.includes(source.id)) : SOURCES;
  if (sources.length === 0) throw new Error(`No sources matched --source ${options.source?.join(',')}`);

  const sinceDate = options.since ? new Date(options.since) : null;
  if (options.since && Number.isNaN(sinceDate.getTime())) throw new Error(`Invalid --since value: ${options.since}`);
  const cutoff = sinceDate || new Date(now - options.days * 24 * 3600 * 1000);

  await fs.mkdir(ARTICLES_DIR, { recursive: true });
  const state = await readJson(STATE_PATH, {
    version: 1, createdAt: startedAt.toISOString(), lastScanAt: null, seen: {}, runs: [],
  });
  state.seen = state.seen || {};
  state.runs = state.runs || [];
  const existingManifest = await readJson(MANIFEST_PATH, null);
  let manifest = existingManifest && Array.isArray(existingManifest.articles)
    ? existingManifest
    : { version: 1, generatedAt: null, articles: [], rawArticles: [], edition: null };
  manifest.articles = Array.isArray(manifest.articles) ? manifest.articles : [];
  manifest.rawArticles = Array.isArray(manifest.rawArticles) ? manifest.rawArticles : [];
  manifest.errorArticles = Array.isArray(manifest.errorArticles) ? manifest.errorArticles : [];

  if (options.reindex) {
    await reindexRaw(manifest, state, startedAt, log);
    return;
  }

  // Heal missing state entries so published + raw articles are never ingested twice.
  for (const article of manifest.articles) {
    const urlKey = canonicalUrl(article.originalUrl);
    if (!state.seen[urlKey]) {
      state.seen[urlKey] = {
        url: article.originalUrl, titleKey: titleKey(article.originalTitle || article.title),
        sourceId: article.source?.id, firstSeenAt: article.ingestedAt, status: 'published', articleId: article.id,
      };
    }
  }
  for (const article of manifest.rawArticles) {
    const urlKey = canonicalUrl(article.originalUrl);
    if (!state.seen[urlKey]) {
      state.seen[urlKey] = {
        url: article.originalUrl, titleKey: titleKey(article.originalTitle || article.title),
        sourceId: article.source?.id, firstSeenAt: article.ingestedAt, status: 'raw', articleId: article.id,
        untranslated: true, publishedAt: article.publishedAt,
      };
    }
  }
  // Error-list stories (full content unavailable) are never re-ingested either.
  for (const article of manifest.errorArticles) {
    const urlKey = canonicalUrl(article.originalUrl);
    if (!state.seen[urlKey]) {
      state.seen[urlKey] = {
        url: article.originalUrl, titleKey: titleKey(article.originalTitle || article.title),
        sourceId: article.source?.id, firstSeenAt: article.ingestedAt, status: 'error', articleId: article.id,
        untranslated: true, publishedAt: article.publishedAt, error: article.error,
      };
    }
  }

  const usedIds = new Set([
    ...manifest.articles.map((a) => a.id),
    ...manifest.rawArticles.map((a) => a.id),
    ...manifest.errorArticles.map((a) => a.id),
  ]);

  log('╔══════════════════════════════════════════════════════════════╗');
  log('║  AI THỜI ĐẠI — raw archive backfill (UNTRANSLATED)           ║');
  log('╚══════════════════════════════════════════════════════════════╝');
  log(`Run: ${runId}`);
  log(`Sources: ${sources.length}/${SOURCES.length} · max items/feed: ${options.maxItems}`);
  log(`Window: ${cutoff.toISOString()} → now · ${options.since ? 'explicit --since' : `${options.days} days`}`);
  log(`Translator: NONE (feed text stored verbatim) · Mode: ${options.dryRun ? 'DRY RUN (no writes)' : 'SAVE RAW'}`);

  log('\n▸ 1/3 Scanning feeds...');
  const { results: feedResults, durationMs: feedDuration } = await fetchAll(sources, options.maxItems);
  const okSources = feedResults.filter((result) => result.status === 'ok');
  const failedSources = feedResults.filter((result) => result.status !== 'ok');
  log(`  Feeds: ${okSources.length}/${sources.length} OK (${(feedDuration / 1000).toFixed(1)}s), ${feedResults.reduce((n, r) => n + r.items.length, 0)} items fetched`);
  for (const failed of failedSources) log(`  ⚠️  ${failed.sourceId}: ${failed.error || failed.status}`);

  log('\n▸ 2/3 Selecting eligible untranslated items...');
  const { candidates, stats } = selectCandidates({ feedResults, state, now, cutoff, verbose: options.verbose, log });
  log(`  Items: ${stats.feedItems} → ${stats.old} older than window, ${stats.future} future, ${stats.notAI} off-topic, ${stats.seen} already seen, ${stats.duplicate} duplicate`);
  log(`  Eligible: ${stats.eligible} across ${new Set(candidates.map((c) => c.sourceId)).size} sources`);

  if (options.dryRun) {
    const bySource = {};
    for (const c of candidates) bySource[c.sourceId] = (bySource[c.sourceId] || 0) + 1;
    log(`  By source: ${Object.entries(bySource).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}=${v}`).join(', ')}`);
    log('\nDRY RUN complete — nothing written.');
    return;
  }

  log('\n▸ 3/3 Saving raw articles (no translation, no illustration)...');
  const rawById = new Map(manifest.rawArticles.map((entry) => [entry.id, entry]));
  const existingSaved = rawById.size;
  const initialAddedCount = Number.isFinite(manifest.raw?.addedCount) ? manifest.raw.addedCount : 0;
  let addedThisRun = 0;
  const savedNow = [];
  const savedAtDefault = new Date().toISOString();
  const saveErrors = [];

  const computeStats = (rawList) => {
    const translated = manifest.articles || [];
    const all = [...translated, ...rawList];
    const languageSet = new Set((translated).map((a) => a.lang));
    const regionSet = new Set((translated).map((a) => a.region));
    return {
      ...(manifest.stats || {}),
      totalArticles: translated.length,
      rawArticles: rawList.length,
      errorArticles: (manifest.errorArticles || []).length,
      totalItems: translated.length + rawList.length,
      totalSources: SOURCES.length,
      activeSources: new Set(all.map((a) => a.source && a.source.id).filter(Boolean)).size,
      languages: [...languageSet].sort(),
      regionsCovered: [...regionSet].sort(),
      rawLanguages: [...new Set(rawList.map((a) => a.lang))].sort(),
      rawRegions: [...new Set(rawList.map((a) => a.region))].sort(),
    };
  };

  let manifestDirty = false;
  const flush = async () => {
    const rawList = [...rawById.values()].sort((a, b) => (new Date(b.publishedAt) - new Date(a.publishedAt)) || (new Date(b.ingestedAt) - new Date(a.ingestedAt)));
    manifest = {
      ...manifest,
      version: 1,
      generatedAt: new Date().toISOString(),
      rawArticles: rawList,
      raw: buildRawMeta(rawList, manifest.raw, { windowDays: options.days, cutoff, addedCount: initialAddedCount + addedThisRun, errorCount: (manifest.errorArticles || []).length }),
      stats: computeStats(rawList),
    };
    await writeJsonAtomic(MANIFEST_PATH, manifest);
    await writeJsonAtomic(STATE_PATH, state);
    manifestDirty = false;
  };

  let processed = 0;
  for (const candidate of candidates) {
    processed += 1;
    const source = candidate.source;
    const langName = LANG_NAMES[source.lang] || source.lang;
    const id = allocateId(source.id, candidate.urlKey, usedIds);
    const articlePath = path.join(ARTICLES_DIR, `${id}.json`);
    try {
      const title = normalizeWhitespace(candidate.title);
      const { bodyHtml, contentSource } = buildRawBody(candidate);
      const bodyText = stripHtml(bodyHtml);
      const rawSummaryText = cleanEditorialText(candidate.summary || '') || normalizeWhitespace(candidate.summary || '');
      const summaryText = isMeaningfulSummary(rawSummaryText) ? rawSummaryText : '';
      const dek = truncateText(summaryText || bodyText || title, 230);
      const category = categorize(title, `${summaryText} ${bodyText.slice(0, 700)}`);
      const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
      const cjk = ['ja', 'ko', 'zh'].includes(source.lang);
      const readingMinutes = Math.max(1, Math.ceil(cjk ? bodyText.length / 450 : wordCount / 220));
      const savedAt = new Date().toISOString();
      const imageCount = (bodyHtml.match(/<img\b/gi) || []).length;
      const article = {
        id,
        untranslated: true,
        status: 'raw',
        title,
        dek,
        category,
        source: { ...publicSource(source), feed: source.feed },
        originalTitle: candidate.title,
        originalUrl: candidate.url,
        author: cleanEditorialText(candidate.author || ''),
        region: source.region,
        lang: source.lang,
        publishedAt: candidate.publishedAt,
        ingestedAt: savedAt,
        readingMinutes,
        wordCount,
        sourceWordCount: wordCount,
        bodyHtml,
        summary: summaryText,
        contentSource,
        tags: [category, source.region, source.lang, 'raw'],
        translation: {
          status: 'pending',
          engine: null,
          mode: 'none',
          sourceLang: source.lang,
          sourceLangName: langName,
          disclaimer: RAW_DISCLAIMER,
        },
        extraction: {
          source: 'feed',
          usedFeedContent: true,
          localImages: 0,
          totalImages: imageCount,
        },
      };

      await writeJsonAtomic(articlePath, article);
      rawById.set(id, rawSummaryFromArticle(article));
      savedNow.push({ id, sourceId: source.id, category, contentSource, lang: source.lang });
      addedThisRun += 1;
      state.seen[candidate.urlKey] = {
        url: candidate.url,
        titleKey: candidate.titleKey,
        sourceId: source.id,
        firstSeenAt: savedAt,
        status: 'raw',
        articleId: id,
        publishedAt: candidate.publishedAt,
        untranslated: true,
      };
      manifestDirty = true;
      if (savedNow.length % 100 === 0) {
        await flush();
        log(`    … saved ${savedNow.length}/${candidates.length} (${state.seen ? Object.keys(state.seen).length : 0} seen)`);
      }
      if (processed % 75 === 0 || processed === candidates.length) {
        log(`    [${processed}/${candidates.length}] ${source.id} · ${title.slice(0, 62)} (${contentSource})`);
      }
    } catch (error) {
      const reason = String(error && error.message ? error.message : error).slice(0, 180);
      saveErrors.push({ sourceId: source.id, title: String(candidate.title || '').slice(0, 80), reason });
      state.seen[candidate.urlKey] = {
        url: candidate.url,
        titleKey: candidate.titleKey,
        sourceId: source.id,
        firstSeenAt: new Date().toISOString(),
        status: 'skipped',
        reason: `raw save failed: ${reason}`,
      };
      await fs.rm(articlePath, { force: true }).catch(() => {});
      manifestDirty = true;
      log(`    ⏭️  failed [${source.id}] ${reason}`);
    }
  }

  const finishedAt = new Date();
  state.rawBackfillAt = finishedAt.toISOString();
  const rawList = [...rawById.values()];
  const runSummary = {
    id: runId,
    mode: 'raw-backfill',
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    durationMs: finishedAt.getTime() - startedAt.getTime(),
    translator: null,
    windowDays: options.days,
    cutoff: cutoff.toISOString(),
    maxItemsPerFeed: options.maxItems,
    sourcesTotal: sources.length,
    sourcesOk: okSources.length,
    sourceErrors: failedSources.map((result) => ({ sourceId: result.sourceId, error: result.error || result.status })),
    feedDurationMs: feedDuration,
    feedItems: stats.feedItems,
    oldSkipped: stats.old,
    notAI: stats.notAI,
    seenSkipped: stats.seen,
    duplicate: stats.duplicate,
    eligible: stats.eligible,
    saved: savedNow.length,
    savedIds: savedNow.map((item) => item.id),
    failed: saveErrors,
    rawTotal: rawList.length,
    byContentSource: {
      feed: rawList.filter((a) => a.contentSource === 'feed').length,
      summary: rawList.filter((a) => a.contentSource === 'summary').length,
      none: rawList.filter((a) => a.contentSource === 'none').length,
    },
  };
  state.runs.push(runSummary);
  state.runs = state.runs.slice(-30);
  await flush();

  const meta = manifest.raw || {};
  log('\n▸ Done');
  log(`  Saved this run: ${savedNow.length}${saveErrors.length ? ` · failed: ${saveErrors.length}` : ''} (existing raw: ${existingSaved})`);
  log(`  Raw archive total: ${meta.count || rawList.length} · sources: ${meta.sources || 0} · languages: ${(meta.languages || []).join(', ')}`);
  log(`  Content: feed body ${meta.withBody || 0} · summary only ${meta.summaryOnly || 0} · none ${meta.noContent || 0}`);
  log(`  Window: ${meta.cutoff} → ${meta.to || '—'} · ${meta.windowDays || options.days} days`);
  log(`  State: ${path.relative(ROOT, STATE_PATH)} · manifest: ${path.relative(ROOT, MANIFEST_PATH)}`);
  log(`  Duration: ${((finishedAt.getTime() - startedAt.getTime()) / 1000).toFixed(1)}s · ${formatDateTimeVi(finishedAt.toISOString())} VN`);
  if (!manifestDirty && savedNow.length === 0) log('  Nothing new to save.');
}

run().catch((error) => {
  console.error('\n❌ Raw backfill failed:', error.stack || error.message);
  process.exit(1);
});
