#!/usr/bin/env node
/**
 * AI Thời Đại — fetch full content for raw stories before translating.
 *
 * Rule: if a story's full content cannot be obtained (network error, paywall,
 * teaser-only feed, body too short, ...), it is NOT translated — it is moved
 * out of the waiting list (manifest.rawArticles) into the error list
 * (manifest.errorArticles) and can be retried later.
 *
 *   node scripts/ai-news-daily/fetch-full.mjs --id <id[,id]>      fetch / retry one or more stories
 *   node scripts/ai-news-daily/fetch-full.mjs --retry-errors      retry every story in the error list
 *   node scripts/ai-news-daily/fetch-full.mjs --status            show waiting list + error list
 *
 * Options:
 *   --id <ids>        comma separated article ids (raw waiting list or error list)
 *   --retry-errors    retry all (or --id filtered) error-list stories
 *   --status          print waiting list / error list summary, write nothing
 *   --dry-run         attempt fetch + print plan, write nothing
 *   --verbose         per-story logging
 *   --help
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalUrl, formatDateTimeVi, titleKey } from './lib.mjs';
import {
  FULL_CONTENT_STAGE, applyFullContent, buildErrorEntry, describeFullError, isFullContent, loadFullContent,
  rawSummaryFromArticle, refreshRawDerived,
} from './full-content.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const SITE_DIR = path.join(ROOT, 'www', 'ai-news-daily');
const DATA_DIR = path.join(SITE_DIR, 'data');
const ARTICLES_DIR = path.join(DATA_DIR, 'articles');
const STATE_PATH = path.join(DATA_DIR, 'state.json');
const MANIFEST_PATH = path.join(DATA_DIR, 'manifest.json');
const TRANSIENT_FS_CODES = new Set(['EPERM', 'EACCES', 'EBUSY']);

function parseArgs(argv) {
  const options = { ids: [], retryErrors: false, status: false, dryRun: false, verbose: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const readValue = () => {
      if (arg.includes('=')) return arg.slice(arg.indexOf('=') + 1);
      i += 1;
      return argv[i];
    };
    const key = arg.split('=')[0];
    if (key === '--id' || key === '--ids') {
      for (const id of String(readValue() || '').split(',').map((s) => s.trim()).filter(Boolean)) options.ids.push(id);
    } else if (key === '--retry-errors') options.retryErrors = true;
    else if (key === '--status') options.status = true;
    else if (key === '--dry-run') options.dryRun = true;
    else if (key === '--verbose') options.verbose = true;
    else if (key === '--help' || key === '-h') options.help = true;
    else if (key === '--') break;
    else if (key) throw new Error(`Unknown option: ${arg}`);
  }
  return options;
}

function printHelp() {
  console.log(`AI Thời Đại — fetch full content before translating

Usage:
  node scripts/ai-news-daily/fetch-full.mjs --id <id[,id]> [--dry-run] [--verbose]
  node scripts/ai-news-daily/fetch-full.mjs --retry-errors [--id <id[,id]>] [--dry-run]
  node scripts/ai-news-daily/fetch-full.mjs --status

Rule: bài không lấy được đủ nội dung sẽ KHÔNG được dịch — bị chuyển khỏi
danh sách chờ (manifest.rawArticles) sang danh sách lỗi (manifest.errorArticles)
để kiểm tra lại sau bằng --retry-errors hoặc --id <id>.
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

function findSeenKey(state, article) {
  const urlKey = canonicalUrl(article.originalUrl);
  for (const [key, entry] of Object.entries(state.seen || {})) {
    if (!entry) continue;
    if (entry.articleId === article.id || canonicalUrl(entry.url || key) === urlKey) return key;
  }
  return null;
}

function markSeenError(state, article, errorInfo, nowIso) {
  state.seen = state.seen || {};
  const key = findSeenKey(state, article) || canonicalUrl(article.originalUrl);
  const prev = state.seen[key] || {};
  state.seen[key] = {
    ...prev,
    url: prev.url || article.originalUrl,
    titleKey: prev.titleKey || titleKey(article.originalTitle || article.title),
    sourceId: prev.sourceId || (article.source && article.source.id),
    firstSeenAt: prev.firstSeenAt || article.ingestedAt || nowIso,
    status: 'error',
    articleId: article.id,
    untranslated: true,
    publishedAt: prev.publishedAt || article.publishedAt,
    error: { ...errorInfo, stage: FULL_CONTENT_STAGE },
    lastErrorAt: nowIso,
  };
  delete state.seen[key].promotedAt;
  delete state.seen[key].promotedBatch;
}

function markSeenRaw(state, article, nowIso) {
  state.seen = state.seen || {};
  const key = findSeenKey(state, article) || canonicalUrl(article.originalUrl);
  const prev = state.seen[key] || {};
  const next = {
    ...prev,
    url: prev.url || article.originalUrl,
    titleKey: prev.titleKey || titleKey(article.originalTitle || article.title),
    sourceId: prev.sourceId || (article.source && article.source.id),
    firstSeenAt: prev.firstSeenAt || article.ingestedAt || nowIso,
    status: 'raw',
    articleId: article.id,
    untranslated: true,
    publishedAt: prev.publishedAt || article.publishedAt,
    fullFetchedAt: nowIso,
  };
  delete next.error;
  delete next.lastErrorAt;
  delete next.reason;
  delete next.promotedAt;
  delete next.promotedBatch;
  state.seen[key] = next;
}

function printStatus(manifest) {
  const rawList = Array.isArray(manifest.rawArticles) ? manifest.rawArticles : [];
  const errors = Array.isArray(manifest.errorArticles) ? manifest.errorArticles : [];
  const rawMeta = manifest.raw || {};
  const originalCount = Number.isFinite(rawMeta.originalCount) ? rawMeta.originalCount : rawList.length;
  const addedCount = Number.isFinite(rawMeta.addedCount) ? rawMeta.addedCount : 0;
  const translatedCount = Number.isFinite(rawMeta.translatedCount) ? rawMeta.translatedCount : 0;
  const archiveTotal = originalCount + addedCount;
  console.log('AI Thời Đại — trạng thái kho bài gốc trước khi dịch');
  console.log(`  Tổng từng có: ${archiveTotal} · đã dịch: ${translatedCount} · danh sách chờ: ${rawList.length} · danh sách lỗi: ${errors.length}`);
  console.log(`  Bất biến: chờ + đã dịch + lỗi = ${rawList.length + translatedCount + errors.length}/${archiveTotal}`);
  if (errors.length === 0) {
    console.log('  Danh sách lỗi trống.');
  } else {
    console.log('  Danh sách lỗi (không dịch — kiểm tra lại sau):');
    for (const entry of errors) {
      const err = entry.error || {};
      console.log(`    ⚠️  ${String(entry.id).padEnd(26)} ${String(entry.lang || '').padEnd(3)} ${String(entry.publishedAt || '').slice(0, 10)} attempts=${err.attempts || 1} last=${String(err.lastAttemptAt || '').slice(0, 10)} · ${String(err.reason || '').slice(0, 90)}`);
    }
    console.log('  Thử lại: node scripts/ai-news-daily/fetch-full.mjs --retry-errors [--id <id>]');
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) { printHelp(); return; }
  const log = (...args) => console.log(...args);
  const verboseLog = options.verbose ? log : () => {};
  const manifest = await readJson(MANIFEST_PATH, null);
  const state = await readJson(STATE_PATH, null);
  if (!manifest || !state) throw new Error('manifest.json / state.json not found');
  if (!Array.isArray(manifest.rawArticles)) manifest.rawArticles = [];
  if (!Array.isArray(manifest.errorArticles)) manifest.errorArticles = [];
  state.seen = state.seen || {};

  if (options.status) { printStatus(manifest); return; }

  let rawList = [...manifest.rawArticles];
  const errorList = [...manifest.errorArticles];

  const targets = [];
  const requested = [...new Set(options.ids)];
  if (options.retryErrors) {
    for (const entry of errorList) {
      if (requested.length === 0 || requested.includes(entry.id)) targets.push({ id: entry.id, kind: 'error' });
    }
    for (const id of requested) {
      if (!errorList.some((e) => e.id === id)) log(`  ? ${id}: not in error list`);
    }
  } else if (requested.length) {
    for (const id of requested) {
      if (rawList.some((e) => e.id === id)) targets.push({ id, kind: 'raw' });
      else if (errorList.some((e) => e.id === id)) targets.push({ id, kind: 'error' });
      else log(`  ? ${id}: not found in raw waiting list or error list`);
    }
  } else {
    printHelp();
    throw new Error('--id <ids>, --retry-errors or --status is required');
  }

  if (targets.length === 0) {
    log('Nothing to do.');
    return;
  }

  log(`AI Thời Đại — fetch full content · ${targets.length} bài · ${options.dryRun ? 'DRY RUN' : 'FETCH'}${options.retryErrors ? ' · retry-errors' : ''}`);
  const now = new Date();
  const nowIso = now.toISOString();
  let okCount = 0;
  let failCount = 0;
  let alreadyCount = 0;
  let changed = false;

  for (const target of targets) {
    const { id } = target;
    const rawIdx = rawList.findIndex((e) => e.id === id);
    const errIdx = errorList.findIndex((e) => e.id === id);
    const kind = rawIdx >= 0 ? 'raw' : (errIdx >= 0 ? 'error' : target.kind);
    const articlePath = path.join(ARTICLES_DIR, `${id}.json`);
    const article = await readJson(articlePath, null);

    if (kind === 'raw' && article && isFullContent(article)) {
      alreadyCount += 1;
      log(`  ✓ ${id}: đã có đủ nội dung (fullText) — bỏ qua`);
      continue;
    }

    const summaryEntry = kind === 'raw'
      ? (rawIdx >= 0 ? rawList[rawIdx] : null)
      : (errIdx >= 0 ? errorList[errIdx] : null);
    const prevSummary = summaryEntry || {
      id,
      untranslated: true,
      title: (article && article.title) || id,
      dek: (article && article.dek) || '',
      category: (article && article.category) || '',
      source: (article && article.source) || {},
      originalUrl: (article && article.originalUrl) || '',
      publishedAt: (article && article.publishedAt) || null,
      ingestedAt: (article && article.ingestedAt) || null,
      region: (article && article.region) || '',
      lang: (article && article.lang) || '',
      contentSource: (article && article.contentSource) || 'none',
    };

    try {
      if (!article) throw new Error('raw JSON file missing on disk');
      const res = await loadFullContent(article, { log: verboseLog });
      const updated = applyFullContent(article, res, nowIso);
      okCount += 1;
      changed = true;
      log(`  ✅ ${id}: đủ nội dung · ${updated.wordCount} từ · nguồn ${updated.contentSource} (${res.textLength} ký tự)`);
      if (options.dryRun) continue;
      await writeJsonAtomic(articlePath, updated);
      const summary = rawSummaryFromArticle(updated);
      if (kind === 'raw' && rawIdx >= 0) {
        rawList[rawIdx] = summary;
      } else {
        if (errIdx >= 0) errorList.splice(errIdx, 1);
        if (!rawList.some((e) => e.id === id)) rawList.push(summary);
        else rawList = rawList.map((e) => (e.id === id ? summary : e));
      }
      markSeenRaw(state, updated, nowIso);
    } catch (error) {
      failCount += 1;
      const info = describeFullError(error);
      const prevErrEntry = kind === 'error' && errIdx >= 0 ? errorList[errIdx] : null;
      const errorEntry = buildErrorEntry(prevSummary, info, nowIso, prevErrEntry);
      log(`  ⚠️  ${id}: KHÔNG lấy được đủ nội dung → ${kind === 'raw' ? 'chuyển sang' : 'giữ trong'} danh sách lỗi · ${info.reason}`);
      changed = true;
      if (options.dryRun) continue;
      if (kind === 'raw' && rawIdx >= 0) rawList.splice(rawIdx, 1);
      if (errIdx >= 0) errorList[errIdx] = errorEntry;
      else errorList.push(errorEntry);
      if (article) {
        const nextJson = {
          ...article,
          status: 'error',
          fetchError: { ...errorEntry.error },
        };
        await writeJsonAtomic(articlePath, nextJson);
      }
      if (article) markSeenError(state, article, { code: info.code, reason: info.reason, attempts: errorEntry.error.attempts }, nowIso);
    }
  }

  if (!options.dryRun && changed) {
    rawList.sort((a, b) => (new Date(b.publishedAt) - new Date(a.publishedAt)) || (new Date(b.ingestedAt) - new Date(a.ingestedAt)));
    manifest.rawArticles = rawList;
    manifest.errorArticles = errorList;
    refreshRawDerived(manifest, nowIso);
    await writeJsonAtomic(MANIFEST_PATH, manifest);
    await writeJsonAtomic(STATE_PATH, state);
  }
  log(`\nDone · đủ nội dung ${okCount} · lỗi ${failCount} · đã đủ sẵn ${alreadyCount}`);
  if (!options.dryRun && changed) {
    log(`  Danh sách chờ: ${manifest.rawArticles.length} · danh sách lỗi: ${manifest.errorArticles.length} · ${formatDateTimeVi(nowIso)} VN`);
  }
  if (failCount > 0) process.exitCode = 0; // failures are recorded in the error list, not a script crash
}

main().catch((error) => {
  console.error('fetch-full failed:', error && error.stack ? error.stack : error);
  process.exit(1);
});
