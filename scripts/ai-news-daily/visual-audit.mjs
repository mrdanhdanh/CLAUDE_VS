#!/usr/bin/env node
/**
 * AI Thời Đại — visual audit harness (read-only; does not change app data).
 *
 * Usage:
 *   node scripts/ai-news-daily/visual-audit.mjs --out docs/ui-baseline --label baseline
 *   node scripts/ai-news-daily/visual-audit.mjs --out docs/ui-after --label after
 *
 * Requires the local static server (see playwright.config.ts):
 *   npx serve www -l 3000 --no-clipboard --no-port-switching
 *
 * Writes:
 *   <out>/metrics.json
 *   <out>/<theme>-home-{1440,768,390}.jpg
 *   <out>/<theme>-article-1280.jpg
 *   <out>/<theme>-topic-1280.jpg
 *   <out>/<theme>-raw-article-1280.jpg
 *   <out>/<theme>-news-wire-1280.jpg
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const argValue = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const OUT_DIR = path.resolve(process.cwd(), argValue('--out', 'docs/ui-baseline'));
const LABEL = argValue('--label', 'audit');
const BASE = argValue('--base', 'http://localhost:3000/ai-news-daily/');
const SHOOT_ALL = args.includes('--all-shots');

const SITE_DIR = path.join(process.cwd(), 'www', 'ai-news-daily');
const manifest = JSON.parse(fs.readFileSync(path.join(SITE_DIR, 'data', 'manifest.json'), 'utf8'));
const THEMES = ['broadsheet', 'midnight', 'magazine', 'terminal', 'cosmos'];
const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '1280', width: 1280, height: 900 },
  { name: '1024', width: 1024, height: 768 },
  { name: '768', width: 768, height: 1024 },
  { name: '390', width: 390, height: 844 },
  { name: '360', width: 360, height: 800 },
];

const article = manifest.articles.find((a) => a.source && a.source.id === 'wired') || manifest.articles[0];
const topicCounts = {};
for (const a of manifest.articles) topicCounts[a.category] = (topicCounts[a.category] || 0) + 1;
const topicId = Object.entries(topicCounts).sort((a, b) => b[1] - a[1])[0][0];
const rawList = manifest.rawArticles || [];
const rawArticle = rawList.find((a) => a.contentSource === 'feed' && a.lang === 'en')
  || rawList.find((a) => a.contentSource === 'feed')
  || rawList[0];

const urlFor = (hash = '') => `${BASE}${hash}`;

async function waitForFonts(page) {
  await page.evaluate(async () => {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
    } catch { /* ignore */ }
  });
}

async function settle(page) {
  await page.waitForTimeout(120);
  await waitForFonts(page);
  await page.waitForTimeout(60);
}

function attachErrorLog(page) {
  const bucket = { consoleErrors: [], pageErrors: [], failedRequests: [] };
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    // Google Fonts can be unreachable in offline/local runs; keep them visible but classified.
    bucket.consoleErrors.push(text);
  });
  page.on('pageerror', (err) => bucket.pageErrors.push(String(err)));
  page.on('requestfailed', (req) => {
    bucket.failedRequests.push({ url: req.url(), error: req.failure()?.errorText || 'failed' });
  });
  return bucket;
}

function resetBucket(bucket) {
  bucket.consoleErrors.length = 0;
  bucket.pageErrors.length = 0;
  bucket.failedRequests.length = 0;
}

