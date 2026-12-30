import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/** SVG text is XML-escaped (& → &amp;); decode before comparing with plain Vietnamese labels. */
const decodeXml = (text: string) => text
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&amp;/g, '&');

/**
 * AI Thời Đại — www/ai-news-daily/
 * Covers: home/topic/article deep links + back/forward, 5 theme combobox placed
 * at the right end of the sticky topic bar (layout + colour + font differences,
 * persistence, fonts loaded on demand), quick-brief toggle (hidden by default,
 * aria-expanded/aria-controls, keyboard), responsive overflow 375/768/1280 across
 * every theme, subject-aware SVG illustrations, and the access-wall data cleanup
 * (28 free sources only).
 */

const SITE = 'www/ai-news-daily';
const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), SITE, 'data', 'manifest.json'), 'utf8'));
const state = JSON.parse(fs.readFileSync(path.join(process.cwd(), SITE, 'data', 'state.json'), 'utf8'));
const wired = manifest.articles.find((a: any) => a.source.id === 'wired') || manifest.articles[0];
const THEMES = ['broadsheet', 'midnight', 'magazine', 'terminal', 'cosmos'] as const;
const VIEWPORTS = [
  { name: '375', width: 375, height: 812 },
  { name: '768', width: 768, height: 1024 },
  { name: '1280', width: 1280, height: 900 },
];

