#!/usr/bin/env node
/**
 * AI Thời Đại — apply in-chat translations to the raw archive.
 *
 *   node scripts/ai-news-daily/apply-translations.mjs --input <batch.json> [options]
 *   node scripts/ai-news-daily/apply-translations.mjs --status
 *
 * The raw archive (manifest.rawArticles, 756 stories backfilled for 90 days) is
 * translated gradually inside an OpenCode chat session (free model, no API key,
 * no Google Translate). Each batch is a JSON file:
 *
 *   {
 *     "batch": "batch-001",
 *     "engine": "OpenCode chat · DeepSeek V4.1 Flash 1214 Free",
 *     "articles": [
 *       { "id": "ifanr-bda5f1e8", "title": "…", "dek": "…", "bodyHtml": "<p>…</p>" }
 *     ]
 *   }
 *
 * For each article the script:
 *   - validates it is a raw story (untranslated: true) — never touches the 13
 *     legacy translated articles unless they were produced by this script before
 *   - sanitizes the translated HTML (allowlist), preserving every original link
 *     and allowing only images that existed in the raw story
 *   - localizes remote images into assets/originals/<id>/ (max 10, same as pipeline)
 *   - builds a subject-aware SVG illustration with the existing illustrate.mjs
 *   - writes the translated article JSON (same id, translation.mode = "chat")
 *   - moves the story out of manifest.rawArticles into manifest.articles (xóa khỏi
 *     danh sách chờ), increments raw.translatedCount (originalCount stays 756,
 *     addedCount grows on later get runs) and flips state.seen[url].status from
 *     "raw" to "published"
 *
 * Options:
 *   --input <file>     batch JSON file (required unless --status)
 *   --engine <name>    override payload.engine
 *   --batch <name>     override payload.batch (default: file basename)
 *   --dry-run          validate + print plan, write nothing
 *   --no-images        keep remote image URLs (skip image download)
 *   --status           print translation progress and next raw candidates
 *   --verbose          log every skipped/invalid detail
 *   --help
 *
 * Translation payloads are kept outside the repo (e.g. in the session temp
 * folder); the permanent record lives in data/articles/<id>.json
 * (translation.batch, translation.engine, translation.translatedAt).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import {
  canonicalUrl, formatDateTimeVi, normalizeWhitespace, stripHtml, titleKey, truncateText,
} from './lib.mjs';
import { localizeImages } from './extract.mjs';
import { analyzeSubject, buildIllustration } from './illustrate.mjs';
import { CATEGORIES, LANG_NAMES, SOURCES } from './sources.mjs';
import {
  applyFullContent, buildErrorEntry, describeFullError, isFullContent, loadFullContent, rawSummaryFromArticle,
} from './full-content.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const SITE_DIR = path.join(ROOT, 'www', 'ai-news-daily');
const DATA_DIR = path.join(SITE_DIR, 'data');
const ARTICLES_DIR = path.join(DATA_DIR, 'articles');
const ILLUS_DIR = path.join(SITE_DIR, 'assets', 'illustrations');
const ORIGINALS_DIR = path.join(SITE_DIR, 'assets', 'originals');
const STATE_PATH = path.join(DATA_DIR, 'state.json');
const MANIFEST_PATH = path.join(DATA_DIR, 'manifest.json');

const DEFAULT_ENGINE = 'OpenCode chat · DeepSeek V4.1 Flash 1214 Free';
const TRANSLATION_DISCLAIMER = 'Bản dịch thực hiện trong phiên chat OpenCode bằng mô hình AI (không qua Google Translate). Nội dung có thể có sai lệch nhỏ; vui lòng đối chiếu bài gốc.';
const CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));
const BLOCK_TAGS = new Set(['p', 'h2', 'h3', 'h4', 'li', 'blockquote', 'figcaption', 'td', 'th']);
const ALLOWED_TAGS = new Set([
  'p', 'h2', 'h3', 'h4', 'a', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'code', 'br', 'span',
  'sup', 'sub', 'mark', 'small', 'ul', 'ol', 'li', 'blockquote', 'figure', 'figcaption', 'img',
  'div', 'table', 'thead', 'tbody', 'tr', 'td', 'th',
]);
const DROP_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'select', 'textarea',
  'svg', 'video', 'audio', 'canvas', 'noscript', 'template', 'link', 'meta',
]);
const TRANSIENT_FS_CODES = new Set(['EPERM', 'EACCES', 'EBUSY']);

function parseArgs(argv) {
  const options = {
    input: null, engine: null, batch: null, dryRun: false, noImages: false, status: false, verbose: false, help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const readValue = () => {
      if (arg.includes('=')) return arg.slice(arg.indexOf('=') + 1);
      i += 1;
      return argv[i];
    };
    const key = arg.split('=')[0];
    if (key === '--input') options.input = String(readValue() || '').trim() || null;
    else if (key === '--engine') options.engine = String(readValue() || '').trim() || null;
    else if (key === '--batch') options.batch = String(readValue() || '').trim() || null;
    else if (key === '--dry-run') options.dryRun = true;
    else if (key === '--no-images') options.noImages = true;
    else if (key === '--status') options.status = true;
    else if (key === '--verbose') options.verbose = true;
    else if (key === '--help' || key === '-h') options.help = true;
    else if (key === '--') break;
    else if (key) throw new Error(`Unknown option: ${arg}`);
  }
  return options;
}

function printHelp() {
  console.log(`AI Thời Đại — apply in-chat translations

Usage:
  node scripts/ai-news-daily/apply-translations.mjs --input <batch.json> [--dry-run]
  node scripts/ai-news-daily/apply-translations.mjs --status

  --input <file>   batch JSON { batch, engine, articles: [{ id, title, dek, bodyHtml }] }
  --engine <name>  override payload.engine (default: ${DEFAULT_ENGINE})
  --batch <name>   override payload.batch
  --dry-run        validate + print plan, write nothing
  --no-images      skip downloading remote images (keep image URLs as-is)
  --status         show progress (translated / raw remaining) and next raw candidates
  --verbose        detailed logging
`);
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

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

/** Whitelist translated HTML coming from the chat session. */
function sanitizeBodyHtml(html) {
  const $ = cheerio.load(`<div id="chat-root">${String(html || '')}</div>`);
  const root = $('#chat-root');
  for (const tag of DROP_TAGS) root.find(tag).remove();
  root.find('*').toArray().forEach((el) => {
    const tag = String(el.tagName || '').toLowerCase();
    if (!tag || !ALLOWED_TAGS.has(tag)) {
      $(el).replaceWith($(el).contents());
      return;
    }
    const attribs = el.attribs || {};
    const keep = {};
    if (tag === 'a') {
      const href = String(attribs.href || '').trim();
      if (/^(https?:|mailto:)/i.test(href)) {
        keep.href = href;
        keep.target = '_blank';
        keep.rel = 'noopener noreferrer nofollow';
      } else if (href.startsWith('#')) {
        keep.href = href;
      } else {
        $(el).replaceWith($(el).contents());
        return;
      }
    } else if (tag === 'img') {
      const src = String(attribs.src || '').trim();
      if (!/^(https?:|assets\/)/i.test(src)) {
        $(el).remove();
        return;
      }
      keep.src = src;
      if (attribs.alt) keep.alt = attribs.alt;
      if (attribs.title) keep.title = attribs.title;
      keep.loading = 'lazy';
      keep.decoding = 'async';
      keep.referrerpolicy = 'no-referrer';
    }
    el.attribs = keep;
  });
  // Drop empty paragraphs / divs left behind by removed widgets.
  root.find('p, div').toArray().reverse().forEach((el) => {
    const $el = $(el);
    const hasText = $el.text().replace(/\u00a0/g, ' ').trim().length > 0;
    if (!hasText && $el.find('img, br').length === 0) $el.remove();
  });
  return (root.html() || '').trim();
}