const collectCommon = () => {
  const root = document.documentElement;
  const body = document.body;
  const token = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const pick = (sel, props) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const s = getComputedStyle(el);
    const out = {};
    for (const p of props) out[p] = s.getPropertyValue(p);
    return out;
  };
  const rect = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) };
  };
  const style = (sel, props) => pick(sel, props);
  const order = [];
  document.querySelectorAll('.site-head, .utility-bar, .masthead, .topicbar-wrap, .lead-grid, .ticker, .home-body, .raw-section, .site-footer').forEach((el) => {
    if (el.matches('.site-head') && el.querySelector('.utility-bar')) return;
    order.push({ cls: el.className.split(/\s+/)[0], top: Math.round(el.getBoundingClientRect().top + window.scrollY) });
  });
  return {
    theme: root.getAttribute('data-theme'),
    innerWidth: window.innerWidth,
    scrollWidth: root.scrollWidth,
    overflowX: root.scrollWidth - window.innerWidth,
    bodyOverflowX: body.scrollWidth - window.innerWidth,
    docHeight: Math.round(root.scrollHeight),
    tokens: {
      bgPage: token('--bg-page'),
      bgSurface: token('--bg-surface'),
      bgElevated: token('--bg-elevated'),
      textPrimary: token('--text-primary'),
      textSecondary: token('--text-secondary'),
      textMuted: token('--text-muted'),
      accentPrimary: token('--accent-primary'),
      accentSecondary: token('--accent-secondary'),
      borderSubtle: token('--border-subtle'),
      borderStrong: token('--border-strong'),
      link: token('--link'),
      linkHover: token('--link-hover'),
      focusRing: token('--focus-ring'),
      statusSuccess: token('--status-success'),
      statusWarning: token('--status-warning'),
      statusDanger: token('--status-danger'),
      legacyPaper: token('--paper'),
      legacyAccent: token('--accent'),
    },
    body: style('body', ['background-color', 'background-image', 'color', 'font-family', 'font-size']),
    utility: style('.utility-bar', ['background-color', 'color', 'font-size']),
    utilityInner: rect('.utility-inner'),
    masthead: style('.masthead', ['padding-top', 'padding-bottom', 'border-bottom-width', 'border-bottom-style']),
    brand: style('.brand-name', ['font-family', 'font-size', 'font-weight', 'letter-spacing', 'color', 'background-image', '-webkit-text-fill-color']),
    tagline: style('.brand-tagline', ['font-family', 'font-size', 'letter-spacing']),
    topicbarWrap: style('.topicbar-wrap', ['position', 'background-color', 'backdrop-filter', 'box-shadow', 'border-bottom-color']),
    topicTab: style('.topic-tab', ['font-family', 'font-size', 'min-height', 'border-radius']),
    topicTabSelected: style('.topic-tab[aria-selected="true"]', ['background-color', 'color', 'border-radius']),
    themeSelect: style('#theme-select', ['font-family', 'font-size', 'border-radius', 'min-height', 'background-color', 'color']),
    leadGrid: style('.lead-grid', ['grid-template-columns', 'gap']),
    leadTitle: style('.lead-title', ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color']),
    leadDek: style('.lead-dek', ['font-family', 'font-size', 'line-height', 'color']),
    leadMedia: style('.lead-media', ['aspect-ratio', 'border-radius', 'box-shadow']),
    sideTitle: style('.side-title', ['font-family', 'font-size', 'letter-spacing']),
    sideList: style('.side-list', ['display', 'grid-template-columns']),
    sideItem: style('.side-item', ['grid-template-columns', 'padding-top', 'padding-bottom']),
    sideHeadline: style('.side-headline', ['font-family', 'font-size', 'line-height']),
    sideThumb: style('.side-thumb', ['display', 'border-radius']),
    ticker: style('.ticker', ['background-color', 'color', 'border-radius', 'padding-top', 'padding-bottom', 'margin-top', 'margin-bottom']),
    tickerLabel: style('.ticker-label', ['background-color', 'color', 'border-radius', 'font-size']),
    tickerItem: style('.ticker-item', ['font-size', 'color']),
    homeBody: style('.home-body', ['grid-template-columns', 'grid-template-areas', 'gap']),
    homeSide: style('.home-side', ['display', 'grid-template-columns', 'position', 'gap']),
    sectionTitle: style('.section-title', ['font-family', 'font-size', 'font-weight', 'letter-spacing']),
    latestGrid: style('.latest-grid', ['grid-template-columns', 'gap']),
    storyCard: style('.story-card', ['border-radius', 'border-top-width', 'background-color', 'background-image', 'box-shadow', 'padding']),
    cardMedia: style('.card-media', ['display', 'aspect-ratio', 'border-radius']),
    cardTitle: style('.card-title', ['font-family', 'font-size', 'line-height', 'letter-spacing']),
    cardDek: style('.card-dek', ['font-size', 'line-height']),
    meta: style('.meta', ['font-family', 'font-size', 'line-height', 'color']),
    rowMedia: style('.story-row .row-media', ['display', 'border-radius', 'aspect-ratio']),
    rowTitle: style('.story-row .row-title', ['font-size', 'line-height']),
    panel: style('.panel', ['border-radius', 'border-top-width', 'background-color', 'background-image', 'box-shadow', 'padding']),
    panelTitle: style('.panel-title', ['font-size', 'letter-spacing']),
    rawSection: style('.raw-section', ['margin-top', 'padding-top', 'border-top-width']),
    rawGrid: style('.raw-grid', ['grid-template-columns', 'gap']),
    rawCard: style('.raw-card', ['border-radius', 'border-top-width', 'background-color', 'background-image', 'box-shadow', 'padding']),
    rawTitle: style('.raw-card .raw-title', ['font-family', 'font-size', 'line-height']),
    rawDek: style('.raw-card .raw-dek', ['font-size', 'line-height']),
    rawChip: style('.raw-chip', ['border-radius', 'min-height', 'font-size']),
    rawPill: style('.raw-pill', ['border-radius', 'font-size']),
    regionCode: style('.region-code', ['font-size', 'border-radius']),
    footer: style('.site-footer', ['background-color', 'border-top-width']),
    layout: {
      order,
      leadGrid: rect('.lead-grid'),
      leadMain: rect('.lead-main'),
      leadSide: rect('.lead-side'),
      homeMain: rect('.home-main'),
      homeSide: rect('.home-side'),
      firstCard: rect('.story-card'),
      firstRow: rect('.story-row'),
      rawSection: rect('.raw-section'),
      rawHead: rect('.raw-head'),
      rawTitle: rect('.raw-title'),
      rawFirstCard: rect('.raw-card'),
      articleLayout: rect('.article-layout'),
      articleMain: rect('.article-main'),
      articleSide: rect('.article-side'),
      articleBody: rect('.article-body'),
      articleTitle: rect('.article-title'),
      articleHero: rect('.article-hero-media'),
      quickBrief: rect('.quick-brief'),
    },
  };
};

