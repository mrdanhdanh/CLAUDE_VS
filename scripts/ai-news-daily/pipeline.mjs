#!/usr/bin/env node
/**
 * AI Thời Đại — manual newsroom pipeline.
 *
 *   node scripts/ai-news-daily/pipeline.mjs [options]
 *
 * Options:
 *   --max <n>             number of new articles to publish (default 8)
 *   --max-age-days <n>    ignore older feed items on the first scan (default 21)
 *   --max-chars <n>       skip articles longer than n characters (default 12000)
 *   --source <id,id>      restrict this run to specific source ids
 *   --dry-run             fetch feeds + print the selection plan, write nothing
 *   --verbose             log every skipped feed item / image fallback
 *   --refresh-illustrations  rebuild every published article's SVG from its
 *                         own title/dek/body (no feed scan, no new articles)
 *
 * State (data/state.json) keeps lastScanAt + seen URLs/titles so subsequent
 * scans never publish the same story twice. Translation uses an LLM when
 * AI_NEWS_LLM_API_KEY / OPENAI_API_KEY is present, otherwise the free Google
 * Translate endpoint. Illustrations are generated locally as SVG.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canonicalUrl, fetchText, formatDateTimeVi, hashHex, normalizeWhitespace, pLimit, stripHtml, titleKey, toIsoDate, truncateText,
} from './lib.mjs';
import { fetchFeed } from './feed.mjs';
import { extractArticle, sanitizeTranslatedFragment } from './extract.mjs';
import { stripTailChrome } from './access.mjs';
import { createTranslator, translateArticleHtml } from './translate.mjs';
import { analyzeSubject, buildIllustration } from './illustrate.mjs';
import {
  CATEGORIES, LANG_NAMES, REGIONS, SOURCES, categorize, isAIRelated, publicCategories, publicSource,
} from './sources.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const SITE_DIR = path.join(ROOT, 'www', 'ai-news-daily');
const DATA_DIR = path.join(SITE_DIR, 'data');
const ARTICLES_DIR = path.join(DATA_DIR, 'articles');
const STATE_PATH = path.join(DATA_DIR, 'state.json');
const MANIFEST_PATH = path.join(DATA_DIR, 'manifest.json');
const ILLUS_DIR = path.join(SITE_DIR, 'assets', 'illustrations');
const ORIGINALS_DIR = path.join(SITE_DIR, 'assets', 'originals');
const TRANSLATION_DISCLAIMER = 'Bản dịch tự động từ nguồn gốc. Nội dung có thể có sai lệch nhỏ; vui lòng đối chiếu bài gốc.';

function parseArgs(argv) {
  const options = {
    max: 8, maxAgeDays: 21, maxChars: 12000, source: null, dryRun: false, verbose: false, refreshIllustrations: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const readValue = () => {
      if (arg.includes('=')) return arg.slice(arg.indexOf('=') + 1);
      i += 1;
      return argv[i];
    };
    const key = arg.split('=')[0];
    if (key === '--max') options.max = Math.max(0, parseInt(readValue(), 10) || 0);
    else if (key === '--max-age-days') options.maxAgeDays = Math.max(1, parseInt(readValue(), 10) || 21);
    else if (key === '--max-chars') options.maxChars = Math.max(1000, parseInt(readValue(), 10) || 12000);
    else if (key === '--source') options.source = String(readValue() || '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (key === '--dry-run') options.dryRun = true;
    else if (key === '--verbose') options.verbose = true;
    else if (key === '--refresh-illustrations') options.refreshIllustrations = true;
    else if (key === '--help' || key === '-h') options.help = true;
    else if (key === '--') break;
  }
  return options;
}

function printHelp() {
  console.log(`AI Thời Đại pipeline

Usage: node scripts/ai-news-daily/pipeline.mjs [options]

  --max <n>            Publish at most n new articles this run (default 8)
  --max-age-days <n>   Oldest allowed story on the first scan (default 21)
  --max-chars <n>      Skip stories longer than n chars (default 12000)
  --source <ids>       Comma separated source ids (default: all ${SOURCES.length})
  --dry-run            Fetch feeds + show selection plan, no writes
  --verbose            Verbose logging
  --refresh-illustrations  Rebuild existing illustrations from article content
`);
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

const TRANSIENT_FS_CODES = new Set(['EPERM', 'EACCES', 'EBUSY']);

/**
 * Atomic JSON write. On Windows a preview server (serve www) or antivirus can
 * briefly hold the target open, making rename() fail with EPERM/EBUSY — retry a
 * few times, then fall back to an in-place write so a finished run never loses
 * its manifest/state.
 */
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