function collectRefs(html) {
  const $ = cheerio.load(`<div id="refs-root">${String(html || '')}</div>`);
  const root = $('#refs-root');
  const hrefs = new Set();
  const images = new Set();
  root.find('a[href]').each((_, el) => {
    const href = String($(el).attr('href') || '').trim();
    if (/^https?:/i.test(href)) hrefs.add(href);
  });
  root.find('img[src]').each((_, el) => {
    const src = String($(el).attr('src') || '').trim();
    if (src) images.add(src);
  });
  return { hrefs, images };
}

function countBlocks(html) {
  const $ = cheerio.load(`<div id="blocks-root">${String(html || '')}</div>`);
  let n = 0;
  $('#blocks-root').find('*').each((_, el) => {
    if (BLOCK_TAGS.has(String(el.tagName || '').toLowerCase())) n += 1;
  });
  return n;
}

function tidyText(text) {
  return normalizeWhitespace(String(text || ''))
    .replace(/\u00a0/g, ' ')
    .replace(/``\s*/g, '“')
    .replace(/\s*''/g, '”')
    .trim();
}

function summaryFromArticle(article) {
  const src = article.source || {};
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
    region: article.region || src.region,
    lang: article.lang || src.lang,
    translation: {
      engine: article.translation.engine,
      mode: article.translation.mode,
      sourceLang: article.translation.sourceLang,
      sourceLangName: article.translation.sourceLangName,
    },
  };
}