const collectArticle = () => {
  const pick = (sel, props) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const s = getComputedStyle(el);
    const out = {};
    for (const p of props) out[p] = s.getPropertyValue(p);
    return out;
  };
  const rect = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), width: Math.round(r.width), height: Math.round(r.height) };
  };
  return {
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    articleTitle: pick('.article-title', ['font-family', 'font-size', 'line-height', 'font-weight', 'text-align']),
    articleDek: pick('.article-dek', ['font-family', 'font-size', 'line-height', 'color']),
    articleMeta: pick('.article-meta', ['font-size', 'color']),
    heroMedia: pick('.article-hero-media', ['border-radius', 'box-shadow', 'aspect-ratio']),
    figcaption: pick('.article-hero figcaption', ['font-size', 'color']),
    quickBrief: pick('.quick-brief', ['border-radius', 'border-left-width', 'background-color', 'background-image', 'box-shadow']),
    quickBriefTitle: pick('.quick-brief-title', ['font-family', 'font-size', 'letter-spacing']),
    quickBriefToggle: pick('.quick-brief-toggle', ['border-radius', 'min-height', 'font-size']),
    articleBody: pick('.article-body', ['font-family', 'font-size', 'line-height', 'color', 'max-width']),
    bodyLink: pick('.article-body a', ['color']),
    articleSide: pick('.article-side', ['position', 'display', 'grid-template-columns', 'gap']),
    sideCard: pick('.side-card', ['border-radius', 'border-top-width', 'background-color', 'box-shadow', 'padding']),
    relatedCard: pick('.topic-related-card', ['border-radius', 'background-color', 'box-shadow', 'padding']),
    relatedMedia: pick('.topic-related-media', ['border-radius']),
    rawNotice: pick('.raw-notice', ['border-radius', 'border-left-width', 'background-color', 'background-image']),
    rawPill: pick('.raw-pill', ['border-radius', 'font-size']),
    rawBody: pick('.raw-body', ['font-family', 'font-size', 'line-height', 'max-width']),
    headAlign: pick('.article-head', ['text-align']),
    box: {
      articleLayout: rect('.article-layout'),
      articleMain: rect('.article-main'),
      articleSide: rect('.article-side'),
      articleBody: rect('.article-body'),
      articleTitle: rect('.article-title'),
      quickBrief: rect('.quick-brief'),
    },
  };
};