/** Normalise quote marks Google Translate emits (``text'' → “text”, "" → ") and spacing. */
function tidyTranslatedText(text) {
  return normalizeWhitespace(String(text || ''))
    .replace(/``\s*/g, '“')
    .replace(/\s*''/g, '”')
    .replace(/(^|[\s(])"{1,2}([^"]+?)"{1,2}(?=[\s).,;:!?]|$)/g, '$1“$2”');
}

function vnDateString(date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

function summaryFromArticle(article) {
  return {
    id: article.id,
    title: article.title,
    dek: article.dek,
    category: article.category,
    source: article.source,
    originalTitle: article.originalTitle,
    originalUrl: article.originalUrl,
    author: article.author,
    publishedAt: article.publishedAt,
    ingestedAt: article.ingestedAt,
    readingMinutes: article.readingMinutes,
    wordCount: article.wordCount,
    image: article.image,
    illustration: article.illustration || null,
    region: article.source.region,
    lang: article.source.lang,
    translation: {
      engine: article.translation.engine,
      mode: article.translation.mode,
      sourceLang: article.translation.sourceLang,
      sourceLangName: article.translation.sourceLangName,
    },
  };
}

function scoreCandidate(item, source, now, cutoffMs) {
  const published = new Date(item.publishedAt).getTime();
  if (!item.hasPublishedAt || Number.isNaN(published)) return null;
  // Allow small clock/timezone skew into the future, reject stale items.
  if (published < cutoffMs || published > now + 36 * 3600 * 1000) return null;
  const haystack = `${item.title} ${item.summary} ${stripHtml(item.contentHtml || '').slice(0, 500)}`;
  const aiMatch = isAIRelated(haystack);
  if (!source.aiOnly && !aiMatch) return null;
  const ageHours = Math.max(0, (now - published) / 3600000);
  const freshness = Math.max(0, 96 - ageHours) / 24; // 0..4
  const tierBonus = source.tier === 1 ? 3 : 1.2;
  const titleAI = isAIRelated(item.title) ? 1.5 : 0;
  const bodyAI = aiMatch && !source.aiOnly ? 0.6 : 0;
  return Number((freshness + tierBonus + titleAI + bodyAI).toFixed(3));
}

/**
 * Pick candidates with regional + source diversity:
 *  - round-robin across regions (strongest region first), so every region with
 *    eligible stories is represented evenly instead of one region dominating
 *  - inside a region, sources used least in this run win first (score breaks ties)
 *  - at most 2 stories per source per run
 */
function selectDiverse(candidates, max, perSourceCap = 2) {
  if (max <= 0) return [];
  const pools = new Map();
  for (const candidate of [...candidates].sort((a, b) => b.score - a.score)) {
    if (!pools.has(candidate.region)) pools.set(candidate.region, []);
    pools.get(candidate.region).push(candidate);
  }
  const groups = [...pools.entries()]
    .map(([region, list]) => ({ region, list }))
    .filter((group) => group.list.length > 0)
    .sort((a, b) => b.list[0].score - a.list[0].score);
  if (groups.length === 0) return [];

  const sourceUse = new Map();
  const picked = [];
  const pickedKeys = new Set();
  while (picked.length < max) {
    let progressed = false;
    for (const group of groups) {
      if (picked.length >= max) break;
      let best = null;
      let bestUse = Infinity;
      for (const candidate of group.list) {
        if (pickedKeys.has(candidate.urlKey)) continue;
        const used = sourceUse.get(candidate.sourceId) || 0;
        if (used >= perSourceCap) continue;
        if (used < bestUse || (used === bestUse && (!best || candidate.score > best.score))) {
          best = candidate;
          bestUse = used;
        }
      }
      if (!best) continue;
      picked.push(best);
      pickedKeys.add(best.urlKey);
      sourceUse.set(best.sourceId, bestUse + 1);
      progressed = true;
    }
    if (!progressed) break;
  }
  return picked;
}

function illustrationMeta(article, subject) {
  return {
    src: `assets/illustrations/${article.id}.svg`,
    alt: `Minh họa cho bài: ${article.title}`,
    caption: `Hình minh họa tự tạo bởi AI Thời Đại — chủ đề ${subject.label.toLowerCase()}.`,
  };
}

/** Rebuild every published article's SVG + manifest summary from its own text. */
async function refreshIllustrations(manifest, log) {
  const refreshed = [];
  for (const summary of manifest.articles || []) {
    const file = path.join(ARTICLES_DIR, `${summary.id}.json`);
    const article = await readJson(file, null);
    if (!article) {
      log(`  ⚠️  missing article data for ${summary.id}`);
      continue;
    }
    const bodyText = stripHtml(article.bodyHtml || '');
    const category = article.category || summary.category;
    const lang = article.source?.lang || summary.lang || 'en';
    const subject = analyzeSubject({ title: article.title, dek: article.dek, text: bodyText, category });
    const svg = buildIllustration({
      id: article.id, title: article.title, dek: article.dek, category, lang, text: bodyText, subject,
    });
    await fs.writeFile(path.join(ILLUS_DIR, `${article.id}.svg`), svg, 'utf8');
    article.illustration = subject;
    article.image = illustrationMeta(article, subject);
    await writeJsonAtomic(file, article);
    Object.assign(summary, summaryFromArticle(article));
    refreshed.push({ id: article.id, scene: subject.scene, label: subject.label });
  }
  manifest.generatedAt = new Date().toISOString();
  await writeJsonAtomic(MANIFEST_PATH, manifest);
  log(`  Refreshed ${refreshed.length} illustration(s) from article subjects:`);
  for (const item of refreshed) log(`  • ${item.id} → ${item.scene} (${item.label})`);
}

function regionCounts(list = SOURCES) {
  return REGIONS.map((region) => ({
    id: region.id,
    name: region.name,
    short: region.short,
    flag: region.flag,
    sourceCount: list.filter((source) => source.region === region.id).length,
  }));
}

async function fetchAllFeeds(sources, options) {
  const limit = pLimit(7);
  const started = Date.now();
  const results = await Promise.all(sources.map((source) => limit(async () => {
    try {
      const result = await fetchFeed(source, { maxItems: 70 });
      return { ...result, status: 'ok' };
    } catch (error) {
      return {
        sourceId: source.id, items: [], status: 'error', durationMs: 0,
        fetchedAt: new Date().toISOString(), error: error.message.slice(0, 180),
      };
    }
  })));
  return { results, durationMs: Date.now() - started };
}

function planSelection({ feedResults, state, now, cutoff, max, maxAgeDays, verbose, log }) {
  const selectedSourceIds = new Set(feedResults.map((result) => result.sourceId));
  const seenUrls = new Set(Object.keys(state.seen || {}));
  const seenTitles = new Set(Object.values(state.seen || {}).map((entry) => entry.titleKey).filter(Boolean));
  const runUrls = new Map();
  const runTitles = new Map();
  const stats = { feedItems: 0, old: 0, notAI: 0, seen: 0, duplicate: 0, future: 0, eligible: 0 };
  const candidates = [];
  const cutoffMs = cutoff.getTime();

  for (const result of feedResults) {
    if (result.status !== 'ok') continue;
    const source = SOURCES.find((item) => item.id === result.sourceId);
    if (!source) continue;
    for (const item of result.items) {
      stats.feedItems += 1;
      if (!item.hasPublishedAt) { stats.old += 1; continue; }
      const published = new Date(item.publishedAt).getTime();
      if (Number.isNaN(published) || published < cutoffMs) { stats.old += 1; continue; }
      if (published > now + 36 * 3600 * 1000) { stats.future += 1; continue; }
      const urlKey = canonicalUrl(item.url);
      const tKey = titleKey(item.title);
      if (!source.aiOnly && !isAIRelated(`${item.title} ${item.summary} ${stripHtml(item.contentHtml || '').slice(0, 500)}`)) {
        stats.notAI += 1;
        continue;
      }
      if (seenUrls.has(urlKey) || (tKey && seenTitles.has(tKey))) { stats.seen += 1; continue; }
      if (runUrls.has(urlKey) || (tKey && runTitles.has(tKey))) {
        stats.duplicate += 1;
        const existing = runUrls.get(urlKey) || runTitles.get(tKey);
        if (existing && existing.source.tier > source.tier) {
          // replace duplicate with the more authoritative source
          const index = candidates.indexOf(existing);
          if (index >= 0) candidates.splice(index, 1);
        } else {
          continue;
        }
      }
      const score = scoreCandidate(item, source, now, cutoffMs);
      if (score === null) continue;
      const candidate = {
        ...item, urlKey, titleKey: tKey, score, source, sourceId: source.id, region: source.region, lang: source.lang,
        urlKeySeen: urlKey,
      };
      candidates.push(candidate);
      runUrls.set(urlKey, candidate);
      if (tKey) runTitles.set(tKey, candidate);
      if (verbose) log(`    eligible [${source.id}] ${score.toFixed(1)} ${item.title.slice(0, 70)}`);
    }
  }
  stats.eligible = candidates.length;
  const selected = selectDiverse(candidates, max);
  return {
    selected,
    stats,
    sourcesWithEligible: new Set(selected.map((candidate) => candidate.sourceId)).size,
    selectedSourceIds,
  };
}

async function run() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) { printHelp(); return; }
  const log = (...args) => console.log(...args);
  const verboseLog = options.verbose ? log : () => {};
  const startedAt = new Date();
  const now = startedAt.getTime();
  const runId = `run-${startedAt.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}`;

  const sources = options.source
    ? SOURCES.filter((source) => options.source.includes(source.id))
    : SOURCES;
  if (sources.length === 0) throw new Error(`No sources matched --source ${options.source?.join(',')}`);
  if (options.source && options.source.length !== sources.length) {
    const unknown = options.source.filter((id) => !SOURCES.some((source) => source.id === id));
    if (unknown.length) log(`⚠️  Unknown source ids ignored: ${unknown.join(', ')}`);
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(ARTICLES_DIR, { recursive: true });
  await fs.mkdir(ILLUS_DIR, { recursive: true });
  await fs.mkdir(ORIGINALS_DIR, { recursive: true });

  const state = await readJson(STATE_PATH, { version: 1, createdAt: startedAt.toISOString(), lastScanAt: null, seen: {}, runs: [] });
  state.seen = state.seen || {};
  state.runs = state.runs || [];
  const existingManifest = await readJson(MANIFEST_PATH, null);
  let manifest = existingManifest && Array.isArray(existingManifest.articles)
    ? existingManifest
    : { version: 1, generatedAt: null, articles: [], edition: null };

  // Heal a missing state from the published manifest (never re-publish old stories).
  for (const article of manifest.articles) {
    const urlKey = canonicalUrl(article.originalUrl);
    if (!state.seen[urlKey]) {
      state.seen[urlKey] = {
        url: article.originalUrl, titleKey: titleKey(article.originalTitle || article.title),
        sourceId: article.source?.id, firstSeenAt: article.ingestedAt, status: 'published', articleId: article.id,
      };
    }
  }
  // Raw archive entries (untranslated) are also "seen": the daily pipeline must
  // never pick them up for machine translation or publish them twice.
  for (const article of Array.isArray(manifest.rawArticles) ? manifest.rawArticles : []) {
    const urlKey = canonicalUrl(article.originalUrl);
    if (!state.seen[urlKey]) {
      state.seen[urlKey] = {
        url: article.originalUrl, titleKey: titleKey(article.originalTitle || article.title),
        sourceId: article.source?.id, firstSeenAt: article.ingestedAt, status: 'raw', articleId: article.id,
        untranslated: true, publishedAt: article.publishedAt,
      };
    }
  }
  // Error-list stories (full content unavailable, never translated) stay seen too.
  for (const article of Array.isArray(manifest.errorArticles) ? manifest.errorArticles : []) {
    const urlKey = canonicalUrl(article.originalUrl);
    if (!state.seen[urlKey]) {
      state.seen[urlKey] = {
        url: article.originalUrl, titleKey: titleKey(article.originalTitle || article.title),
        sourceId: article.source?.id, firstSeenAt: article.ingestedAt, status: 'error', articleId: article.id,
        untranslated: true, publishedAt: article.publishedAt, error: article.error,
      };
    }
  }

  if (options.refreshIllustrations) {
    log('▸ Refreshing illustrations from each article’s own subject…');
    await refreshIllustrations(manifest, log);
    return;
  }

  const lastScanAt = state.lastScanAt ? new Date(state.lastScanAt) : null;
  const lookbackMs = 24 * 3600 * 1000;
  const ageCutoff = new Date(now - options.maxAgeDays * 24 * 3600 * 1000);
  const cutoff = lastScanAt && !Number.isNaN(lastScanAt.getTime())
    ? new Date(Math.max(ageCutoff.getTime(), lastScanAt.getTime() - lookbackMs))
    : ageCutoff;

  const translator = createTranslator(process.env, log);
  log('╔══════════════════════════════════════════════════════════════╗');
  log('║  AI THỜI ĐẠI — newsroom pipeline                             ║');
  log('╚══════════════════════════════════════════════════════════════╝');
  log(`Run: ${runId}`);
  log(`Sources: ${sources.length}/${SOURCES.length} · regions: ${[...new Set(sources.map((s) => s.region))].join(', ')}`);
  log(`Last scan: ${lastScanAt ? `${lastScanAt.toISOString()} (${formatDateTimeVi(lastScanAt)})` : 'never'}`);
  log(`Lookback cutoff: ${cutoff.toISOString()} · max age: ${options.maxAgeDays}d · lookback overlap: 24h`);
  log(`Translator: ${translator.name}`);
  log(`Mode: ${options.dryRun ? 'DRY RUN (no writes)' : 'PUBLISH'} · max new articles: ${options.max}`);

  log('\n▸ 1/4 Scanning feeds...');
  const feedStarted = now;
  const { results: feedResults, durationMs: feedDuration } = await fetchAllFeeds(sources, options);
  const okSources = feedResults.filter((result) => result.status === 'ok');
  const failedSources = feedResults.filter((result) => result.status !== 'ok');
  log(`  Feeds: ${okSources.length}/${sources.length} OK in ${(feedDuration / 1000).toFixed(1)}s`);
  for (const failed of failedSources) log(`  ⚠️  ${failed.sourceId}: ${failed.error}`);
  if (options.verbose) {
    for (const result of okSources) {
      const region = SOURCES.find((s) => s.id === result.sourceId)?.region || '?';
      log(`    ✓ ${result.sourceId.padEnd(15)} [${region}] ${String(result.items.length).padStart(2)} items (${result.durationMs}ms)`);
    }
  }

  log('\n▸ 2/4 Selecting stories (dedupe + diversity)...');
  // Keep a few extra candidates as reserve so failed extractions/translations
  // can be replaced without leaving the edition short.
  const reserve = options.dryRun ? 0 : 8;
  const plan = planSelection({
    feedResults, state, now, cutoff, max: options.max + reserve, maxAgeDays: options.maxAgeDays, verbose: options.verbose, log,
  });
  log(`  Items: ${plan.stats.feedItems} fetched → ${plan.stats.old} old, ${plan.stats.notAI} off-topic, ${plan.stats.seen} already seen, ${plan.stats.duplicate} duplicates`);
  log(`  Eligible: ${plan.stats.eligible} · shortlisted: ${plan.selected.length} (target ${options.max}) across ${new Set(plan.selected.map((c) => c.region)).size} regions`);
  for (const candidate of plan.selected) {
    const age = ((now - new Date(candidate.publishedAt)) / 3600000).toFixed(1);
    log(`  • [${candidate.region}/${candidate.sourceId}] ${age}h · ${candidate.title.slice(0, 82)}`);
  }

  if (options.dryRun) {
    log('\nDRY RUN complete — nothing written, lastScanAt unchanged.');
    return;
  }

  log('\n▸ 3/4 Translating, illustrating and publishing...');
  const publishedArticles = [];
  const skippedNow = [];
  const errors = [];
  const maxAttempts = Math.min(Math.max(options.max * 2, options.max + 4), 40, plan.selected.length);
  let attempts = 0;
  const latestManifestArticles = [...manifest.articles];

  const persistState = async () => {
    await writeJsonAtomic(STATE_PATH, state);
  };

  const updateManifest = async (finishedAt) => {
    latestManifestArticles.sort((a, b) => (new Date(b.publishedAt) - new Date(a.publishedAt)) || (new Date(b.ingestedAt) - new Date(a.ingestedAt)));
    // Keep the raw untranslated archive intact across daily runs.
    const rawArticles = Array.isArray(manifest.rawArticles) ? manifest.rawArticles : [];
    const errorArticles = Array.isArray(manifest.errorArticles) ? manifest.errorArticles : [];
    const rawMeta = manifest.raw || null;
    const previousEdition = manifest.edition || null;
    const previousNumber = previousEdition?.number || 0;
    let edition;
    if (publishedArticles.length > 0 || !previousEdition) {
      edition = {
        number: previousNumber + (publishedArticles.length > 0 ? 1 : 0) || 1,
        date: vnDateString(finishedAt),
        previousNumber: previousEdition ? previousNumber || null : null,
      };
    } else {
      // A run that adds nothing keeps the current edition untouched.
      edition = previousEdition;
    }
    const languageSet = new Set(latestManifestArticles.map((article) => article.lang));
    const regionSet = new Set(latestManifestArticles.map((article) => article.region));
    const allArticles = [...latestManifestArticles, ...rawArticles];
    manifest = {
      version: 1,
      site: { name: 'AI Thời Đại', tagline: 'Nhật báo trí tuệ nhân tạo · Đọc AI bằng tiếng Việt' },
      generatedAt: finishedAt.toISOString(),
      lastScanAt: finishedAt.toISOString(),
      edition,
      translation: { engine: translator.name },
      categories: publicCategories(),
      regions: regionCounts(),
      sources: SOURCES.map(publicSource),
      articles: latestManifestArticles,
      rawArticles,
      errorArticles,
      raw: rawMeta,
      stats: {
        totalArticles: latestManifestArticles.length,
        rawArticles: rawArticles.length,
        errorArticles: errorArticles.length,
        totalItems: allArticles.length,
        totalSources: SOURCES.length,
        activeSources: new Set(allArticles.map((article) => article.source && article.source.id).filter(Boolean)).size,
        languages: [...languageSet].sort(),
        regionsCovered: [...regionSet].sort(),
        rawLanguages: rawMeta && Array.isArray(rawMeta.languages) ? rawMeta.languages : [...new Set(rawArticles.map((a) => a.lang))].sort(),
        rawRegions: rawMeta && Array.isArray(rawMeta.regions) ? rawMeta.regions : [...new Set(rawArticles.map((a) => a.region))].sort(),
        newArticlesLastRun: publishedArticles.length,
        lastRunId: runId,
        translationEngine: translator.name,
      },
    };
    await writeJsonAtomic(MANIFEST_PATH, manifest);
  };

  for (const candidate of plan.selected) {
    if (publishedArticles.length >= options.max || attempts >= maxAttempts) break;
    attempts += 1;
    const source = candidate.source;
    const langName = LANG_NAMES[source.lang] || source.lang;
    const id = `${source.id}-${hashHex(candidate.urlKey, 8)}`;
    const articlePath = path.join(ARTICLES_DIR, `${id}.json`);
    const illustrationPath = path.join(ILLUS_DIR, `${id}.svg`);
    const imageDir = path.join(ORIGINALS_DIR, id);
    const assetBase = `assets/originals/${id}`;
    const label = `[${attempts}/${plan.selected.length}] ${source.id} · ${candidate.title.slice(0, 64)}`;
    log(`\n  ▸ ${label}`);
    try {
      const extracted = await extractArticle(candidate, source, {
        imageDir, assetBase, maxImages: 10, log: verboseLog,
      });
      if (extracted.textLength > options.maxChars) {
        throw new Error(`article too long for auto-translation (${extracted.textLength} > ${options.maxChars} chars)`);
      }
      const wordCountSource = extracted.wordCount;
      log(`    extracted: ${extracted.textLength} chars, ${extracted.localImages} local images, via ${extracted.usedFeedContent ? 'feed' : 'page'}`);

      const translatedTitle = tidyTranslatedText(await translator.translateText(extracted.title, langName)) || extracted.title;
      const bodyResult = await translateArticleHtml(extracted.contentHtml, translator, { langName, log });
      if (bodyResult.totalBlocks === 0) throw new Error('no translatable blocks found');
      const failedRatio = bodyResult.failedBlocks / bodyResult.totalBlocks;
      if (failedRatio > 0.25) throw new Error(`translation incomplete (${bodyResult.failedBlocks}/${bodyResult.totalBlocks} blocks failed)`);

      let translatedDek = '';
      if (extracted.excerpt && stripHtml(extracted.excerpt).length >= 24) {
        try {
          translatedDek = tidyTranslatedText(await translator.translateText(extracted.excerpt, langName));
        } catch (error) {
          verboseLog(`    dek translation failed: ${error.message}`);
        }
      }
      // Drop trailing site chrome (related widgets, copyright lines, account
      // prompts) that the translator carried over from the source page.
      const cleanBodyHtml = stripTailChrome(bodyResult.html);
      const bodyText = stripHtml(cleanBodyHtml);
      if (bodyText.length < 180) throw new Error('translated body too short after cleanup');
      const firstParagraph = cleanBodyHtml.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] || '';
      const fallbackDek = stripHtml(firstParagraph) || bodyText;
      if (!translatedDek || translatedDek.length < 20) translatedDek = fallbackDek;
      const dek = truncateText(translatedDek, 230);

      const category = categorize(translatedTitle, `${dek} ${bodyText.slice(0, 600)}`);
      const subject = analyzeSubject({ title: translatedTitle, dek, text: bodyText, category });
      const illustration = buildIllustration({
        id, title: translatedTitle, dek, category, lang: source.lang, text: bodyText, subject,
      });
      await fs.writeFile(illustrationPath, illustration, 'utf8');

      const finishedAt = new Date();
      const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
      const article = {
        id,
        title: translatedTitle,
        dek,
        category,
        source: { ...publicSource(source), feed: source.feed },
        originalTitle: extracted.title,
        originalUrl: candidate.url,
        author: extracted.byline || candidate.author || '',
        publishedAt: candidate.publishedAt,
        ingestedAt: finishedAt.toISOString(),
        readingMinutes: Math.max(1, Math.ceil(wordCount / 220)),
        wordCount,
        sourceWordCount: wordCountSource,
        image: illustrationMeta({ id, title: translatedTitle }, subject),
        illustration: subject,
        bodyHtml: cleanBodyHtml,
        tags: [category, source.region, source.lang],
        translation: {
          engine: translator.name,
          mode: translator.name.startsWith('LLM') ? 'llm' : 'google',
          sourceLang: source.lang,
          sourceLangName: langName,
          translatedBlocks: bodyResult.translatedBlocks,
          totalBlocks: bodyResult.totalBlocks,
          failedBlocks: bodyResult.failedBlocks,
          disclaimer: TRANSLATION_DISCLAIMER,
        },
        extraction: {
          usedFeedContent: extracted.usedFeedContent,
          localImages: extracted.localImages,
          totalImages: extracted.totalImages,
        },
      };

      await writeJsonAtomic(articlePath, article);
      latestManifestArticles.splice(0, latestManifestArticles.length,
        ...latestManifestArticles.filter((entry) => entry.id !== id), summaryFromArticle(article));
      publishedArticles.push(article);
      state.seen[candidate.urlKey] = {
        url: candidate.url,
        titleKey: candidate.titleKey,
        sourceId: source.id,
        firstSeenAt: finishedAt.toISOString(),
        status: 'published',
        articleId: id,
        publishedAt: candidate.publishedAt,
      };
      await persistState();
      log(`    ✅ published "${translatedTitle.slice(0, 72)}" → ${category} · ${bodyResult.translatedBlocks}/${bodyResult.totalBlocks} blocks · ${article.readingMinutes} min`);
    } catch (error) {
      const accessWall = error.code === 'ACCESS_WALL';
      const reason = error.message.slice(0, 180);
      errors.push({ sourceId: source.id, title: candidate.title.slice(0, 80), reason, accessWall });
      skippedNow.push({ id, sourceId: source.id, title: candidate.title.slice(0, 80), reason, accessWall });
      state.seen[candidate.urlKey] = {
        url: candidate.url,
        titleKey: candidate.titleKey,
        sourceId: source.id,
        firstSeenAt: new Date().toISOString(),
        status: 'skipped',
        reason,
        ...(accessWall ? { accessWall: true } : {}),
      };
      // A walled story never publishes: drop anything this attempt wrote.
      await fs.rm(imageDir, { recursive: true, force: true }).catch(() => {});
      await fs.rm(illustrationPath, { force: true }).catch(() => {});
      await fs.rm(articlePath, { force: true }).catch(() => {});
      await persistState();
      log(`    ⏭️  skipped${accessWall ? ' [access wall — login/paywall required]' : ''}: ${reason}`);
    }
  }

  const finishedAt = new Date();
  state.lastScanAt = finishedAt.toISOString();
  const runSummary = {
    id: runId,
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    durationMs: finishedAt.getTime() - startedAt.getTime(),
    translator: translator.name,
    max: options.max,
    sourcesTotal: sources.length,
    sourcesOk: okSources.length,
    sourceErrors: failedSources.map((result) => ({ sourceId: result.sourceId, error: result.error })),
    feedDurationMs: feedDuration,
    feedItems: plan.stats.feedItems,
    eligible: plan.stats.eligible,
    seenSkipped: plan.stats.seen,
    selected: plan.selected.length,
    attempts,
    published: publishedArticles.length,
    publishedIds: publishedArticles.map((article) => article.id),
    skipped: skippedNow,
    errors,
  };
  state.runs.push(runSummary);
  state.runs = state.runs.slice(-30);
  await updateManifest(finishedAt);
  await persistState();

  log('\n▸ 4/4 Done');
  log(`  Published: ${publishedArticles.length} · skipped this run: ${skippedNow.length} · attempts: ${attempts}`);
  log(`  Last scan saved: ${state.lastScanAt} (${formatDateTimeVi(state.lastScanAt)} VN)`);
  log(`  Total articles: ${latestManifestArticles.length} · sources configured: ${SOURCES.length}`);
  log(`  State: ${path.relative(ROOT, STATE_PATH)} · manifest: ${path.relative(ROOT, MANIFEST_PATH)}`);
  log(`  Duration: ${((finishedAt.getTime() - startedAt.getTime()) / 1000).toFixed(1)}s`);
}

run().catch((error) => {
  console.error('\n❌ Pipeline failed:', error.stack || error.message);
  process.exit(1);
});