function illustrationMeta(article, subject) {
  return {
    src: `assets/illustrations/${article.id}.svg`,
    alt: `Minh họa cho bài: ${article.title}`,
    caption: `Hình minh họa tự tạo bởi AI Thời Đại — chủ đề ${subject.label.toLowerCase()}.`,
  };
}

function rebuildRawMeta(list, previous, nowIso, overrides = {}) {
  const prev = previous || {};
  const sorted = [...list].sort((a, b) => (new Date(b.publishedAt) - new Date(a.publishedAt)) || (new Date(b.ingestedAt) - new Date(a.ingestedAt)));
  const countBy = (source) => sorted.filter((a) => a.contentSource === source).length;
  const originalCount = Number.isFinite(overrides.originalCount)
    ? overrides.originalCount
    : (Number.isFinite(prev.originalCount)
      ? prev.originalCount
      : (Number.isFinite(prev.count) ? Math.max(prev.count, sorted.length + (prev.translatedCount || 0)) : sorted.length + (prev.translatedCount || 0)));
  const addedCount = Number.isFinite(overrides.addedCount) ? overrides.addedCount : (Number.isFinite(prev.addedCount) ? prev.addedCount : 0);
  const translatedCount = Number.isFinite(overrides.translatedCount) ? overrides.translatedCount : (Number.isFinite(prev.translatedCount) ? prev.translatedCount : 0);
  const sourceIds = [...new Set(sorted.map((a) => a.source && a.source.id).filter(Boolean))].sort();
  const languages = [...new Set(sorted.map((a) => a.lang).filter(Boolean))].sort();
  const regions = [...new Set(sorted.map((a) => a.region).filter(Boolean))].sort();
  return {
    ...prev,
    windowDays: prev.windowDays || 90,
    cutoff: prev.cutoff || null,
    from: sorted.length ? sorted[sorted.length - 1].publishedAt : null,
    to: sorted.length ? sorted[0].publishedAt : null,
    count: sorted.length,
    languages,
    regions,
    sources: sourceIds.length,
    withBody: countBy('feed') + countBy('page'),
    summaryOnly: countBy('summary'),
    noContent: countBy('none'),
    errorCount: Number.isFinite(overrides.errorCount) ? overrides.errorCount : (Number.isFinite(prev.errorCount) ? prev.errorCount : 0),
    untranslated: true,
    disclaimer: prev.disclaimer || 'Toàn bộ bài trong kho gốc được lưu nguyên văn, chưa qua dịch máy.',
    backfilledAt: prev.backfilledAt || nowIso,
    originalCount,
    addedCount,
    originalSources: Number.isFinite(prev.originalSources) ? prev.originalSources : sourceIds.length,
    originalSourceIds: Array.isArray(prev.originalSourceIds) ? prev.originalSourceIds : sourceIds,
    originalLanguages: Array.isArray(prev.originalLanguages) ? prev.originalLanguages : [...(prev.languages || languages)],
    originalRegions: Array.isArray(prev.originalRegions) ? prev.originalRegions : [...(prev.regions || regions)],
    translatedCount,
    lastTranslatedAt: nowIso,
  };
}