async function openHome(page) {
  await page.goto(urlFor(''), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#lead-title');
  await settle(page);
}

async function openArticle(page, id) {
  await page.goto(urlFor(`#/bai/${encodeURIComponent(id)}`), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.article-body');
  await settle(page);
}

async function openTopic(page, id) {
  await page.goto(urlFor(`#/chu-de/${encodeURIComponent(id)}`), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.topic-title');
  await settle(page);
}

async function openRawArticle(page, id) {
  await page.goto(urlFor(`#/bai/${encodeURIComponent(id)}`), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.raw-notice');
  await settle(page);
}

async function shoot(page, file, opts = {}) {
  await page.screenshot({
    path: file,
    fullPage: opts.fullPage !== false,
    type: 'jpeg',
    quality: 72,
    animations: 'disabled',
    ...opts,
  });
}

async function main() {
  if (!article) throw new Error('No translated article found in manifest');
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch();
  const report = {
    label: LABEL,
    generatedAt: new Date().toISOString(),
    base: BASE,
    representative: {
      article: { id: article.id, title: article.title, category: article.category },
      topic: topicId,
      rawArticle: rawArticle ? { id: rawArticle.id, lang: rawArticle.lang, contentSource: rawArticle.contentSource, title: rawArticle.title } : null,
    },
    themes: {},
    viewportMatrix: [],
    screenshots: [],
  };

  for (const theme of THEMES) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript((t) => {
      try { window.localStorage.setItem('ai-news-daily:theme', t); } catch { /* ignore */ }
    }, theme);
    const page = await context.newPage();
    const errors = attachErrorLog(page);
    const themeReport = { home: {}, topic: {}, article: {}, rawArticle: {}, errors: {} };
    report.themes[theme] = themeReport;

    for (const vp of VIEWPORTS) {
      resetBucket(errors);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await openHome(page);
      const home = await page.evaluate(collectCommon);
      home.consoleErrors = [...errors.consoleErrors];
      home.pageErrors = [...errors.pageErrors];
      home.failedRequests = errors.failedRequests.map((r) => r.url);
      themeReport.home[vp.width] = home;

      const shotWidths = SHOOT_ALL ? [1440, 1280, 1024, 768, 390, 360] : [1440, 768, 390];
      if (shotWidths.includes(vp.width)) {
        const file = path.join(OUT_DIR, `${theme}-home-${vp.width}.jpg`);
        await shoot(page, file);
        report.screenshots.push({ file: path.relative(process.cwd(), file), theme, route: 'home', width: vp.width });
      }
      if (vp.width === 1280) {
        const rawEl = page.locator('#raw-section');
        if (await rawEl.count()) {
          const file = path.join(OUT_DIR, `${theme}-news-wire-1280.jpg`);
          await rawEl.screenshot({ path: file, type: 'jpeg', quality: 72, animations: 'disabled' });
          report.screenshots.push({ file: path.relative(process.cwd(), file), theme, route: 'home#raw-section', width: 1280 });
          home.layout.newsWireEl = { width: Math.round((await rawEl.boundingBox()).width), height: Math.round((await rawEl.boundingBox()).height) };
        }
      }
    }

    // Topic at 1280
    resetBucket(errors);
    await page.setViewportSize({ width: 1280, height: 900 });
    await openTopic(page, topicId);
    themeReport.topic['1280'] = {
      ...(await page.evaluate(collectCommon)),
      topicTitle: await page.evaluate(() => {
        const el = document.querySelector('.topic-title');
        if (!el) return null;
        const s = getComputedStyle(el);
        return { fontSize: s.fontSize, fontFamily: s.fontFamily, lineHeight: s.lineHeight };
      }),
      consoleErrors: [...errors.consoleErrors],
      pageErrors: [...errors.pageErrors],
      failedRequests: errors.failedRequests.map((r) => r.url),
    };
    {
      const file = path.join(OUT_DIR, `${theme}-topic-1280.jpg`);
      await shoot(page, file);
      report.screenshots.push({ file: path.relative(process.cwd(), file), theme, route: `topic/${topicId}`, width: 1280 });
    }

    // Article at 1280
    resetBucket(errors);
    await page.setViewportSize({ width: 1280, height: 900 });
    await openArticle(page, article.id);
    themeReport.article['1280'] = {
      ...(await page.evaluate(collectArticle)),
      consoleErrors: [...errors.consoleErrors],
      pageErrors: [...errors.pageErrors],
      failedRequests: errors.failedRequests.map((r) => r.url),
    };
    {
      const file = path.join(OUT_DIR, `${theme}-article-1280.jpg`);
      await shoot(page, file);
      report.screenshots.push({ file: path.relative(process.cwd(), file), theme, route: `article/${article.id}`, width: 1280 });
    }

    // Raw article at 1280
    resetBucket(errors);
    await page.setViewportSize({ width: 1280, height: 900 });
    await openRawArticle(page, rawArticle.id);
    themeReport.rawArticle['1280'] = {
      ...(await page.evaluate(collectArticle)),
      consoleErrors: [...errors.consoleErrors],
      pageErrors: [...errors.pageErrors],
      failedRequests: errors.failedRequests.map((r) => r.url),
    };
    {
      const file = path.join(OUT_DIR, `${theme}-raw-article-1280.jpg`);
      await shoot(page, file);
      report.screenshots.push({ file: path.relative(process.cwd(), file), theme, route: `raw-article/${rawArticle.id}`, width: 1280 });
    }

    await context.close();
  }

  // Compact matrix for fast review
  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      const h = report.themes[theme].home[vp.width];
      const a = vp.width === 1280 ? report.themes[theme].article['1280'] : null;
      report.viewportMatrix.push({
        theme,
        width: vp.width,
        homeOverflow: h.overflowX,
        homePageErrors: h.pageErrors.length,
        articleOverflow: a ? a.overflowX : undefined,
        brandFontSize: h.brand && h.brand['font-size'],
        leadTitleFontSize: h.leadTitle && h.leadTitle['font-size'],
        sectionTitleFontSize: h.sectionTitle && h.sectionTitle['font-size'],
        cardTitleFontSize: h.cardTitle && h.cardTitle['font-size'],
        metaFontSize: h.meta && h.meta['font-size'],
        cardRadius: h.storyCard && h.storyCard['border-radius'],
        panelRadius: h.panel && h.panel['border-radius'],
        leadMediaRadius: h.leadMedia && h.leadMedia['border-radius'],
        rawCardRadius: h.rawCard && h.rawCard['border-radius'],
      });
    }
  }

  const outFile = path.join(OUT_DIR, 'metrics.json');
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
  console.log(`Wrote ${path.relative(process.cwd(), outFile)} (${report.screenshots.length} screenshots)`);
  console.log(`Themes: ${THEMES.join(', ')} | Article: ${article.id} | Topic: ${topicId} | Raw: ${rawArticle.id}`);

  // Compact summary to stdout
  for (const row of report.viewportMatrix) {
    const errs = row.homePageErrors;
    console.log(`${row.theme.padEnd(9)} @${String(row.width).padEnd(4)} overflow=${row.homeOverflow} pageErr=${errs} brand=${row.brandFontSize} lead=${row.leadTitleFontSize} section=${row.sectionTitleFontSize} card=${row.cardTitleFontSize} meta=${row.metaFontSize} r(card/panel/media/raw)=${row.cardRadius}/${row.panelRadius}/${row.leadMediaRadius}/${row.rawCardRadius}`);
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