async function overflowX(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function openArticle(page: Page, id: string) {
  await page.goto(`/ai-news-daily/#/bai/${id}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.article-body');
}

test.describe('AI Thời Đại — home, topic, article', () => {
  test('home renders lead, ticker, topic tabs, latest cards and 5 theme options', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/ai-news-daily/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#lead-title')).toBeVisible();
    await expect(page.locator('#lead-title')).not.toBeEmpty();
    await expect(page.locator('.topic-tab').first()).toBeVisible();
    expect(await page.locator('.topic-tab').count()).toBeGreaterThanOrEqual(5);
    expect(await page.locator('.latest-grid .story-card, .latest-list .story-row').count()).toBeGreaterThan(0);
    await expect(page.locator('#theme-select')).toBeVisible();
    const options = await page.locator('#theme-select option').evaluateAll((els) => els.map((el) => (el as HTMLOptionElement).value));
    expect(options).toEqual([...THEMES]);
    await expect(page.locator('.theme-picker-label')).toHaveText('Giao diện');
    await expect(page.locator('.theme-picker-label')).toBeVisible();

    // Theme combobox lives in a dedicated tools slot at the right end of the sticky topic bar,
    // not squeezed between the date and "Cập nhật" metadata in the utility bar.
    await expect(page.locator('.topicbar-tools #theme-select')).toBeVisible();
    await expect(page.locator('.topicbar-tools .theme-picker-label')).toBeVisible();
    await expect(page.locator('.utility-bar #theme-select')).toHaveCount(0);
    expect(await page.locator('.utility-bar .utility-inner > *').count()).toBe(2);
    const toolsBox = await page.locator('.topicbar-tools').boundingBox();
    const barBox = await page.locator('.topicbar').boundingBox();
    const topicInnerBox = await page.locator('.topicbar-inner').boundingBox();
    expect(toolsBox && barBox && topicInnerBox).toBeTruthy();
    expect(toolsBox!.x).toBeGreaterThanOrEqual(barBox!.x + barBox!.width - 1);
    expect(toolsBox!.x + toolsBox!.width).toBeLessThanOrEqual(topicInnerBox!.x + topicInnerBox!.width + 1);
    // Header is sticky and holds the combobox, so the picker stays reachable while scrolling.
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.topicbar-wrap')!).position)).toBe('sticky');

    await expect(page.locator('.masthead .brand-name')).toHaveText('AI Thời Đại');
    await expect(page.locator('.utility-updated')).not.toBeEmpty();
    expect(errors).toEqual([]);
  });

  test('topic tab filters, deep link reloads, back/forward restores views', async ({ page }) => {
    await page.goto('/ai-news-daily/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#lead-title');
    const secondTab = page.locator('.topic-tab').nth(1);
    const topicId = await secondTab.getAttribute('data-topic');
    const topicName = (await secondTab.evaluate((el) => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('.topic-count').forEach((n) => n.remove());
      return clone.textContent || '';
    })).trim();
    await secondTab.click();
    await expect(page).toHaveURL(new RegExp(`#/chu-de/${topicId}$`));
    await expect(page.locator('.topic-title')).toHaveText(topicName);
    await expect(page.locator('.topic-tab[aria-selected="true"]')).toHaveAttribute('data-topic', topicId!);

    // deep link reload keeps the topic view
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.topic-title')).toHaveText(topicName);
    await expect(page.locator('.topic-feature, .state')).not.toHaveCount(0);

    // open an article from the topic, then go back
    const featureLink = page.locator('.topic-feature a.read-more, .topic-feature a.feature-title, .topic-feature h2 a').first();
    if (await featureLink.count()) {
      await featureLink.click();
      await expect(page.locator('.article-title')).toBeVisible();
      await page.goBack();
      await expect(page.locator('.topic-title')).toHaveText(topicName);
    }
    await page.goBack();
    await expect(page.locator('#lead-title')).toBeVisible();
    await page.goForward();
    await expect(page.locator('.topic-title')).toHaveText(topicName);
  });

  test('article deep link renders body, subject illustration and quick brief hidden by default', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await openArticle(page, wired.id);

    await expect(page.locator('.article-title')).toHaveText(wired.title);
    const bodyText = await page.locator('.article-body').innerText();
    expect(bodyText.length).toBeGreaterThan(200);
    await expect(page.locator('.article-body p').first()).toBeVisible();

    // Subject-aware SVG illustration: loaded as image + SVG text carries the article's own subject label/chips
    const hero = page.locator('.article-hero img');
    await expect(hero).toBeVisible();
    const heroState = await hero.evaluate((img: HTMLImageElement) => ({ src: img.getAttribute('src') || '', w: img.naturalWidth }));
    expect(heroState.src).toBe(`assets/illustrations/${wired.id}.svg`);
    await expect.poll(() => hero.evaluate((img: HTMLImageElement) => img.naturalWidth), { timeout: 5000 }).toBeGreaterThan(0);
    const svg = decodeXml(fs.readFileSync(path.join(process.cwd(), SITE, 'assets', 'illustrations', `${wired.id}.svg`), 'utf8'));
    expect(svg).toContain('<svg');
    expect(svg).toContain(wired.illustration.label.toUpperCase());
    for (const kw of wired.illustration.keywords) expect(svg.toUpperCase()).toContain(kw.toUpperCase());
    expect(svg).toMatch(/TRỌNG TÂM · /);

    // Quick brief — hidden by default
    const toggle = page.locator('#quick-brief-toggle');
    const panel = page.locator('#quick-brief-panel');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAttribute('aria-controls', 'quick-brief-panel');
    await expect(toggle.locator('.quick-brief-toggle-text')).toHaveText('Hiện tóm tắt');
    await expect(panel).toBeHidden();
    const briefItems = await panel.locator('li').count();
    expect(briefItems).toBeGreaterThanOrEqual(1);
    expect((await panel.locator('.quick-brief-lead').innerText()).length).toBeGreaterThan(20);

    // Click → visible
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(panel).toBeVisible();
    await expect(toggle.locator('.quick-brief-toggle-text')).toHaveText('Ẩn tóm tắt');
    const expandedHeight = await panel.evaluate((el) => el.getBoundingClientRect().height);
    expect(expandedHeight).toBeGreaterThan(40);

    // Click again → hidden
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toBeHidden();
    await expect(toggle.locator('.quick-brief-toggle-text')).toHaveText('Hiện tóm tắt');

    // Keyboard: Tab focus + Enter opens, Enter closes
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(panel).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Enter');
    await expect(panel).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('raw archive: homepage lists untranslated stories after the home grid, filters by language, paginates and opens an original-language article', async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const raw = (manifest as any).rawArticles as any[];
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/ai-news-daily/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#raw-section');

    // Section sits after .home-body (full width) and announces the raw archive honestly.
    expect(await page.evaluate(() => Boolean(document.querySelector('.home-body + .raw-section')))).toBe(true);
    await expect(page.locator('#raw-count')).toContainText(`${raw.length} bài chưa dịch`);
    await expect(page.locator('.raw-section .raw-eyebrow')).toContainText('90 ngày');
    await expect(page.locator('.raw-card')).toHaveCount(12);
    await expect(page.locator('.raw-card .raw-pill').first()).toHaveText('Chưa dịch');
    const firstCardLang = await page.locator('.raw-card').first().getAttribute('data-raw-lang');
    expect(['en', 'ja', 'ko', 'zh', 'de', 'es']).toContain(firstCardLang!);
    await expect(page.locator('.raw-card .raw-title').first()).toHaveAttribute('dir', 'auto');
    await expect(page.locator('.raw-card .raw-title').first()).toHaveAttribute('lang', firstCardLang!);

    // Language chips: "Tất cả" equals the archive size, per-language counts add up to it.
    const chips = await page.locator('.raw-chip').evaluateAll((els) => els.map((el) => ({
      id: (el as HTMLElement).dataset.rawLang,
      n: Number(el.querySelector('.raw-chip-count')?.textContent || 0),
    })));
    expect(chips[0].id).toBe('all');
    expect(chips[0].n).toBe(raw.length);
    expect(chips.slice(1).reduce((sum, c) => sum + c.n, 0)).toBe(raw.length);
    const jaChip = page.locator('.raw-chip[data-raw-lang="ja"]');
    await jaChip.click();
    await expect(jaChip).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.raw-chip[data-raw-lang="all"]')).toHaveAttribute('aria-pressed', 'false');
    const jaCount = raw.filter((a) => a.lang === 'ja').length;
    await expect(page.locator('#raw-progress')).toHaveText(`Đang hiển thị ${Math.min(12, jaCount)}/${jaCount} bài`);
    const langsShown = await page.locator('.raw-card').evaluateAll((els) => [...new Set(els.map((el) => (el as HTMLElement).dataset.rawLang))]);
    expect(langsShown).toEqual(['ja']);
    await page.locator('.raw-chip[data-raw-lang="all"]').click();
    await expect(page.locator('#raw-progress')).toHaveText(`Đang hiển thị 12/${raw.length} bài`);

    // Pagination: "Xem thêm" adds 12 cards at a time, DOM stays light (never 700+ nodes).
    await page.locator('#raw-more').click();
    await expect(page.locator('.raw-card')).toHaveCount(24);
    await expect(page.locator('#raw-progress')).toHaveText(`Đang hiển thị 24/${raw.length} bài`);

    // Open the first raw card → untranslated article view in the source language.
    const firstId = await page.locator('.raw-card').first().getAttribute('data-raw-id');
    const rawSummary = raw.find((a) => a.id === firstId)!;
    await page.locator('.raw-card .raw-title a').first().click();
    await page.waitForSelector('.raw-article .article-title');
    await expect(page.locator('[data-raw-article] .article-title')).toHaveText(rawSummary.title);
    await expect(page.locator('.raw-article .article-title')).toHaveAttribute('lang', rawSummary.lang);
    await expect(page.locator('.raw-article .article-title')).toHaveAttribute('dir', 'auto');
    await expect(page.locator('.raw-article .raw-notice-title')).toHaveText('Bài gốc chưa dịch');
    await expect(page.locator('.raw-article .raw-pill').first()).toHaveText('Chưa dịch');
    if (rawSummary.contentSource === 'none') {
      await expect(page.locator('.raw-article .raw-empty')).toBeVisible();
      await expect(page.locator('.raw-article .raw-body')).toHaveCount(0);
    } else {
      const body = page.locator('.raw-article .raw-body');
      await expect(body).toBeVisible();
      await expect(body).toHaveAttribute('lang', rawSummary.lang);
      await expect(body).toHaveAttribute('dir', 'auto');
      expect((await body.innerText()).trim().length).toBeGreaterThan(20);
    }
    // Raw stories never offer the Vietnamese quick brief / generated hero / "→ VI" label.
    await expect(page.locator('#quick-brief-toggle')).toHaveCount(0);
    await expect(page.locator('.quick-brief')).toHaveCount(0);
    await expect(page.locator('.article-hero')).toHaveCount(0);
    await expect(page.locator('.raw-article .article-origin')).not.toContainText('→ VI');
    await expect(page.locator('.raw-article .about-title')).toHaveText('Thông tin bài gốc');
    await expect(page.locator('.raw-article .about-box')).toContainText('Chưa dịch');
    const noticeCta = page.locator('.raw-article .raw-notice-cta');
    await expect(noticeCta).toHaveAttribute('href', rawSummary.originalUrl);
    await expect(noticeCta).toHaveAttribute('target', '_blank');
    await expect(noticeCta).toContainText('Đọc bài gốc');
    // "Đọc tiếp" / related lists only surface translated stories.
    const translatedIds = new Set(manifest.articles.map((a: any) => a.id));
    const sideHrefs = await page.locator('.raw-article .related-side-title').evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).getAttribute('href') || ''));
    expect(sideHrefs.length).toBeGreaterThan(0);
    for (const href of sideHrefs) expect(translatedIds.has(decodeURIComponent(href.replace('#/bai/', '')))).toBe(true);
    expect(await overflowX(page)).toBeLessThanOrEqual(2);
    await page.locator('.raw-article .article-end a[href="#/"]').click();
    await expect(page.locator('#raw-section')).toBeVisible();

    // Mobile: raw section collapses to a single column with no horizontal overflow.
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/ai-news-daily/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#raw-section');
    expect(await overflowX(page)).toBeLessThanOrEqual(2);
    expect(await page.locator('.raw-grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length)).toBe(1);
    await page.goto(`/ai-news-daily/#/bai/${rawSummary.id}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.raw-article .raw-notice');
    expect(await overflowX(page)).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});

test.describe('AI Thời Đại — theme combobox', () => {
  // Each Playwright test gets a fresh browser context, so localStorage starts empty.
  test('each theme changes layout, colours and fonts; choice persists and fonts load only when used', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/ai-news-daily/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#lead-title');

    const snapshot = () => page.evaluate(() => {
      const pick = (sel: string, props: string[]) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const cs = getComputedStyle(el);
        const out: Record<string, string> = {};
        for (const p of props) out[p] = cs.getPropertyValue(p);
        return out;
      };
      return {
        theme: document.documentElement.getAttribute('data-theme'),
        stored: (() => { try { return localStorage.getItem('ai-news-daily:theme'); } catch { return null; } })(),
        select: (document.getElementById('theme-select') as HTMLSelectElement | null)?.value,
        fonts: [...document.querySelectorAll('link#theme-fonts')].map((l) => l.getAttribute('href') || ''),
        metaColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
        paper: getComputedStyle(document.documentElement).getPropertyValue('--paper').trim(),
        bodyBg: getComputedStyle(document.body).backgroundColor,
        leadGrid: pick('.lead-grid', ['grid-template-columns']),
        leadMain: pick('.lead-main', ['text-align', 'display']),
        leadMedia: pick('.lead-media', ['aspect-ratio', 'border-radius']),
        leadTitle: pick('.lead-title', ['font-family', 'color']),
        sideList: pick('.side-list', ['display', 'grid-template-columns']),
        sideThumb: pick('.side-list .side-thumb', ['display']),
        homeBody: pick('.home-body', ['grid-template-columns', 'grid-template-areas']),
        homeSide: pick('.home-side', ['display', 'grid-template-columns', 'position']),
        latestGrid: pick('.latest-grid', ['grid-template-columns']),
        card: pick('.story-card', ['border-radius', 'border-top-width', 'background-color', 'background-image']),
        cardMedia: pick('.story-card .card-media', ['display', 'border-radius']),
        rowMedia: pick('.story-row .row-media', ['display']),
        panel: pick('.panel', ['border-radius', 'border-top-width', 'background-color', 'background-image']),
        tab: pick('.topic-tab[aria-selected="true"]', ['background-color', 'border-radius']),
      };
    });

    // 1. Broadsheet (default): no extra font request, paper palette, 2-col lead, sticky right sidebar
    const broad = await snapshot();
    expect(broad!.theme).toBe('broadsheet');
    expect(broad!.select).toBe('broadsheet');
    expect(broad!.fonts).toEqual([]);
    expect(broad!.paper.toLowerCase()).toBe('#f4efe5');
    expect(broad!.leadGrid!['grid-template-columns'].split(' ').length).toBeGreaterThanOrEqual(2);
    expect(broad!.cardMedia!['display']).not.toBe('none');

    // 2. Midnight: dark paper, Playfair Display, single-column lead, 3-col side cards, 3-col home-side grid
    await page.selectOption('#theme-select', 'midnight');
    const midnight = await snapshot();
    expect(midnight!.theme).toBe('midnight');
    expect(midnight!.stored).toBe('midnight');
    expect(midnight!.metaColor.toLowerCase()).toBe('#0d1424');
    expect(midnight!.fonts).toHaveLength(1);
    expect(midnight!.fonts[0]).toContain('Playfair+Display');
    expect(midnight!.paper.toLowerCase()).toBe('#0d1424');
    expect(midnight!.bodyBg).not.toBe(broad!.bodyBg);
    expect(midnight!.leadTitle!['font-family']).toContain('Playfair Display');
    expect(midnight!.leadGrid!['grid-template-columns'].split(' ')).toHaveLength(1);
    expect(midnight!.sideList!['display']).toBe('grid');
    expect(midnight!.sideList!['grid-template-columns'].split(' ')).toHaveLength(3);
    expect(midnight!.homeBody!['grid-template-columns'].split(' ')).toHaveLength(1);
    expect(midnight!.homeSide!['display']).toBe('grid');
    expect(midnight!.homeSide!['position']).toBe('static');
    expect(midnight!.card!['border-radius']).not.toBe('0px');
    expect(parseFloat(midnight!.card!['border-top-width'])).toBeGreaterThan(0);
    expect(midnight!.panel!['background-color']).not.toBe('rgba(0, 0, 0, 0)');

    // 3. Magazine: warm white + indigo, Fraunces, 2-col mosaic side list, editorial cards with topic-coloured top border
    await page.selectOption('#theme-select', 'magazine');
    const mag = await snapshot();
    expect(mag!.theme).toBe('magazine');
    expect(mag!.fonts).toHaveLength(1);
    expect(mag!.fonts[0]).toContain('Fraunces');
    expect(mag!.fonts[0]).not.toContain('Playfair');
    expect(mag!.paper.toLowerCase()).toBe('#faf7f2');
    expect(mag!.leadTitle!['font-family']).toContain('Fraunces');
    expect(mag!.leadGrid!['grid-template-columns'].split(' ')).toHaveLength(1);
    expect(mag!.sideList!['display']).toBe('grid');
    expect(mag!.sideList!['grid-template-columns'].split(' ')).toHaveLength(2);
    // Technology Journal geometry: editorial 4px radius while keeping the 3px topic-coloured top border
    expect(mag!.card!['border-radius']).toBe('4px');
    expect(parseFloat(mag!.card!['border-top-width'])).toBe(3);
    expect(mag!.card!['background-color']).not.toBe(midnight!.card!['background-color']);
    expect(mag!.tab!['border-radius']).toBe('4px');

    // 4. Terminal: blueprint grid, Space Grotesk, sidebar LEFT via grid-areas, text-first cards without media
    await page.selectOption('#theme-select', 'terminal');
    const term = await snapshot();
    expect(term!.theme).toBe('terminal');
    expect(term!.fonts).toHaveLength(1);
    expect(term!.fonts[0]).toContain('Space+Grotesk');
    expect(term!.paper.toLowerCase()).toBe('#eef1f5');
    expect(term!.leadTitle!['font-family']).toContain('Space Grotesk');
    expect(term!.homeBody!['grid-template-areas']).toContain('side main');
    expect(term!.homeBody!['grid-template-columns'].trim().split(/\s+/)).toHaveLength(2);
    expect(term!.homeSide!['position']).toBe('sticky');
    expect(term!.cardMedia!['display']).toBe('none');
    expect(term!.rowMedia!['display']).toBe('none');
    // Technology Journal geometry: crisp 0–2px editorial corners (flat, no shadow)
    expect(term!.card!['border-radius']).toBe('2px');
    expect(term!.panel!['border-radius']).toBe('2px');
    // sidebar is visually on the left of the main column
    const boxes = await page.evaluate(() => {
      const side = document.querySelector('.home-side')!.getBoundingClientRect();
      const main = document.querySelector('.home-main')!.getBoundingClientRect();
      return { sideLeft: side.left, sideRight: side.right, mainLeft: main.left };
    });
    expect(boxes.sideRight).toBeLessThanOrEqual(boxes.mainLeft + 1);
    expect(boxes.sideLeft).toBeLessThan(boxes.mainLeft);

    // 5. Cosmos — "Huyền bí · Vũ trụ": deep-space palette, Cormorant Garamond + Manrope,
    // centered portal lead, text-only numbered constellation cards, 4-up card grid, flat dark panels
    await page.selectOption('#theme-select', 'cosmos');
    const cosmos = await snapshot();
    expect(cosmos!.theme).toBe('cosmos');
    expect(cosmos!.stored).toBe('cosmos');
    expect(cosmos!.metaColor.toLowerCase()).toBe('#070b1a');
    expect(cosmos!.fonts).toHaveLength(1);
    expect(cosmos!.fonts[0]).toContain('Cormorant+Garamond');
    expect(cosmos!.fonts[0]).toContain('Manrope');
    expect(cosmos!.fonts[0]).not.toContain('Space+Grotesk');
    expect(cosmos!.paper.toLowerCase()).toBe('#070b1a');
    expect(cosmos!.bodyBg).not.toBe(midnight!.bodyBg);
    expect(cosmos!.leadTitle!['font-family']).toContain('Cormorant Garamond');
    expect(cosmos!.leadTitle!['color']).not.toBe(broad!.leadTitle!['color']);
    expect(cosmos!.leadGrid!['grid-template-columns'].split(' ')).toHaveLength(1);
    expect(cosmos!.leadMain!['text-align']).toBe('center');
    // Full 16:9 frame keeps the subject-aware illustration labels uncropped
    expect(cosmos!.leadMedia!['aspect-ratio']).toBe('16 / 9');
    expect(cosmos!.leadMedia!['border-radius']).toBe('4px');
    expect(cosmos!.sideList!['display']).toBe('grid');
    expect(cosmos!.sideList!['grid-template-columns'].split(' ')).toHaveLength(3);
    expect(cosmos!.sideThumb!['display']).toBe('none');
    expect(cosmos!.latestGrid!['grid-template-columns'].split(' ')).toHaveLength(4);
    expect(cosmos!.homeBody!['grid-template-columns'].split(' ')).toHaveLength(1);
    expect(cosmos!.homeSide!['display']).toBe('grid');
    expect(cosmos!.homeSide!['grid-template-columns'].split(' ')).toHaveLength(3);
    // Technology Journal: cosmos is flat and dark — 2px editorial geometry, no gradient glass
    expect(cosmos!.card!['border-radius']).toBe('2px');
    expect(cosmos!.card!['background-image']).toBe('none');
    expect(cosmos!.card!['background-color']).not.toBe(midnight!.card!['background-color']);
    expect(cosmos!.panel!['border-radius']).toBe('2px');
    expect(cosmos!.panel!['background-image']).toBe('none');

    // 6. Persistence after reload: cosmos stays, single fonts link, select in sync
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#lead-title');
    const afterReload = await snapshot();
    expect(afterReload!.theme).toBe('cosmos');
    expect(afterReload!.select).toBe('cosmos');
    expect(afterReload!.fonts).toHaveLength(1);
    expect(afterReload!.fonts[0]).toContain('Cormorant+Garamond');
    expect(afterReload!.fonts[0]).toContain('Manrope');

    // 7. Switching back to broadsheet drops the extra font request + storage entry updates
    await page.selectOption('#theme-select', 'broadsheet');
    const back = await snapshot();
    expect(back!.theme).toBe('broadsheet');
    expect(back!.stored).toBe('broadsheet');
    expect(back!.fonts).toEqual([]);
    expect(back!.paper.toLowerCase()).toBe('#f4efe5');
  });

  test('theme choice is applied on deep-linked article view and persists there', async ({ page }) => {
    await page.addInitScript(() => { try { window.localStorage.setItem('ai-news-daily:theme', 'magazine'); } catch { /* ignore */ } });
    await page.setViewportSize({ width: 1280, height: 900 });
    await openArticle(page, wired.id);
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('magazine');
    expect(await page.evaluate(() => (document.getElementById('theme-select') as HTMLSelectElement).value)).toBe('magazine');
    const styles = await page.evaluate(() => {
      const body = getComputedStyle(document.querySelector('.article-body')!);
      const title = getComputedStyle(document.querySelector('.article-title')!);
      const side = getComputedStyle(document.querySelector('.article-side')!);
      const brief = getComputedStyle(document.querySelector('.quick-brief')!);
      return {
        bodyFont: body.fontFamily,
        titleFont: title.fontFamily,
        sidePosition: side.position,
        sideDisplay: side.display,
        briefRadius: brief.borderRadius,
        briefLeftWidth: brief.borderLeftWidth,
      };
    });
    expect(styles.bodyFont).toContain('Plus Jakarta Sans');
    expect(styles.titleFont).toContain('Fraunces');
    expect(styles.sidePosition).toBe('static');
    expect(styles.sideDisplay).toBe('grid');
    expect(styles.briefRadius).toBe('4px');
    expect(styles.briefLeftWidth).toBe('3px');

    // switch theme on article view → updates immediately and survives navigation back to home
    await page.selectOption('#theme-select', 'terminal');
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.article-body')!).fontFamily)).toContain('Space Grotesk');

    // Cosmos on the article view: centered head, Cormorant body + title, static 2-col side below, flat brief
    await page.selectOption('#theme-select', 'cosmos');
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.article-body')!).fontFamily)).toContain('Cormorant Garamond');
    const cosmicArticle = await page.evaluate(() => {
      const head = getComputedStyle(document.querySelector('.article-head')!);
      const side = getComputedStyle(document.querySelector('.article-side')!);
      const brief = getComputedStyle(document.querySelector('.quick-brief')!);
      return {
        titleFont: getComputedStyle(document.querySelector('.article-title')!).fontFamily,
        headAlign: head.textAlign,
        sidePosition: side.position,
        sideDisplay: side.display,
        sideCols: side.gridTemplateColumns.trim().split(/\s+/).length,
        briefRadius: brief.borderRadius,
        briefLeftWidth: brief.borderLeftWidth,
      };
    });
    expect(cosmicArticle.titleFont).toContain('Cormorant Garamond');
    expect(cosmicArticle.headAlign).toBe('center');
    expect(cosmicArticle.sidePosition).toBe('static');
    expect(cosmicArticle.sideDisplay).toBe('grid');
    expect(cosmicArticle.sideCols).toBe(2);
    expect(cosmicArticle.briefRadius).toBe('2px');
    expect(cosmicArticle.briefLeftWidth).toBe('3px');

    await page.locator('.article-crumb a, .article-head a[href="#/"]').first().click();
    await expect(page.locator('#lead-title')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('cosmos');
  });
});

test.describe('AI Thời Đại — responsive across all themes', () => {
  test('no horizontal overflow (>2px) at 375/768/1280 for every theme; picker visible; quick brief toggles everywhere', async ({ page }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/ai-news-daily/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#lead-title');

    for (const theme of THEMES) {
      await page.selectOption('#theme-select', theme);
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/ai-news-daily/', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#lead-title');
        expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), `${theme}@${vp.name}`).toBe(theme);
        expect(await page.locator('#theme-select').evaluate((el) => (el as HTMLSelectElement).value)).toBe(theme);
        expect(await overflowX(page), `${theme}@${vp.name} home overflow`).toBeLessThanOrEqual(2);

        // Theme picker stays visible inside the viewport (and its label readable) on every size
        await expect(page.locator('.theme-picker-label'), `${theme}@${vp.name} label`).toBeVisible();
        const picker = await page.locator('#theme-select').boundingBox();
        expect(picker, `${theme}@${vp.name} picker box`).toBeTruthy();
        expect(picker!.x, `${theme}@${vp.name} picker left`).toBeGreaterThanOrEqual(0);
        expect(picker!.x + picker!.width, `${theme}@${vp.name} picker right`).toBeLessThanOrEqual(vp.width + 1);
        expect(picker!.width, `${theme}@${vp.name} picker usable width`).toBeGreaterThanOrEqual(110);
        const pickerRow = await page.evaluate(() => {
          const cur = document.querySelector('.topicbar-tools .theme-picker')!.getBoundingClientRect();
          const inner = document.querySelector('.topicbar-inner')!.getBoundingClientRect();
          const bar = document.querySelector('.topicbar')!.getBoundingClientRect();
          return { insideRow: cur.top >= inner.top - 1 && cur.bottom <= inner.bottom + 1, leftOfBarEnd: cur.left >= bar.right - 2 };
        });
        expect(pickerRow.insideRow, `${theme}@${vp.name} picker inside topic bar row`).toBe(true);
        expect(pickerRow.leftOfBarEnd, `${theme}@${vp.name} picker right of tabs`).toBe(true);

        // Utility bar is metadata only and stays compact (max 2 lines on mobile)
        const utilityInfo = await page.evaluate(() => {
          const bar = document.querySelector('.utility-bar')!.getBoundingClientRect();
          const inner = document.querySelector('.utility-inner')!;
          return { height: Math.round(bar.height), hasSelect: Boolean(document.querySelector('.utility-bar #theme-select')), lineHeight: parseFloat(getComputedStyle(inner).lineHeight) || 17 };
        });
        expect(utilityInfo.hasSelect, `${theme}@${vp.name} picker not in utility bar`).toBe(false);
        expect(utilityInfo.height, `${theme}@${vp.name} utility bar height`).toBeLessThanOrEqual(vp.width <= 680 ? 62 : 42);

        // topic view
        await page.locator('.topic-tab').nth(1).click();
        await page.waitForSelector('.topic-title');
        expect(await overflowX(page), `${theme}@${vp.name} topic overflow`).toBeLessThanOrEqual(2);

        // article view + quick brief open/close
        await openArticle(page, wired.id);
        expect(await overflowX(page), `${theme}@${vp.name} article overflow`).toBeLessThanOrEqual(2);
        await expect(page.locator('.article-hero img')).toBeVisible();
        const toggle = page.locator('#quick-brief-toggle');
        const panel = page.locator('#quick-brief-panel');
        await expect(panel).toBeHidden();
        await toggle.scrollIntoViewIfNeeded();
        await toggle.click();
        await expect(panel).toBeVisible();
        expect(await overflowX(page), `${theme}@${vp.name} article(brief open) overflow`).toBeLessThanOrEqual(2);
        await toggle.click();
        await expect(panel).toBeHidden();
      }
    }
    expect(errors).toEqual([]);
  });
});

test.describe('AI Thời Đại — data guarantees', () => {
  test('only free sources (28) remain; walled sources/articles are gone; every article has a subject illustration', () => {
    expect(manifest.stats.totalSources).toBe(28);
    expect(manifest.sources).toHaveLength(28);
    expect(manifest.articles.length).toBeGreaterThanOrEqual(9);

    const removedSources = ['lemonde', 'nikkei_xtech', 'toyokeizai', 'ilsole', 'numerama', 'decoder', 'theverge', 'mittr', 'corriere', 'sifted', 'arstechnica', 'aiera'];
    const sourceIds = manifest.sources.map((s: any) => s.id);
    for (const id of removedSources) expect(sourceIds, `walled source ${id} must be gone`).not.toContain(id);
    for (const source of manifest.sources) expect(source.mixedAccess, 'mixedAccess is internal only').toBeUndefined();
    const mixed = ['wired', 'elpais', 'heise', 'itmedia_ai', 'itmedia_news'];
    for (const id of mixed) expect(sourceIds, `mixed source ${id} stays (filtered per article)`).toContain(id);

    // edition metadata + state
    expect(manifest.edition.number).toBeGreaterThanOrEqual(1);
    expect(manifest.lastScanAt).toBeTruthy();
    expect(Object.keys(state.seen).length).toBeGreaterThanOrEqual(manifest.articles.length);

    for (const article of manifest.articles) {
      const jsonPath = path.join(process.cwd(), SITE, 'data', 'articles', `${article.id}.json`);
      expect(fs.existsSync(jsonPath), `${article.id}.json`).toBe(true);
      const full = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      // Legacy page-extracted stories are long; in-chat promotions can come from
      // short RSS bodies (teasers), so they only need a real translated paragraph.
      expect(full.bodyHtml.length, `${article.id} body size`).toBeGreaterThan(full.translation?.mode === 'chat' ? 40 : 400);
      expect(full.illustration?.label, `${article.id} illustration label`).toBeTruthy();
      expect(Array.isArray(full.illustration?.keywords)).toBe(true);
      const svgPath = path.join(process.cwd(), SITE, 'assets', 'illustrations', `${article.id}.svg`);
      expect(fs.existsSync(svgPath), `${article.id}.svg`).toBe(true);
      const svg = decodeXml(fs.readFileSync(svgPath, 'utf8'));
      expect(svg).toContain(full.illustration.label.toUpperCase());
      // The SVG's caption chip matches this article's own subject (not a generic/topic-only label)
      expect(svg).toMatch(/MINH HỌA TỰ ĐỘNG/);
      expect(svg).toMatch(/TRỌNG TÂM · /);
    }
    expect(manifest.articles.map((a: any) => a.illustration.scene).filter(Boolean).length).toBe(manifest.articles.length);
    expect(new Set(manifest.articles.map((a: any) => a.illustration.scene)).size, 'illustrations vary by subject').toBeGreaterThanOrEqual(4);

    // Raw untranslated archive (3-month backfill): every item is saved verbatim from the feed,
    // marked untranslated/pending (no translator engine), has no AI illustration and stays unseen
    // by the translated pipeline.
    const rawArticles = (manifest as any).rawArticles as any[];
    expect(Array.isArray(rawArticles), 'manifest.rawArticles array').toBe(true);
    const errorArticles = Array.isArray((manifest as any).errorArticles) ? (manifest as any).errorArticles as any[] : [];
    const errorCount = errorArticles.length;
    // The 3-month archive started at 756 raw stories (28 sources, 6 languages).
    // Translating in chat promotes stories from rawArticles into articles (they
    // leave the waiting list), stories whose full content cannot be obtained
    // move from the waiting list to the error list (manifest.errorArticles,
    // never translated) and later get runs append new stories (addedCount), so
    // the stable invariant is:
    //   rawArticles.length + raw.translatedCount + errorCount === raw.originalCount + raw.addedCount
    expect(manifest.raw?.untranslated).toBe(true);
    expect(manifest.raw?.windowDays).toBe(90);
    expect(manifest.raw?.originalCount, 'archive original size').toBe(756);
    expect(manifest.raw?.originalSources, 'archive original source count').toBe(28);
    expect(Number.isFinite(manifest.raw?.addedCount), 'stories appended by later get runs').toBe(true);
    expect(manifest.raw.addedCount).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(manifest.raw?.translatedCount), 'stories translated & removed from waiting list').toBe(true);
    const archiveTotal = manifest.raw.originalCount + manifest.raw.addedCount;
    expect(Array.isArray(manifest.raw?.originalSourceIds), 'archive original source ids').toBe(true);
    expect(manifest.raw.originalSourceIds.length).toBe(28);
    for (const s of manifest.sources) expect(manifest.raw.originalSourceIds, `archive covered ${s.id}`).toContain(s.id);
    for (const lang of ['en', 'de', 'es', 'ja', 'ko', 'zh']) expect(manifest.raw?.originalLanguages, `archive original language ${lang}`).toContain(lang);
    expect(manifest.raw?.errorCount ?? 0, 'raw.errorCount mirrors manifest.errorArticles').toBe(errorCount);
    expect(manifest.stats.errorArticles ?? 0, 'stats.errorArticles mirrors manifest.errorArticles').toBe(errorCount);
    expect(manifest.raw?.translatedCount, 'raw stories promoted by in-chat translation').toBe(archiveTotal - rawArticles.length - errorCount);
    expect(rawArticles.length, 'waiting list still has untranslated stories').toBeGreaterThan(0);
    expect(manifest.raw?.count).toBe(rawArticles.length);
    expect(manifest.stats.rawArticles).toBe(rawArticles.length);
    expect(manifest.stats.totalArticles).toBe(manifest.articles.length);
    expect(manifest.stats.totalItems).toBe(manifest.articles.length + rawArticles.length);
    expect(manifest.stats.totalItems).toBe(archiveTotal + 13 - errorCount);
    expect(Object.keys(state.seen).length).toBeGreaterThanOrEqual(manifest.articles.length + rawArticles.length + errorCount);

    const backfilledMs = new Date(manifest.raw?.backfilledAt).getTime();
    expect(Number.isNaN(backfilledMs), 'raw.backfilledAt timestamp').toBe(false);
    const rawIds = new Set<string>();
    const rawSourceIds = new Set<string>();
    const rawLangs = new Set<string>();
    for (const article of rawArticles) {
      expect(rawIds.has(article.id), `duplicate raw id ${article.id}`).toBe(false);
      rawIds.add(article.id);
      expect(article.untranslated, `${article.id} untranslated`).toBe(true);
      expect(article.translation?.status, `${article.id} translation pending`).toBe('pending');
      expect(article.translation?.engine, `${article.id} never machine-translated`).toBeNull();
      expect(article.title, `${article.id} title`).toBeTruthy();
      expect(article.originalUrl, `${article.id} originalUrl`).toMatch(/^https?:\/\//);
      expect(article.publishedAt, `${article.id} publishedAt`).toBeTruthy();
      expect(article.source?.id, `${article.id} source`).toBeTruthy();
      expect(article.region, `${article.id} region`).toBeTruthy();
      expect(article.lang, `${article.id} lang`).toBeTruthy();
      rawSourceIds.add(article.source.id);
      rawLangs.add(article.lang);
      expect(removedSources, `${article.id} walled source ${article.source.id}`).not.toContain(article.source.id);
      const ageDays = (backfilledMs - new Date(article.publishedAt).getTime()) / 86400000;
      expect(ageDays, `${article.id} inside 90-day window (+fetch margin)`).toBeLessThanOrEqual(95);
      expect(ageDays, `${article.id} not in the future`).toBeGreaterThanOrEqual(-1);
      // every raw summary points at a real untranslated JSON file
      const jsonPath = path.join(process.cwd(), SITE, 'data', 'articles', `${article.id}.json`);
      expect(fs.existsSync(jsonPath), `${article.id}.json exists`).toBe(true);
      const full = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      expect(full.untranslated, `${article.id} JSON untranslated`).toBe(true);
      expect(full.translation?.status, `${article.id} JSON translation pending`).toBe('pending');
      expect(full.translation?.engine, `${article.id} JSON engine null`).toBeNull();
      expect(full.title, `${article.id} JSON title`).toBe(article.title);
      expect(full.originalUrl, `${article.id} JSON url`).toBe(article.originalUrl);
      expect(typeof full.bodyHtml, `${article.id} JSON bodyHtml`).toBe('string');
      expect(full.illustration, `${article.id} raw has no generated illustration`).toBeUndefined();
      expect(full.extraction?.localImages ?? 0, `${article.id} no local image copies`).toBe(0);
      expect(fs.existsSync(path.join(process.cwd(), SITE, 'assets', 'illustrations', `${article.id}.svg`)), `${article.id} no illustration SVG`).toBe(false);
      if (article.contentSource === 'feed' || article.contentSource === 'page') expect(full.bodyHtml.length, `${article.id} feed/page body content`).toBeGreaterThan(60);
      else if (article.contentSource === 'summary') {
        expect(full.bodyHtml.length, `${article.id} summary body content`).toBeGreaterThan(8);
        expect(full.bodyHtml, `${article.id} summary body fallback`).toContain('<p>');
      } else {
        expect(full.bodyHtml, `${article.id} no content`).toBe('');
      }
    }
    expect(manifest.raw?.sources, 'raw.sources mirrors remaining raw list').toBe(rawSourceIds.size);
    expect(manifest.raw?.languages).toEqual([...rawLangs].sort());
    expect(manifest.raw?.regions).toEqual([...new Set(rawArticles.map((a: any) => a.region))].sort());
    expect(rawIds.size).toBe(rawArticles.length);
    for (const a of manifest.articles) expect(rawIds.has(a.id), 'translated and raw ids are disjoint').toBe(false);
    const rawSeen = Object.values(state.seen).filter((v: any) => v.status === 'raw') as any[];
    expect(rawSeen.length, 'state.seen marks raw stories with status raw').toBe(rawArticles.length);
    for (const entry of rawSeen) expect(entry.untranslated, `${entry.articleId} seen untranslated`).toBe(true);

    // Error list: stories whose full content could not be obtained are NOT
    // translated — they leave the waiting list, keep untranslated JSON + reason
    // and stay in state.seen with status 'error' for a later retry.
    for (const entry of errorArticles) {
      expect(entry.status, `${entry.id} error status`).toBe('error');
      expect(entry.error?.stage, `${entry.id} error stage`).toBe('fetch-full');
      expect(entry.error?.reason, `${entry.id} error reason`).toBeTruthy();
      expect(entry.error?.lastAttemptAt, `${entry.id} error timestamp`).toBeTruthy();
      expect(entry.error?.attempts, `${entry.id} error attempts`).toBeGreaterThanOrEqual(1);
      expect(rawIds.has(entry.id), `${entry.id} not in waiting list`).toBe(false);
      expect(manifest.articles.some((a: any) => a.id === entry.id), `${entry.id} never translated`).toBe(false);
      const jsonPath = path.join(process.cwd(), SITE, 'data', 'articles', `${entry.id}.json`);
      expect(fs.existsSync(jsonPath), `${entry.id}.json exists`).toBe(true);
      const full = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      expect(full.untranslated, `${entry.id} JSON still untranslated`).toBe(true);
      expect(full.translation?.status, `${entry.id} JSON translation pending`).toBe('pending');
      expect(full.fetchError?.reason, `${entry.id} JSON fetchError reason`).toBeTruthy();
    }
    const errorSeen = Object.values(state.seen).filter((v: any) => v.status === 'error') as any[];
    expect(errorSeen.length, 'state.seen records error-list stories with status error').toBe(errorCount);
    for (const entry of errorSeen) {
      expect(entry.untranslated, `${entry.articleId} error seen untranslated`).toBe(true);
      expect(Array.isArray(errorArticles) && errorArticles.some((e: any) => e.id === entry.articleId), `${entry.articleId} in errorArticles`).toBe(true);
    }

    // In-chat translation batches: a promoted raw story keeps its id, becomes a
    // normal translated article (subject SVG, engine/batch recorded), leaves the
    // raw archive and flips its state.seen entry raw → published.
    const chatTranslated = manifest.articles.filter((a: any) => a.translation?.mode === 'chat');
    const legacyTranslated = manifest.articles.filter((a: any) => a.translation?.mode !== 'chat');
    expect(legacyTranslated.length, '13 legacy Google-translated stories untouched').toBe(13);
    expect(chatTranslated.length, 'in-chat translated stories present').toBe(manifest.raw?.translatedCount);
    expect(chatTranslated.length).toBeGreaterThanOrEqual(1);
    const promotedSeen = Object.values(state.seen).filter((v: any) => v.promotedBatch || v.promotedAt) as any[];
    expect(promotedSeen.length).toBe(chatTranslated.length);
    for (const entry of promotedSeen) {
      expect(entry.status).toBe('published');
      expect(entry.untranslated).toBeUndefined();
      expect(chatTranslated.some((a: any) => a.id === entry.articleId)).toBe(true);
      expect(rawIds.has(entry.articleId)).toBe(false);
    }
    for (const summary of chatTranslated) {
      const full = JSON.parse(fs.readFileSync(path.join(process.cwd(), SITE, 'data', 'articles', `${summary.id}.json`), 'utf8'));
      expect(full.untranslated, `${summary.id} promoted JSON no longer raw`).toBeUndefined();
      expect(full.translation?.mode).toBe('chat');
      expect(full.translation?.engine, `${summary.id} engine recorded`).toBeTruthy();
      expect(full.translation?.batch, `${summary.id} batch recorded`).toBeTruthy();
      expect(full.translation?.sourceLang).toBe(full.source.lang);
      expect(full.originalUrl, `${summary.id} original link kept`).toMatch(/^https?:\/\//);
      expect(full.region || full.source.region).toBeTruthy();
      expect(full.lang || full.source.lang).toBeTruthy();
      expect(full.illustration?.scene, `${summary.id} illustration subject`).toBeTruthy();
    }

    // removed paywalled articles never listed or published
    for (const removedId of ['decoder-5d28b4e8', 'numerama-b86724d2', 'nikkei_xtech-0a1a7333']) {
      expect(manifest.articles.some((a: any) => a.id === removedId)).toBe(false);
      expect(rawArticles.some((a: any) => a.id === removedId)).toBe(false);
      expect(fs.existsSync(path.join(process.cwd(), SITE, 'data', 'articles', `${removedId}.json`))).toBe(false);
      expect(fs.existsSync(path.join(process.cwd(), SITE, 'assets', 'illustrations', `${removedId}.svg`))).toBe(false);
    }
    const publishedSeen = Object.values(state.seen).filter((v: any) => v.status === 'published') as any[];
    for (const entry of publishedSeen) {
      expect(['lemonde', 'numerama', 'decoder', 'nikkei_xtech'], `walled source ${entry.sourceId} must not be published`).not.toContain(entry.sourceId);
    }
  });
});