async function printStatus() {
  const manifest = await readJson(MANIFEST_PATH, null);
  if (!manifest) throw new Error('manifest.json not found');
  const raw = Array.isArray(manifest.rawArticles) ? manifest.rawArticles : [];
  const errors = Array.isArray(manifest.errorArticles) ? manifest.errorArticles : [];
  const rawMeta = manifest.raw || {};
  const translated = Array.isArray(manifest.articles) ? manifest.articles : [];
  const promoted = translated.filter((a) => a.translation && a.translation.mode === 'chat');
  const addedCount = Number.isFinite(rawMeta.addedCount) ? rawMeta.addedCount : 0;
  const originalCount = Number.isFinite(rawMeta.originalCount) ? rawMeta.originalCount : (raw.length + (rawMeta.translatedCount || 0));
  const archiveTotal = originalCount + addedCount;
  console.log(`AI Thời Đại — tiến độ dịch trong chat`);
  console.log(`  Bài đã dịch (tổng): ${translated.length} (13 gốc + ${promoted.length} từ kho gốc)`);
  console.log(`  Kho gốc đợt đầu: ${originalCount} · đã get thêm: ${addedCount} · tổng từng có: ${archiveTotal}`);
  console.log(`  Danh sách chờ còn lại: ${raw.length}/${archiveTotal} chưa dịch · đã dịch & xóa khỏi chờ: ${rawMeta.translatedCount || 0} · danh sách lỗi: ${errors.length}`);
  console.log('  Quy tắc: không lấy được đủ nội dung bài gốc → KHÔNG dịch, chuyển sang danh sách lỗi (kiểm tra lại sau bằng fetch-full.mjs --retry-errors).');
  if (errors.length) {
    console.log(`  Danh sách lỗi (${errors.length}):`);
    for (const entry of errors.slice(0, 20)) {
      const err = entry.error || {};
      console.log(`    ⚠️  ${String(entry.id).padEnd(26)} ${String(entry.lang || '').padEnd(3)} ${String(entry.publishedAt || '').slice(0, 10)} attempts=${err.attempts || 1} ${String(err.reason || '').slice(0, 90)}`);
    }
    if (errors.length > 20) console.log(`    … và ${errors.length - 20} bài khác (xem manifest.errorArticles)`);
  }
  const byLang = {};
  for (const a of raw) byLang[a.lang] = (byLang[a.lang] || 0) + 1;
  console.log(`  Còn theo ngôn ngữ: ${Object.entries(byLang).sort().map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  const rows = [];
  for (const entry of raw) {
    const full = await readJson(path.join(ARTICLES_DIR, `${entry.id}.json`), null);
    const text = stripHtml((full && full.bodyHtml) || '');
    rows.push({ ...entry, textLen: text.length });
  }
  console.log('  Gợi ý bài kế tiếp (mới nhất, có thân ≥ 1000 ký tự, chưa dịch):');
  for (const r of rows.filter((x) => x.textLen >= 1000).slice(0, 12)) {
    console.log(`    ${r.id.padEnd(26)} ${String(r.textLen).padStart(6)} ${r.lang}  ${r.publishedAt.slice(0, 10)}  ${r.title.slice(0, 80)}`);
  }
  console.log('  Mới nhất (mọi kích thước):');
  for (const r of rows.slice(0, 12)) {
    console.log(`    ${r.id.padEnd(26)} ${String(r.textLen).padStart(6)} ${r.lang}  ${r.publishedAt.slice(0, 10)}  ${r.title.slice(0, 80)}`);
  }
}

async function applyBatch(options, log, verboseLog) {
  const manifest = await readJson(MANIFEST_PATH, null);
  const state = await readJson(STATE_PATH, null);
  if (!manifest || !state) throw new Error('manifest.json / state.json not found');
  if (!Array.isArray(manifest.rawArticles)) manifest.rawArticles = [];
  if (!Array.isArray(manifest.articles)) manifest.articles = [];
  state.seen = state.seen || {};

  const rawList = [...manifest.rawArticles];
  let errorList = Array.isArray(manifest.errorArticles) ? [...manifest.errorArticles] : [];
  let translated = [...manifest.articles];
  let rawMeta = manifest.raw ? { ...manifest.raw } : {};
  // Snapshot the archive totals once (756 stories, 28 sources, 6 languages) so
  // they stay stable while rawArticles shrinks as stories get translated.
  if (!Number.isFinite(rawMeta.originalCount)) {
    const sourceIds = [...new Set(rawList.map((a) => a.source && a.source.id).filter(Boolean))].sort();
    rawMeta.originalCount = Number.isFinite(rawMeta.count) ? rawMeta.count : rawList.length;
    rawMeta.originalSources = Number.isFinite(rawMeta.sources) ? rawMeta.sources : sourceIds.length;
    rawMeta.originalSourceIds = sourceIds;
    rawMeta.originalLanguages = Array.isArray(rawMeta.languages) ? [...rawMeta.languages] : [...new Set(rawList.map((a) => a.lang).filter(Boolean))].sort();
    rawMeta.originalRegions = Array.isArray(rawMeta.regions) ? [...rawMeta.regions] : [...new Set(rawList.map((a) => a.region).filter(Boolean))].sort();
  }
  rawMeta.addedCount = Number.isFinite(rawMeta.addedCount) ? rawMeta.addedCount : 0;
  rawMeta.translatedCount = Number.isFinite(rawMeta.translatedCount) ? rawMeta.translatedCount : 0;
  // Track independent counters: initial archive (originalCount, fixed),
  // stories appended by later get runs (addedCount), stories promoted out of
  // the waiting list (translatedCount) and stories moved to the error list
  // (full content unavailable — never translated). Invariant:
  //   rawArticles.length + translatedCount + errorCount === originalCount + addedCount
  const baseOriginalCount = rawMeta.originalCount;
  const baseAddedCount = rawMeta.addedCount;
  const baseTranslatedCount = rawMeta.translatedCount;
  const baseArchiveTotal = baseOriginalCount + baseAddedCount;
  const now = new Date();
  const nowIso = now.toISOString();
  const batch = options.batch || null;

  const results = { applied: [], updated: [], failed: [], movedToError: [], rawRemoved: 0 };
  const seenUpdates = new Map();
  let errorsMoved = 0;
  let rawEnriched = 0;

  for (const payload of options.articles) {
    const id = String(payload && payload.id || '').trim();
    if (!id) { results.failed.push({ id: '(missing)', reason: 'missing id' }); continue; }
    try {
      const rawIndex = rawList.findIndex((entry) => entry.id === id);
      const existingIndex = translated.findIndex((entry) => entry.id === id);
      const isPromotion = rawIndex >= 0;
      let base;
      let existingTranslated = null;
      const articlePath = path.join(ARTICLES_DIR, `${id}.json`);

      if (isPromotion) {
        base = await readJson(articlePath, null);
        if (!base) throw new Error('raw JSON file missing on disk');
        if (base.untranslated !== true) throw new Error('raw JSON is not marked untranslated');
      } else if (existingIndex >= 0) {
        existingTranslated = await readJson(articlePath, null);
        if (!existingTranslated) throw new Error('translated JSON file missing on disk');
        if (existingTranslated.translation?.mode !== 'chat') {
          throw new Error(`already translated by legacy pipeline (${existingTranslated.translation?.engine || 'unknown'}) — refusing to overwrite`);
        }
        base = existingTranslated;
      } else {
        throw new Error('id not found in raw archive or translated articles');
      }

      // RULE: never translate a story whose full content is unavailable. Before
      // promoting a raw story, make sure it has full content (fetch the source
      // page via extractArticle if needed). If that fails for any reason, move
      // the story out of the waiting list into the error list (manifest
      // .errorArticles) and refuse the translation.
      if (isPromotion && !isFullContent(base)) {
        try {
          const res = await loadFullContent(base, { log: verboseLog });
          const enriched = applyFullContent(base, res, nowIso);
          if (!options.dryRun) {
            await writeJsonAtomic(articlePath, enriched);
            rawList[rawIndex] = rawSummaryFromArticle(enriched);
            rawEnriched += 1;
          }
          base = enriched;
          verboseLog(`    ↳ full content: ${res.textLength} chars (${res.usedFeedContent ? 'feed' : 'page'})`);
        } catch (error) {
          const info = describeFullError(error);
          if (!options.dryRun) {
            const existingErr = errorList.find((entry) => entry.id === id) || null;
            const errorEntry = buildErrorEntry({ ...rawList[rawIndex] }, info, nowIso, existingErr);
            rawList.splice(rawIndex, 1);
            if (existingErr) errorList = errorList.map((entry) => (entry.id === id ? errorEntry : entry));
            else errorList.push(errorEntry);
            await writeJsonAtomic(articlePath, { ...base, status: 'error', fetchError: { ...errorEntry.error } });
            const urlKey = canonicalUrl(base.originalUrl);
            let seenKey = null;
            for (const [key, entry] of Object.entries(state.seen)) {
              if (entry && (entry.articleId === id || canonicalUrl(entry.url || key) === urlKey)) { seenKey = key; break; }
            }
            const prevSeen = seenKey ? state.seen[seenKey] : {};
            state.seen[seenKey || urlKey] = {
              ...prevSeen,
              url: prevSeen.url || base.originalUrl,
              titleKey: prevSeen.titleKey || titleKey(base.originalTitle || base.title),
              sourceId: prevSeen.sourceId || (base.source && base.source.id),
              firstSeenAt: prevSeen.firstSeenAt || base.ingestedAt || nowIso,
              status: 'error',
              articleId: id,
              untranslated: true,
              publishedAt: prevSeen.publishedAt || base.publishedAt,
              error: { stage: 'fetch-full', code: info.code, reason: info.reason, attempts: errorEntry.error.attempts },
              lastErrorAt: nowIso,
            };
            errorsMoved += 1;
          }
          results.movedToError.push({ id, reason: info.reason, dryRun: options.dryRun });
          throw new Error(`cannot obtain full content (${info.reason}) — ${options.dryRun ? 'would move to' : 'moved to'} error list`);
        }
      }

      const title = tidyText(payload.title);
      if (!title) throw new Error('empty title');
      const sanitized = sanitizeBodyHtml(payload.bodyHtml || '');
      const bodyTextRaw = tidyText(stripHtml(sanitized));
      if (bodyTextRaw.length < 40) throw new Error(`translated body too short (${bodyTextRaw.length} chars)`);
      const originalText = stripHtml(base.bodyHtml || '');
      if (originalText.length >= 200 && bodyTextRaw.length < originalText.length * 0.35) {
        throw new Error(`translated body suspiciously short (${bodyTextRaw.length} vs ${originalText.length} source chars)`);
      }

      if (isPromotion) {
        const origRefs = collectRefs(base.bodyHtml || '');
        const newRefs = collectRefs(sanitized);
        const missingLinks = [...origRefs.hrefs].filter((href) => !newRefs.hrefs.has(href));
        if (missingLinks.length) throw new Error(`missing original link(s): ${missingLinks.join(', ').slice(0, 160)}`);
        const allowedImages = new Set([...origRefs.images].map((src) => src));
        for (const src of newRefs.images) {
          if (!allowedImages.has(src) && !/^assets\//i.test(src)) {
            throw new Error(`image src not present in raw story: ${src.slice(0, 120)}`);
          }
        }
      }

      let dek = tidyText(payload.dek);
      if (!dek) {
        const firstP = sanitized.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] || '';
        dek = truncateText(tidyText(stripHtml(firstP)) || bodyTextRaw, 230);
      }
      if (dek.length > 300) dek = truncateText(dek, 260);

      const category = payload.category && CATEGORY_IDS.has(payload.category)
        ? payload.category
        : (base.category && CATEGORY_IDS.has(base.category) ? base.category : 'products');

      let bodyHtml = sanitized;
      let imageInfo = { localImages: 0, totalImages: 0 };
      if (!options.dryRun && !options.noImages) {
        const localized = await localizeImages(sanitized, {
          pageUrl: base.originalUrl,
          imageDir: path.join(ORIGINALS_DIR, id),
          assetBase: `assets/originals/${id}`,
          // Long photo essays in the raw archive can carry 20+ images; the
          // legacy pipeline caps at 10, chat promotions keep more of the story.
          maxImages: 24,
          log: verboseLog,
        });
        bodyHtml = localized.html;
        imageInfo = { localImages: localized.localImages, totalImages: localized.totalImages };
      } else {
        imageInfo.totalImages = (String(sanitized).match(/<img\b/gi) || []).length;
      }

      const source = base.source || {};
      const sourceLang = base.lang || source.lang || base.translation?.sourceLang || '';
      const sourceLangName = LANG_NAMES[sourceLang] || base.translation?.sourceLangName || source.langName || sourceLang;
      const bodyText = tidyText(stripHtml(bodyHtml));
      const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
      const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));
      const subject = analyzeSubject({ title, dek, text: bodyText, category });
      const svg = buildIllustration({ id, title, dek, category, lang: sourceLang || 'en', text: bodyText, subject });
      const blockCount = countBlocks(bodyHtml) || 1;
      const engine = options.engine || payload.engine || options.batchEngine || DEFAULT_ENGINE;
      const batchName = options.batch || payload.batch || null;
      const originalIngestedAt = base.originalIngestedAt || base.ingestedAt || null;

      const article = {
        id,
        title,
        dek,
        category,
        source,
        originalTitle: base.originalTitle || base.title,
        originalUrl: base.originalUrl,
        author: base.author || '',
        publishedAt: base.publishedAt,
        ingestedAt: isPromotion ? nowIso : (base.ingestedAt || nowIso),
        originalIngestedAt,
        ...(isPromotion ? {} : { updatedAt: nowIso }),
        readingMinutes,
        wordCount,
        sourceWordCount: base.sourceWordCount || base.wordCount || 0,
        image: null,
        illustration: subject,
        bodyHtml,
        tags: [category, source.region || base.region, sourceLang].filter(Boolean),
        region: source.region || base.region || '',
        lang: sourceLang,
        translation: {
          engine,
          mode: 'chat',
          batch: batchName,
          sourceLang,
          sourceLangName,
          translatedBlocks: blockCount,
          totalBlocks: blockCount,
          failedBlocks: 0,
          translatedAt: nowIso,
          disclaimer: TRANSLATION_DISCLAIMER,
        },
        extraction: {
          source: 'raw-feed',
          usedFeedContent: (base.contentSource ? base.contentSource === 'feed' : true),
          localImages: imageInfo.localImages,
          totalImages: imageInfo.totalImages,
        },
      };
      article.image = illustrationMeta(article, subject);

      if (options.dryRun) {
        log(`  [dry-run] ${isPromotion ? 'promote' : 'update'} ${id} · "${title.slice(0, 64)}" · ${bodyText.length} chars · ${wordCount} words · ${category} → ${subject.scene}`);
        results.applied.push({ id, title, mode: isPromotion ? 'promote' : 'update' });
        continue;
      }

      await fs.mkdir(ILLUS_DIR, { recursive: true });
      await fs.writeFile(path.join(ILLUS_DIR, `${id}.svg`), svg, 'utf8');
      await writeJsonAtomic(articlePath, article);

      const summary = summaryFromArticle(article);
      if (isPromotion) {
        rawList.splice(rawIndex, 1);
        results.rawRemoved += 1;
        rawMeta = rebuildRawMeta(rawList, rawMeta, nowIso, {
          originalCount: baseOriginalCount,
          addedCount: baseAddedCount,
          translatedCount: baseTranslatedCount + results.rawRemoved,
          errorCount: errorList.length,
        });
        translated = [summary, ...translated.filter((entry) => entry.id !== id)];
        const urlKey = canonicalUrl(article.originalUrl);
        let seenKey = null;
        for (const [key, entry] of Object.entries(state.seen)) {
          if (entry && (entry.articleId === id || canonicalUrl(entry.url || key) === urlKey)) { seenKey = key; break; }
        }
        const prevEntry = seenKey ? state.seen[seenKey] : {};
        const nextEntry = {
          ...prevEntry,
          url: prevEntry.url || article.originalUrl,
          titleKey: prevEntry.titleKey || titleKey(article.originalTitle || title),
          sourceId: prevEntry.sourceId || source.id,
          firstSeenAt: prevEntry.firstSeenAt || article.originalIngestedAt || nowIso,
          status: 'published',
          articleId: id,
          publishedAt: prevEntry.publishedAt || article.publishedAt,
          promotedAt: nowIso,
          promotedBatch: batchName,
        };
        delete nextEntry.untranslated;
        state.seen[seenKey || urlKey] = nextEntry;
        seenUpdates.set(seenKey || urlKey, nextEntry);
        results.applied.push({ id, title, mode: 'promote' });
        log(`  ✅ promoted ${id} · "${title.slice(0, 60)}" · ${bodyText.length} chars · ${category}/${subject.scene} · ${imageInfo.localImages}/${imageInfo.totalImages} images local`);
      } else {
        translated = translated.map((entry) => (entry.id === id ? summary : entry));
        results.updated.push({ id, title });
        log(`  ♻️  updated ${id} · "${title.slice(0, 60)}" · ${bodyText.length} chars`);
      }
      verboseLog(`    dek: ${dek.slice(0, 100)}`);
    } catch (error) {
      results.failed.push({ id, reason: String(error && error.message ? error.message : error) });
      log(`  ⚠️  skip ${id}: ${error.message}`);
    }
  }

  if (options.dryRun) return results;
  if (results.applied.length === 0 && results.updated.length === 0 && errorsMoved === 0 && rawEnriched === 0) {
    log('No articles changed — manifest/state untouched.');
    return results;
  }

  translated.sort((a, b) => (new Date(b.publishedAt) - new Date(a.publishedAt)) || (new Date(b.ingestedAt) - new Date(a.ingestedAt)));
  if (rawMeta) {
    rawMeta = rebuildRawMeta(rawList, rawMeta, nowIso, {
      originalCount: baseOriginalCount,
      addedCount: baseAddedCount,
      translatedCount: baseTranslatedCount + results.rawRemoved,
      errorCount: errorList.length,
    });
  }
  const rawLangs = rawMeta ? rawMeta.languages : [...new Set(rawList.map((a) => a.lang))].sort();
  const rawRegions = rawMeta ? rawMeta.regions : [...new Set(rawList.map((a) => a.region))].sort();
  const allItems = [...translated, ...rawList];
  const stats = {
    ...(manifest.stats || {}),
    totalArticles: translated.length,
    totalSources: (manifest.sources || SOURCES).length,
    activeSources: new Set(allItems.map((a) => a.source && a.source.id).filter(Boolean)).size,
    languages: [...new Set(translated.map((a) => a.source && a.source.lang).filter(Boolean))].sort(),
    regionsCovered: [...new Set(translated.map((a) => a.region || (a.source && a.source.region)).filter(Boolean))].sort(),
    rawArticles: rawList.length,
    errorArticles: errorList.length,
    totalItems: translated.length + rawList.length,
    rawLanguages: rawLangs,
    rawRegions,
  };

  manifest.articles = translated;
  manifest.rawArticles = rawList;
  manifest.errorArticles = errorList;
  manifest.raw = rawMeta;
  manifest.stats = stats;
  manifest.generatedAt = nowIso;
  await writeJsonAtomic(MANIFEST_PATH, manifest);
  await writeJsonAtomic(STATE_PATH, state);

  const remaining = rawList.length;
  log(`\nDone · promoted ${results.applied.filter((x) => x.mode === 'promote').length} · updated ${results.updated.length} · failed ${results.failed.length} · moved to error list ${errorsMoved} · raw enriched ${rawEnriched}`);
  log(`  Translated total: ${translated.length} · waiting list remaining: ${remaining}/${baseArchiveTotal} · error list: ${errorList.length} · batch: ${batch || '(none)'}`);
  return results;
}

async function run() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) { printHelp(); return; }
  const log = (...args) => console.log(...args);
  const verboseLog = options.verbose ? log : () => {};
  if (options.status) { await printStatus(); return; }
  if (!options.input) { printHelp(); throw new Error('--input <batch.json> is required (or use --status)'); }
  const inputPath = path.resolve(process.cwd(), options.input);
  const payload = await readJson(inputPath, null);
  if (!payload) throw new Error(`Cannot read batch JSON: ${inputPath}`);
  const articles = Array.isArray(payload) ? payload : payload.articles;
  if (!Array.isArray(articles) || articles.length === 0) throw new Error('Batch JSON has no articles[]');
  options.articles = articles;
  options.batchEngine = Array.isArray(payload) ? null : payload.engine || null;
  if (!options.batch) options.batch = Array.isArray(payload) ? path.basename(inputPath, '.json') : payload.batch || path.basename(inputPath, '.json');
  if (!options.engine) options.engine = options.batchEngine || null;

  log(`AI Thời Đại — apply in-chat translations · batch ${options.batch} · ${articles.length} article(s)${options.dryRun ? ' · DRY RUN' : ''}`);
  const results = await applyBatch(options, log, verboseLog);
  if (results.failed.length) {
    log(`\nFailed (${results.failed.length}):`);
    for (const f of results.failed) log(`  - ${f.id}: ${f.reason}`);
    if (results.movedToError && results.movedToError.length) {
      log(`\nMoved to error list (${results.movedToError.length}) — không dịch, kiểm tra lại sau bằng fetch-full.mjs --retry-errors:`);
      for (const m of results.movedToError) log(`  - ${m.id}: ${m.reason}${m.dryRun ? ' (dry-run)' : ''}`);
    }
    process.exitCode = 1;
  }
}

run().catch((error) => {
  console.error(`apply-translations failed: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
