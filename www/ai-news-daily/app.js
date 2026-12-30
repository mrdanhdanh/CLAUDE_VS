/* AI Thời Đại — hash-routed editorial client (no dependencies). */
(() => {
  'use strict';

  const SITE_NAME = 'AI Thời Đại';
  const MANIFEST_URL = 'data/manifest.json';
  const VN_TZ = 'Asia/Ho_Chi_Minh';
  const PAGE_SIZE = 4;
  const RAW_PAGE_SIZE = 12;
  const SCAN_CMD = 'npm run news:daily';
  const THEME_KEY = 'ai-news-daily:theme';
  const THEMES = {
    broadsheet: { id: 'broadsheet', label: 'Broadsheet · Báo giấy', color: '#F4EFE5', fonts: '' },
    midnight: {
      id: 'midnight',
      label: 'Đèn đêm · Tối',
      color: '#0D1424',
      fonts: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;0,800;1,500;1,600&display=swap',
    },
    magazine: {
      id: 'magazine',
      label: 'Tạp chí · Hiện đại',
      color: '#FAF7F2',
      fonts: 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;0,9..144,800;1,9..144,500;1,9..144,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap',
    },
    terminal: {
      id: 'terminal',
      label: 'Kỹ thuật · Tối giản',
      color: '#EEF1F5',
      fonts: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap',
    },
    cosmos: {
      id: 'cosmos',
      label: 'Huyền bí · Vũ trụ',
      color: '#070B1A',
      fonts: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=Manrope:wght@400;500;600;700&display=swap',
    },
  };
  const DEFAULT_THEME = 'broadsheet';

  const LANG_BADGES = {
    en: 'EN', de: 'DE', fr: 'FR', es: 'ES', it: 'IT', ja: '日本語', ko: '한국어', zh: '中文', vi: 'VI',
  };
  const LANG_LABELS = {
    en: 'tiếng Anh', de: 'tiếng Đức', fr: 'tiếng Pháp', es: 'tiếng Tây Ban Nha', it: 'tiếng Ý',
    ja: 'tiếng Nhật', ko: 'tiếng Hàn', zh: 'tiếng Trung', vi: 'tiếng Việt',
  };
  const LANG_ATTRS = {
    en: 'en', de: 'de', fr: 'fr', es: 'es', it: 'it', ja: 'ja', ko: 'ko', zh: 'zh-CN', vi: 'vi',
  };

  const DEFAULT_CATEGORIES = [
    { id: 'models', name: 'Mô hình & Nghiên cứu', short: 'Mô hình', color: '#5B45C9', description: 'Mô hình ngôn ngữ, nghiên cứu, benchmark và những đột phá mới từ các phòng thí nghiệm.' },
    { id: 'products', name: 'Sản phẩm & Ứng dụng', short: 'Sản phẩm', color: '#0B7285', description: 'Ra mắt sản phẩm, tính năng mới, ứng dụng AI, robot và những công cụ đáng thử.' },
    { id: 'bigtech', name: 'Big Tech & Thị trường', short: 'Big Tech', color: '#A15C07', description: 'Đầu tư, thương vụ, chip, hạ tầng tính toán và cuộc đua giữa các gã khổng lồ công nghệ.' },
    { id: 'policy', name: 'Chính sách & An toàn', short: 'Chính sách', color: '#B3261E', description: 'Luật chơi, quản lý rủi ro, bản quyền, quyền riêng tư và an toàn AI trên toàn cầu.' },
    { id: 'society', name: 'Xã hội & Văn hoá', short: 'Xã hội', color: '#4A6B1F', description: 'AI đi vào công việc, giáo dục, y tế, nghệ thuật, truyền thông và đời sống hằng ngày.' },
  ];

  const REGION_FALLBACK = {
    us: { id: 'us', name: 'Mỹ & Toàn cầu', short: 'Mỹ', flag: 'US' },
    eu: { id: 'eu', name: 'Châu Âu', short: 'EU', flag: 'EU' },
    jp: { id: 'jp', name: 'Nhật Bản', short: 'Nhật', flag: 'JP' },
    kr: { id: 'kr', name: 'Hàn Quốc', short: 'Hàn', flag: 'KR' },
    cn: { id: 'cn', name: 'Trung Quốc', short: 'Trung', flag: 'CN' },
  };

  const ICON = {
    arrow: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    external: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6.5 3.5h6v6M12.5 3.5 6 10M11 9.5v3H3.5v-7h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.6V8l2.4 1.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pen: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M10.6 2.9l2.5 2.5-7.3 7.3-3.1.6.6-3.1 7.3-7.3zM9.4 4.1l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    globe: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2 8h12M8 2c1.8 1.8 2.6 3.8 2.6 6S9.8 12.2 8 14M8 2C6.2 3.8 5.4 5.8 5.4 8s.8 4.2 2.6 6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    chevron: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /* ---------- DOM + string helpers ---------- */

  const byId = (id) => document.getElementById(id);

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url, fallback = '#/') {
    const s = String(url || '').trim();
    if (!s) return fallback;
    if (/^(https?:|mailto:|#\/|data:image\/)/i.test(s)) return s;
    if (/^[a-z][a-z0-9+.-]*:/i.test(s) || s.startsWith('//')) return fallback;
    return s;
  }

  function truncate(text, max) {
    const s = String(text || '').trim();
    if (s.length <= max) return s;
    return s.slice(0, Math.max(0, max - 1)).replace(/[\s,.;:!?…-]+\S*$/, '') + '…';
  }

  function formatDate(iso, opts = {}) {
    const d = iso ? new Date(iso) : null;
    if (!d || Number.isNaN(d.getTime())) return '';
    const base = { timeZone: VN_TZ, day: '2-digit', month: '2-digit', year: 'numeric' };
    return new Intl.DateTimeFormat('vi-VN', { ...base, ...opts }).format(d);
  }

  function formatDateTime(iso) {
    return formatDate(iso, { hour: '2-digit', minute: '2-digit' });
  }

  function formatTimeOnly(iso) {
    return formatDate(iso, { hour: '2-digit', minute: '2-digit' });
  }

  function formatLongDate(iso) {
    const d = iso ? new Date(iso) : new Date();
    try {
      const raw = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: VN_TZ }).format(d);
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    } catch {
      return formatDate(d.toISOString());
    }
  }

  function relativeTime(iso) {
    const t = iso ? new Date(iso).getTime() : NaN;
    if (Number.isNaN(t)) return '';
    const mins = Math.round((Date.now() - t) / 60000);
    if (mins < 1) return 'vừa xong';
    if (mins < 60) return `${mins} phút trước`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.round(hours / 24);
    if (days < 7) return `${days} ngày trước`;
    return formatDate(iso);
  }

  function langBadge(lang) {
    return LANG_BADGES[lang] || String(lang || '').toUpperCase();
  }

  function langLabel(lang) {
    return LANG_LABELS[lang] || lang || '';
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  /* ---------- app state ---------- */

  const state = {
    manifest: null,
    loadError: null,
    cats: DEFAULT_CATEGORIES,
    catById: {},
    regionById: { ...REGION_FALLBACK },
    articleCache: new Map(),
    route: { name: 'home' },
    renderToken: 0,
    homeVisible: PAGE_SIZE,
    rawLang: 'all',
    rawVisible: RAW_PAGE_SIZE,
    topicLimits: {},
    lastAnnounce: '',
    theme: DEFAULT_THEME,
  };

  function setCategories(cats) {
    state.cats = cats && cats.length ? cats : DEFAULT_CATEGORIES;
    state.catById = {};
    for (const c of state.cats) state.catById[c.id] = c;
  }
  setCategories(DEFAULT_CATEGORIES);

  function catOf(id) {
    return state.catById[id] || { id, name: id || 'Khác', short: id || 'Khác', color: '#B3261E', description: '' };
  }

  function articles() {
    return state.manifest && Array.isArray(state.manifest.articles) ? state.manifest.articles : [];
  }

  function rawArticles() {
    return state.manifest && Array.isArray(state.manifest.rawArticles) ? state.manifest.rawArticles : [];
  }

  function allSavedArticles() {
    return [...articles(), ...rawArticles()];
  }

  function rawMeta() {
    const list = rawArticles();
    const meta = (state.manifest && state.manifest.raw) || {};
    return {
      count: list.length,
      windowDays: Number(meta.windowDays) || 90,
      backfilledAt: meta.backfilledAt || null,
      disclaimer: meta.disclaimer || 'Toàn bộ bài trong kho gốc được lưu nguyên văn, chưa qua dịch máy.',
    };
  }

  function articleLang(a) {
    return (a && (a.lang || (a.source && a.source.lang))) || 'en';
  }

  function latestUpdateIso(m) {
    const stamps = [m && m.lastScanAt, m && m.raw && m.raw.backfilledAt, m && m.generatedAt]
      .map((v) => (v ? new Date(v).getTime() : NaN))
      .filter((n) => !Number.isNaN(n));
    return stamps.length ? new Date(Math.max(...stamps)).toISOString() : null;
  }

  function countByCategory() {
    const counts = {};
    for (const a of articles()) counts[a.category] = (counts[a.category] || 0) + 1;
    return counts;
  }

  function relativeAsset(src) {
    return safeUrl(src, '');
  }

  function announce(message) {
    const el = byId('live-region');
    if (!el || !message || message === state.lastAnnounce) return;
    state.lastAnnounce = message;
    el.textContent = '';
    window.setTimeout(() => { el.textContent = message; }, 30);
  }

  function totalSources() {
    const m = state.manifest;
    if (!m) return 0;
    if (m.stats && Number(m.stats.totalSources)) return Number(m.stats.totalSources);
    return Array.isArray(m.sources) ? m.sources.length : 0;
  }

  /* ---------- themes ---------- */

  function normalizeTheme(id) {
    return Object.prototype.hasOwnProperty.call(THEMES, id) ? id : DEFAULT_THEME;
  }

  function ensureThemeFonts(theme) {
    const existing = byId('theme-fonts');
    if (!theme.fonts) {
      if (existing) existing.remove();
      return;
    }
    if (existing) {
      if (existing.getAttribute('href') !== theme.fonts) existing.setAttribute('href', theme.fonts);
      return;
    }
    const link = document.createElement('link');
    link.id = 'theme-fonts';
    link.rel = 'stylesheet';
    link.href = theme.fonts;
    document.head.appendChild(link);
  }

  function applyTheme(id, { persist = true, notify = false } = {}) {
    const theme = THEMES[normalizeTheme(id)];
    const root = document.documentElement;
    root.setAttribute('data-theme', theme.id);
    state.theme = theme.id;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.color);

    ensureThemeFonts(theme);

    const select = byId('theme-select');
    if (select && select.value !== theme.id) select.value = theme.id;

    if (persist) {
      try { window.localStorage.setItem(THEME_KEY, theme.id); } catch { /* storage may be unavailable */ }
    }
    if (notify) announce(`Đã chuyển giao diện: ${theme.label}.`);
    return theme.id;
  }

  function initTheme() {
    let saved = DEFAULT_THEME;
    try { saved = window.localStorage.getItem(THEME_KEY) || DEFAULT_THEME; } catch { /* ignore */ }
    applyTheme(saved, { persist: false });
  }

  /* ---------- shared fragments ---------- */

  const articleHref = (id) => `#/bai/${encodeURIComponent(id)}`;
  const topicHref = (id) => (id && id !== 'home' ? `#/chu-de/${encodeURIComponent(id)}` : '#/');

  function topicStyle(catId) {
    return `style="--topic-color:${esc(catOf(catId).color)}"`;
  }

  function kicker(a, extraClass = '') {
    const cat = catOf(a.category);
    return `<a class="kicker ${extraClass}" href="${topicHref(cat.id)}" ${topicStyle(cat.id)}>${esc(cat.name)}</a>`;
  }

  function regionCode(a) {
    const r = state.regionById[a.region] || { flag: String(a.region || '').toUpperCase(), name: a.region || '' };
    return `<span class="region-code" title="Khu vực: ${esc(r.name)}">${esc(r.flag)}</span>`;
  }

  function metaLine(a, extra = '') {
    const time = a.publishedAt
      ? `<time datetime="${esc(a.publishedAt)}" title="${esc(formatDateTime(a.publishedAt))}">${esc(relativeTime(a.publishedAt))}</time>`
      : '';
    return `<div class="meta ${extra}">
      <span><strong>${esc(a.source && a.source.name ? a.source.name : 'Nguồn')}</strong></span>
      ${regionCode(a)}
      ${time ? `<span class="meta-sep" aria-hidden="true">·</span>${time}` : ''}
      <span class="meta-sep" aria-hidden="true">·</span><span>${esc(a.readingMinutes || 1)} phút đọc</span>
    </div>`;
  }

  function mediaLink(a, cls, { eager = false, fb = '' } = {}) {
    const cat = catOf(a.category);
    const img = a.image || {};
    const src = relativeAsset(img.src);
    const fallbackText = fb || cat.short || SITE_NAME;
    if (!src) {
      return `<a class="${cls}" href="${articleHref(a.id)}" aria-label="Đọc bài: ${esc(a.title)}" ${topicStyle(cat.id)}><span class="img-fallback">${esc(fallbackText)}</span></a>`;
    }
    return `<a class="${cls}" href="${articleHref(a.id)}" tabindex="-1" aria-hidden="true" ${topicStyle(cat.id)}>
      <img src="${esc(src)}" alt="${esc(img.alt || a.title)}" width="1600" height="900" loading="${eager ? 'eager' : 'lazy'}" decoding="async" ${eager ? 'fetchpriority="high"' : ''} data-fb="${esc(fallbackText)}">
    </a>`;
  }

  function storyCard(a) {
    const cat = catOf(a.category);
    return `<article class="story-card" ${topicStyle(cat.id)}>
      ${mediaLink(a, 'card-media')}
      ${kicker(a)}
      <h3 class="card-title"><a href="${articleHref(a.id)}">${esc(a.title)}</a></h3>
      ${a.dek ? `<p class="card-dek">${esc(a.dek)}</p>` : ''}
      ${metaLine(a, 'card-meta')}
    </article>`;
  }

  function storyRow(a) {
    const cat = catOf(a.category);
    return `<article class="story-row" ${topicStyle(cat.id)}>
      ${mediaLink(a, 'row-media')}
      <div class="row-body">
        ${kicker(a)}
        <h3 class="row-title"><a href="${articleHref(a.id)}">${esc(a.title)}</a></h3>
        ${a.dek ? `<p class="row-dek">${esc(a.dek)}</p>` : ''}
        ${metaLine(a, 'row-meta')}
      </div>
    </article>`;
  }

  function notFoundState({ mark = '?', title, text, extra = '' }) {
    return `<section class="state" role="alert">
      <div class="state-mark" aria-hidden="true">${esc(mark)}</div>
      <h1 class="state-title">${esc(title)}</h1>
      <p class="state-text">${text}</p>
      ${extra}
      <div class="state-actions">
        <a class="btn btn-primary" href="#/">${ICON.arrow}Về trang nhất</a>
      </div>
    </section>`;
  }

  function topicChips(excludeId = '') {
    const counts = countByCategory();
    const items = state.cats
      .filter((c) => c.id !== excludeId)
      .map((c) => `<a class="topic-chip" href="${topicHref(c.id)}" ${topicStyle(c.id)}><span class="topic-dot" aria-hidden="true"></span>${esc(c.name)}${counts[c.id] ? ` (${counts[c.id]})` : ''}</a>`)
      .join('');
    return `<div class="topic-chips">${items}</div>`;
  }

  /* ---------- header & footer ---------- */

  function updateHeader() {
    const m = state.manifest;
    if (!m) return;
    const lastScan = m.lastScanAt || m.generatedAt;
    const updatedAt = latestUpdateIso(m) || lastScan;
    const dateEl = byId('utility-date');
    if (dateEl) dateEl.textContent = formatLongDate(updatedAt);

    const updEl = byId('utility-updated');
    if (updEl) updEl.textContent = updatedAt ? `Cập nhật ${formatDateTime(updatedAt)} GMT+7` : 'Chưa có lần quét nào';

    const chipsEl = byId('lang-chips');
    if (chipsEl) {
      const langs = (m.stats && Array.isArray(m.stats.languages) && m.stats.languages.length)
        ? m.stats.languages
        : [...new Set((m.sources || []).map((s) => s.lang))];
      chipsEl.innerHTML = langs
        .map((l) => `<li lang="${esc(LANG_ATTRS[l] || l)}" title="Dịch từ ${esc(langLabel(l))}">${esc(langBadge(l))}</li>`)
        .join('');
    }

    const edition = m.edition || {};
    const editionEl = byId('mast-edition');
    if (editionEl) {
      const num = `SỐ ${pad2(edition.number || 1)}`;
      editionEl.textContent = `${num} · ${formatDate(lastScan)}`;
      editionEl.title = `Ấn phẩm số ${edition.number || 1}`;
    }

    const actionEl = byId('mast-action');
    if (actionEl) {
      const total = articles().length;
      const rawTotal = rawArticles().length;
      const breakdown = rawTotal ? `${total} bài dịch · ${rawTotal} bài gốc` : `${total} bài`;
      actionEl.innerHTML = `<div class="mast-note">Ấn phẩm số ${pad2(edition.number || 1)}<span>${breakdown} · ${totalSources()} nguồn quốc tế</span></div>`;
    }

    const counts = countByCategory();
    document.querySelectorAll('.topic-count').forEach((el) => {
      const n = counts[el.dataset.count] || 0;
      el.textContent = n ? String(n) : '';
      el.setAttribute('aria-label', `${n} bài`);
    });

    const footerMeta = byId('footer-meta');
    if (footerMeta) {
      footerMeta.textContent = `${SITE_NAME} · Ấn phẩm số ${pad2(edition.number || 1)} · ${formatDate(lastScan)}`;
    }
  }

  function updateFooterSources() {
    const wrap = byId('footer-sources');
    const m = state.manifest;
    if (!wrap || !m) return;
    const regions = (m.regions && m.regions.length ? m.regions : Object.values(REGION_FALLBACK));
    const sources = Array.isArray(m.sources) ? m.sources : [];
    wrap.innerHTML = regions
      .map((r) => {
        const list = sources.filter((s) => s.region === r.id);
        if (!list.length) return '';
        return `<div class="footer-region">
          <h3 class="footer-region-title"><span class="region-code">${esc(r.flag)}</span>${esc(r.name)} <span class="footer-source-lang">${list.length}</span></h3>
          <ul class="footer-region-list">
            ${list.map((s) => `<li><a class="footer-source-link" href="${esc(safeUrl(s.homepage, '#'))}" target="_blank" rel="noopener noreferrer" title="${esc(s.name)} — ${esc(s.langName || langLabel(s.lang))}">${esc(s.name)}</a><span class="footer-source-lang" lang="${esc(LANG_ATTRS[s.lang] || s.lang)}">${esc(langBadge(s.lang))}</span></li>`).join('')}
          </ul>
        </div>`;
      })
      .join('');
  }

  function renderFooter(manifest) {
    updateFooterSources();
  }

  /* ---------- home view ---------- */

  function sideItem(a, index) {
    const cat = catOf(a.category);
    const img = a.image || {};
    const src = relativeAsset(img.src);
    const thumb = src
      ? `<a class="side-thumb" href="${articleHref(a.id)}" tabindex="-1" aria-hidden="true" ${topicStyle(cat.id)}><img src="${esc(src)}" alt="" width="1600" height="900" loading="lazy" decoding="async" data-fb="${esc(cat.short)}"></a>`
      : `<a class="side-thumb" href="${articleHref(a.id)}" tabindex="-1" aria-hidden="true" ${topicStyle(cat.id)}><span class="img-fallback">${esc(cat.short)}</span></a>`;
    return `<li class="side-item" ${topicStyle(cat.id)}>
      <span class="side-num" aria-hidden="true">${pad2(index + 1)}</span>
      ${thumb}
      <div class="side-content">
        <div class="side-kicker">${kicker(a)}</div>
        <h3 class="side-headline"><a href="${articleHref(a.id)}">${esc(a.title)}</a></h3>
        <div class="meta side-meta">
          <span><strong>${esc(a.source ? a.source.name : '')}</strong></span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <time datetime="${esc(a.publishedAt || '')}">${esc(relativeTime(a.publishedAt))}</time>
        </div>
      </div>
    </li>`;
  }

  function sidebarRegions() {
    const m = state.manifest;
    const regions = (m.regions && m.regions.length ? m.regions : Object.values(REGION_FALLBACK));
    const sources = Array.isArray(m.sources) ? m.sources : [];
    const saved = allSavedArticles();
    const rawCount = rawArticles().length;
    const rows = regions.map((r) => {
      const list = sources.filter((s) => s.region === r.id);
      const active = list.filter((s) => saved.some((a) => a.source && a.source.id === s.id)).length;
      const names = list.slice(0, 5).map((s) => s.name).join(' · ');
      const more = list.length > 5 ? ` +${list.length - 5}` : '';
      return `<div class="region-row">
        <div class="region-top">
          <span class="region-code">${esc(r.flag)}</span>
          <span class="region-name">${esc(r.name)}</span>
          <span class="region-count">${active}/${list.length} nguồn</span>
        </div>
        <p class="region-sources">${esc(names)}${more}</p>
      </div>`;
    }).join('');

    const langs = (m.stats && m.stats.languages) || [];
    const rawLangs = (m.stats && Array.isArray(m.stats.rawLanguages) && m.stats.rawLanguages.length)
      ? m.stats.rawLanguages
      : [...new Set(rawArticles().map((a) => articleLang(a)))];
    const summary = rawCount ? `${articles().length} bài dịch · ${rawCount} bài gốc` : `${articles().length} bài đã đăng`;
    return `<section class="panel" aria-labelledby="panel-regions-title">
      <h2 class="panel-title" id="panel-regions-title">Nguồn quốc tế <span>${summary}</span></h2>
      ${rows}
      <p class="panel-foot">Đã dịch từ <strong>${langs.length || 0} ngôn ngữ</strong>: ${esc(langs.map(langBadge).join(' · '))}.${rawLangs.length ? ` Kho bài gốc lưu nguyên văn <strong>${rawLangs.length} ngôn ngữ</strong>: ${esc(rawLangs.map(langBadge).join(' · '))}.` : ''} Số đầu tiên là nguồn đã có bài trong ấn phẩm hoặc kho bài gốc.</p>
    </section>`;
  }

  function sidebarProcess() {
    const m = state.manifest;
    const lastScan = m.lastScanAt || m.generatedAt;
    const raw = rawMeta();
    const rawCount = rawArticles().length;
    return `<section class="panel" aria-labelledby="panel-process-title">
      <h2 class="panel-title" id="panel-process-title">Bản tin được làm thế nào <span>4 bước</span></h2>
      <ol class="flow-list">
        <li class="flow-step"><span class="flow-num" aria-hidden="true">1</span><div><span class="flow-title">Quét nguồn</span><span class="flow-desc">Đọc RSS/Atom từ ${totalSources()} nguồn báo lớn ở Mỹ, châu Âu, Nhật Bản, Hàn Quốc và Trung Quốc.</span></div></li>
        <li class="flow-step"><span class="flow-num" aria-hidden="true">2</span><div><span class="flow-title">Chọn &amp; dịch</span><span class="flow-desc">Lọc bài AI mới, cân bằng theo khu vực, rồi dịch từng khối và giữ nguyên bố cục gốc. Bài trong kho gốc ${esc(raw.windowDays)} ngày được lưu nguyên văn, chưa dịch.</span></div></li>
        <li class="flow-step"><span class="flow-num" aria-hidden="true">3</span><div><span class="flow-title">Vẽ minh họa</span><span class="flow-desc">Mỗi bài dịch có một minh họa riêng được tạo tự động theo chuyên mục và nội dung.</span></div></li>
        <li class="flow-step"><span class="flow-num" aria-hidden="true">4</span><div><span class="flow-title">Lưu trạng thái</span><span class="flow-desc">Ghi lại thời điểm quét và URL đã đăng để lần sau không bao giờ đăng trùng.</span></div></li>
      </ol>
      <p class="panel-foot"><strong>Lần quét gần nhất:</strong> ${esc(lastScan ? formatDateTime(lastScan) : 'chưa có')} GMT+7 · ${esc(m.translation && m.translation.engine ? m.translation.engine : 'dịch tự động')}${rawCount ? `<br><strong>Kho bài gốc:</strong> ${rawCount} bài chưa dịch · lưu lúc ${esc(raw.backfilledAt ? formatDateTime(raw.backfilledAt) : 'chưa rõ')} GMT+7` : ''}</p>
    </section>`;
  }

  function sidebarTopics() {
    const counts = countByCategory();
    const items = state.cats.map((c) => `<li class="topic-item">
      <a class="topic-link" href="${topicHref(c.id)}" ${topicStyle(c.id)}>
        <span class="topic-dot" aria-hidden="true"></span>${esc(c.name)}
        <span class="region-count">${counts[c.id] || 0} bài</span>
      </a>
    </li>`).join('');
    return `<section class="panel" aria-labelledby="panel-topics-title">
      <h2 class="panel-title" id="panel-topics-title">Chuyên mục <span>${state.cats.length} mục</span></h2>
      <ul class="topic-list">${items}</ul>
    </section>`;
  }

  function latestHtml(list, visible) {
    const cards = list.slice(0, visible).map(storyCard).join('');
    const rows = list.slice(visible).map(storyRow).join('');
    return {
      cards: cards || '<p class="latest-empty">Chưa có thêm bài mới trong ấn phẩm này.</p>',
      rows,
      remaining: Math.max(0, list.length - visible),
    };
  }

  /* ---------- raw archive (untranslated stories) ---------- */

  function rawLangCounts(list = rawArticles()) {
    const counts = {};
    for (const a of list) {
      const l = articleLang(a);
      counts[l] = (counts[l] || 0) + 1;
    }
    return counts;
  }

  function rawFiltered(list = rawArticles()) {
    return state.rawLang === 'all' ? list : list.filter((a) => articleLang(a) === state.rawLang);
  }

  function rawCard(a) {
    const cat = catOf(a.category);
    const lang = articleLang(a);
    const langAttr = LANG_ATTRS[lang] || lang;
    const snippet = a.dek ? truncate(a.dek, 210) : '';
    const origUrl = safeUrl(a.originalUrl, '');
    const sourceName = a.source && a.source.name ? a.source.name : 'Nguồn';
    return `<article class="raw-card" data-raw-id="${esc(a.id)}" data-raw-lang="${esc(lang)}" ${topicStyle(cat.id)}>
      <div class="raw-card-top">
        <span class="lang-badge" lang="${esc(langAttr)}">${esc(langBadge(lang))}</span>
        <span class="raw-pill">Chưa dịch</span>
        <span class="raw-source">${esc(sourceName)}</span>
      </div>
      <h3 class="raw-title" lang="${esc(langAttr)}" dir="auto"><a href="${articleHref(a.id)}">${esc(a.title)}</a></h3>
      ${snippet ? `<p class="raw-dek" lang="${esc(langAttr)}" dir="auto">${esc(snippet)}</p>` : ''}
      <div class="raw-card-foot">
        <span class="raw-cat">${esc(cat.short)}</span>
        <span class="raw-time"><time datetime="${esc(a.publishedAt || '')}">${esc(relativeTime(a.publishedAt))}</time></span>
        ${origUrl ? `<a class="raw-orig" href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer nofollow" aria-label="Mở bài gốc trên ${esc(sourceName)}">Bài gốc ${ICON.external}</a>` : ''}
      </div>
    </article>`;
  }

  function rawSectionHtml() {
    const all = rawArticles();
    if (!all.length) return '';
    const meta = rawMeta();
    const counts = rawLangCounts(all);
    const langs = Object.keys(counts).sort((a, b) => (counts[b] - counts[a]) || a.localeCompare(b));
    if (state.rawLang !== 'all' && !counts[state.rawLang]) state.rawLang = 'all';
    const filtered = rawFiltered(all);
    const visible = Math.min(Math.max(state.rawVisible, RAW_PAGE_SIZE), filtered.length);
    const shown = filtered.slice(0, visible);
    const remaining = filtered.length - shown.length;
    const chip = (id, label, n) => `<button class="raw-chip" type="button" data-raw-lang="${esc(id)}" aria-pressed="${state.rawLang === id ? 'true' : 'false'}" lang="${id === 'all' ? 'vi' : esc(LANG_ATTRS[id] || id)}">${esc(label)} <span class="raw-chip-count">${n}</span></button>`;
    const chips = [chip('all', 'Tất cả', all.length), ...langs.map((l) => chip(l, langBadge(l), counts[l]))].join('');
    const sourcesCount = new Set(all.map((a) => a.source && a.source.id).filter(Boolean)).size;
    return `<section class="raw-section" id="raw-section" aria-labelledby="raw-title">
      <div class="raw-head">
        <div class="raw-head-main">
          <p class="kicker raw-eyebrow">Kho bài gốc · ${esc(meta.windowDays)} ngày gần nhất</p>
          <h2 class="raw-heading" id="raw-title">Bản tin gốc <span class="raw-count" id="raw-count">${all.length} bài chưa dịch</span></h2>
          <p class="raw-intro">Toàn bộ bài AI đủ điều kiện trong ${esc(meta.windowDays)} ngày gần nhất từ ${sourcesCount} nguồn, được lưu <strong>nguyên văn theo ngôn ngữ gốc</strong> — chưa qua dịch máy. Nhấn vào tiêu đề để đọc nguyên văn trong trang bài gốc; mỗi bài đều có liên kết mở bài gốc của nguồn.</p>
        </div>
        <div class="raw-filters" role="group" aria-label="Lọc bài gốc theo ngôn ngữ" id="raw-filters">${chips}</div>
      </div>
      <div class="raw-grid" id="raw-grid">${shown.map(rawCard).join('')}</div>
      <div class="raw-foot" id="raw-foot">
        <button class="btn raw-more" type="button" id="raw-more" ${remaining ? '' : 'hidden'}>Xem thêm ${Math.min(RAW_PAGE_SIZE, remaining)} bài</button>
        <span class="raw-progress" id="raw-progress" role="status">Đang hiển thị ${shown.length}/${filtered.length} bài</span>
      </div>
    </section>`;
  }

  function bindRawArchive(view) {
    const section = byId('raw-section');
    if (!section) return;
    const all = rawArticles();
    const paint = () => {
      const filtered = rawFiltered(all);
      const visible = Math.min(state.rawVisible, filtered.length);
      const shown = filtered.slice(0, visible);
      const remaining = filtered.length - shown.length;
      const grid = byId('raw-grid');
      if (grid) grid.innerHTML = shown.map(rawCard).join('');
      section.querySelectorAll('.raw-chip').forEach((chip) => {
        chip.setAttribute('aria-pressed', chip.dataset.rawLang === state.rawLang ? 'true' : 'false');
      });
      const more = byId('raw-more');
      if (more) {
        more.hidden = remaining <= 0;
        more.textContent = `Xem thêm ${Math.min(RAW_PAGE_SIZE, remaining)} bài`;
      }
      const progress = byId('raw-progress');
      if (progress) progress.textContent = `Đang hiển thị ${shown.length}/${filtered.length} bài`;
    };
    const filters = byId('raw-filters');
    if (filters) {
      filters.addEventListener('click', (e) => {
        const chip = e.target.closest('.raw-chip');
        if (!chip) return;
        const next = chip.dataset.rawLang || 'all';
        if (next === state.rawLang) return;
        state.rawLang = next;
        state.rawVisible = RAW_PAGE_SIZE;
        paint();
        const filtered = rawFiltered(all);
        announce(`Đã lọc ${filtered.length} bài gốc ${next === 'all' ? 'ở tất cả ngôn ngữ' : `tiếng ${langLabel(next)}`}.`);
      });
    }
    const more = byId('raw-more');
    if (more) {
      more.addEventListener('click', () => {
        state.rawVisible += RAW_PAGE_SIZE;
        paint();
        const filtered = rawFiltered(all);
        announce(`Đã hiển thị ${Math.min(state.rawVisible, filtered.length)}/${filtered.length} bài gốc.`);
      });
    }
  }

  function renderHomeView(view) {
    const all = articles();
    if (!all.length) {
      view.innerHTML = `<section class="state" role="status">
        <div class="state-mark" aria-hidden="true">AI</div>
        <h1 class="state-title">Ấn phẩm đầu tiên chưa có bài</h1>
        <p class="state-text">Chạy quy trình bản tin để quét nguồn, dịch và đăng bài đầu tiên. Khi xong, tải lại trang này.</p>
        <code class="state-code">${esc(SCAN_CMD)}</code>
        <div class="state-actions"><button class="btn btn-primary" type="button" id="reload-home">Tải lại trang</button></div>
      </section>`;
      const btn = byId('reload-home');
      if (btn) btn.addEventListener('click', () => location.reload());
      return;
    }

    const lead = all[0];
    const side = all.slice(1, 4);
    const tickerItems = all.slice(1, 7);
    const latest = all.slice(4);
    const visible = Math.min(state.homeVisible, latest.length || 0);
    const latestData = latestHtml(latest, visible);
    const counts = countByCategory();
    const regionsCovered = (state.manifest.stats && state.manifest.stats.regionsCovered) || [];
    const leadCat = catOf(lead.category);

    view.innerHTML = `<div class="home-view view-enter">
      <section class="lead-grid" aria-labelledby="lead-title">
        <article class="lead-main" ${topicStyle(leadCat.id)}>
          ${mediaLink(lead, 'lead-media', { eager: true })}
          ${kicker(lead)}
          <h1 class="lead-title" id="lead-title"><a href="${articleHref(lead.id)}">${esc(lead.title)}</a></h1>
          ${lead.dek ? `<p class="lead-dek">${esc(lead.dek)}</p>` : ''}
          ${metaLine(lead, 'lead-meta')}
          <a class="read-more" href="${articleHref(lead.id)}">Đọc bài đầy đủ ${ICON.arrow}</a>
        </article>
        <aside class="lead-side" aria-labelledby="side-title">
          <h2 class="side-title" id="side-title">Nổi bật khác</h2>
          ${side.length
            ? `<ol class="side-list">${side.map(sideItem).join('')}</ol>`
            : '<p class="latest-empty">Các bài tiếp theo sẽ xuất hiện ở đây khi bản tin dày thêm.</p>'}
        </aside>
      </section>

      ${tickerItems.length ? `<div class="ticker" aria-label="Tin nhanh trong số">
        <span class="ticker-label">Tin nhanh</span>
        <div class="ticker-track">
          ${tickerItems.map((a) => `<a class="ticker-item" href="${articleHref(a.id)}" title="${esc(a.title)}">${esc(truncate(a.title, 92))}</a>`).join('')}
        </div>
      </div>` : ''}

      <div class="home-body">
        <div class="home-main">
          <section aria-labelledby="latest-title">
            <div class="section-head">
              <h2 class="section-title" id="latest-title">Mới cập nhật</h2>
              <span class="section-note" id="latest-note">${latest.length} bài · ${regionsCovered.length} khu vực</span>
            </div>
            <div class="latest-grid" id="latest-grid">${latestData.cards}</div>
            <div class="latest-rows" id="latest-rows">${latestData.rows}</div>
            <div class="show-more-wrap" id="show-more-wrap" ${latestData.remaining ? '' : 'hidden'}>
              <button class="btn" type="button" id="show-more">Xem thêm ${Math.min(PAGE_SIZE, latestData.remaining)} bài</button>
            </div>
          </section>
        </div>
        <aside class="home-side" aria-label="Thông tin bản tin">
          ${sidebarRegions()}
          ${sidebarProcess()}
          ${sidebarTopics()}
        </aside>
      </div>

      ${rawSectionHtml()}
    </div>`;

    bindRawArchive(view);

    const showMore = byId('show-more');
    if (showMore) {
      showMore.addEventListener('click', () => {
        state.homeVisible += PAGE_SIZE;
        const next = latestHtml(latest, state.homeVisible);
        byId('latest-grid').innerHTML = next.cards;
        byId('latest-rows').innerHTML = next.rows;
        enhanceImages(view);
        if (next.remaining) {
          showMore.textContent = `Xem thêm ${Math.min(PAGE_SIZE, next.remaining)} bài`;
        } else {
          byId('show-more-wrap').hidden = true;
        }
        const shown = Math.min(state.homeVisible, latest.length) + 4;
        announce(`Đã hiển thị ${shown} bài viết.`);
      });
    }
  }

  /* ---------- topic view ---------- */

  function topicFeature(a) {
    const cat = catOf(a.category);
    return `<article class="topic-feature" ${topicStyle(cat.id)}>
      ${mediaLink(a, 'feature-media', { eager: true })}
      <div class="feature-body">
        ${kicker(a)}
        <h2 class="feature-title"><a href="${articleHref(a.id)}">${esc(a.title)}</a></h2>
        ${a.dek ? `<p class="feature-dek">${esc(a.dek)}</p>` : ''}
        ${metaLine(a)}
        <a class="read-more" href="${articleHref(a.id)}">Đọc bài đầy đủ ${ICON.arrow}</a>
      </div>
    </article>`;
  }

  function topicGridHtml(list, limit) {
    return list.slice(0, limit).map(storyCard).join('');
  }

  function renderTopicView(view, topicId) {
    const cat = state.catById[topicId];
    if (!cat) {
      view.innerHTML = notFoundState({
        mark: '?',
        title: 'Không tìm thấy chuyên mục',
        text: 'Đường dẫn này không khớp với chuyên mục nào trong bản tin. Hãy chọn một chuyên mục bên dưới.',
        extra: topicChips(),
      });
      return;
    }

    const list = articles().filter((a) => a.category === topicId);
    const counts = countByCategory();
    const breadcrumb = `<nav class="breadcrumb" aria-label="Đường dẫn">
      <a href="#/">Trang nhất</a><span class="crumb-sep" aria-hidden="true">/</span>
      <span aria-current="page">${esc(cat.name)}</span>
    </nav>`;

    if (!list.length) {
      view.innerHTML = `<div class="topic-view view-enter" ${topicStyle(topicId)}>
        ${breadcrumb}
        <header class="topic-head">
          <span class="topic-mark" aria-hidden="true"></span>
          <div class="topic-head-body">
            <p class="kicker topic-eyebrow">Chuyên mục</p>
            <h1 class="topic-title" tabindex="-1">${esc(cat.name)}</h1>
            <p class="topic-desc">${esc(cat.description || '')}</p>
          </div>
        </header>
        <section class="state" role="status">
          <div class="state-mark" aria-hidden="true">${esc(cat.short.charAt(0))}</div>
          <h2 class="state-title">Chưa có bài trong mục này</h2>
          <p class="state-text">Ấn phẩm hiện chưa có bài nào thuộc <strong>${esc(cat.name)}</strong>. Chạy quét bản tin mới hoặc ghé một chuyên mục khác.</p>
          ${topicChips(topicId)}
          <div class="state-actions"><a class="btn btn-primary" href="#/">${ICON.arrow}Về trang nhất</a></div>
        </section>
      </div>`;
      return;
    }

    const [feature, ...rest] = list;
    const sources = new Set(list.map((a) => a.source && a.source.id).filter(Boolean));
    const regions = [...new Set(list.map((a) => a.region))].map((r) => (state.regionById[r] || REGION_FALLBACK[r] || { short: r }).short);
    const limit = state.topicLimits[topicId] || 6;
    const shown = Math.min(limit, rest.length);

    view.innerHTML = `<div class="topic-view view-enter" ${topicStyle(topicId)}>
      ${breadcrumb}
      <header class="topic-head">
        <span class="topic-mark" aria-hidden="true"></span>
        <div class="topic-head-body">
          <p class="kicker topic-eyebrow">Chuyên mục</p>
          <h1 class="topic-title" tabindex="-1">${esc(cat.name)}</h1>
          ${cat.description ? `<p class="topic-desc">${esc(cat.description)}</p>` : ''}
          <p class="topic-meta">${list.length} bài viết · ${sources.size} nguồn · ${esc(regions.join(' / '))}</p>
        </div>
      </header>

      ${topicFeature(feature)}

      ${rest.length ? `<section aria-labelledby="topic-more-title">
        <div class="section-head">
          <h2 class="section-title" id="topic-more-title">Cũng trong mục ${esc(cat.name)}</h2>
          <span class="section-note" id="topic-more-note">Đang xem ${shown}/${rest.length} bài</span>
        </div>
        <div class="topic-grid" id="topic-grid">${topicGridHtml(rest, limit)}</div>
        <div class="show-more-wrap" id="topic-more-wrap" ${shown < rest.length ? '' : 'hidden'}>
          <button class="btn" type="button" id="topic-show-more">Xem thêm ${Math.min(6, rest.length - shown)} bài</button>
        </div>
      </section>` : ''}
    </div>`;

    const more = byId('topic-show-more');
    if (more) {
      more.addEventListener('click', () => {
        state.topicLimits[topicId] = (state.topicLimits[topicId] || 6) + 6;
        const nextShown = Math.min(state.topicLimits[topicId], rest.length);
        byId('topic-grid').innerHTML = topicGridHtml(rest, nextShown);
        enhanceImages(view);
        byId('topic-more-note').textContent = `Đang xem ${nextShown}/${rest.length} bài`;
        if (nextShown >= rest.length) {
          byId('topic-more-wrap').hidden = true;
        } else {
          more.textContent = `Xem thêm ${Math.min(6, rest.length - nextShown)} bài`;
        }
        announce(`Đã hiển thị ${nextShown + 1} bài trong chuyên mục ${cat.name}.`);
      });
    }
  }

  /* ---------- image fallbacks & body decoration ---------- */

  function imageFallback(img) {
    const text = img.dataset.fb || 'AI';
    const link = img.closest('a');
    const fb = document.createElement('span');
    fb.className = 'img-fallback';
    fb.textContent = text;
    if (link && link.classList.contains('article-hero-media')) {
      img.replaceWith(fb);
    } else if (link && (link.classList.contains('lead-media') || link.classList.contains('feature-media') || link.classList.contains('card-media') || link.classList.contains('row-media') || link.classList.contains('side-thumb'))) {
      img.replaceWith(fb);
    } else if (link) {
      img.replaceWith(fb);
      link.style.position = 'relative';
    } else {
      img.replaceWith(fb);
    }
  }

  function enhanceImages(root) {
    root.querySelectorAll('img').forEach((img) => {
      if (img.dataset.fbBound === '1') return;
      img.dataset.fbBound = '1';
      img.addEventListener('error', () => {
        if (!img.isConnected) return;
        if (img.closest('.article-body')) {
          const fb = document.createElement('div');
          fb.className = 'img-fallback';
          fb.textContent = 'Không tải được ảnh';
          img.replaceWith(fb);
        } else {
          imageFallback(img);
        }
      }, { once: true });
    });
  }

  function decorateBody(scope) {
    const body = scope.querySelector('.article-body');
    if (!body) return;

    body.querySelectorAll('table').forEach((table) => {
      if (table.parentElement && table.parentElement.classList.contains('table-scroll')) return;
      const wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      wrap.setAttribute('tabindex', '0');
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', 'Bảng dữ liệu');
      table.replaceWith(wrap);
      wrap.appendChild(table);
    });

    const firstP = body.querySelector('p');
    if (firstP && !body.classList.contains('raw-body')) {
      const text = firstP.textContent.replace(/\s+/g, ' ').trim();
      if (text.length >= 40 && !firstP.classList.contains('dropcap')) firstP.classList.add('dropcap');
    }

    body.querySelectorAll('a[href]').forEach((a) => {
      const href = a.getAttribute('href') || '';
      if (/^https?:\/\//i.test(href)) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer nofollow');
      } else if (/^\s*javascript:/i.test(href)) {
        a.removeAttribute('href');
      }
    });

    body.querySelectorAll('img').forEach((img) => {
      img.setAttribute('loading', 'lazy');
      img.setAttribute('decoding', 'async');
      if (!img.getAttribute('alt')) img.setAttribute('alt', 'Ảnh minh họa từ bài gốc');
    });
  }

  /* ---------- article view ---------- */

  function articleSkeletonHtml() {
    return `<div class="article-skeleton" aria-hidden="true">
      <div class="sk sk-kicker"></div>
      <div class="sk sk-title"></div>
      <div class="sk sk-title sk-w-70"></div>
      <div class="sk sk-line sk-w-40" style="height:18px;margin:20px 0 26px"></div>
      <div class="sk sk-media" style="aspect-ratio:16/9"></div>
      <div class="sk sk-line"></div>
      <div class="sk sk-line"></div>
      <div class="sk sk-line"></div>
      <div class="sk sk-line sk-w-70"></div>
      <div class="sk sk-line sk-w-60"></div>
    </div>
    <p class="loading-note" role="status">Đang mở bài báo…</p>`;
  }

  function articleErrorHtml(summary) {
    return `<section class="state" role="alert">
      <div class="state-mark" aria-hidden="true">!</div>
      <h1 class="state-title">Không tải được bài báo</h1>
      <p class="state-text">Bài <strong>${esc(truncate(summary.title, 80))}</strong> chưa tải được từ máy chủ. Có thể kết nối bị gián đoạn, hoặc tệp dữ liệu bài đang được cập nhật.</p>
      <div class="state-actions">
        <button class="btn btn-primary" type="button" id="retry-article">Thử lại</button>
        <a class="btn" href="${topicHref(summary.category)}">Chuyên mục ${esc(catOf(summary.category).short)}</a>
        <a class="btn" href="#/">Về trang nhất</a>
      </div>
    </section>`;
  }

  function relatedCard(a) {
    const cat = catOf(a.category);
    const img = a.image || {};
    const src = relativeAsset(img.src);
    const media = src
      ? `<a class="topic-related-media" href="${articleHref(a.id)}" tabindex="-1" aria-hidden="true" ${topicStyle(cat.id)}><img src="${esc(src)}" alt="" width="1600" height="900" loading="lazy" decoding="async" data-fb="${esc(cat.short)}"></a>`
      : `<a class="topic-related-media" href="${articleHref(a.id)}" tabindex="-1" aria-hidden="true" ${topicStyle(cat.id)}><span class="img-fallback">${esc(cat.short)}</span></a>`;
    return `<article class="topic-related-card" ${topicStyle(cat.id)}>
      ${media}
      <span class="kicker">${esc(cat.short)}</span>
      <h3 class="topic-related-title"><a href="${articleHref(a.id)}">${esc(a.title)}</a></h3>
    </article>`;
  }

  function relatedSideItem(a) {
    const cat = catOf(a.category);
    return `<li class="related-side-item" ${topicStyle(cat.id)}>
      <span class="kicker side-kicker">${esc(cat.short)}</span>
      <a class="related-side-title" href="${articleHref(a.id)}">${esc(a.title)}</a>
      <div class="meta related-side-meta">
        <span>${esc(a.source ? a.source.name : '')}</span>
        <span class="meta-sep" aria-hidden="true">·</span>
        <time datetime="${esc(a.publishedAt || '')}">${esc(relativeTime(a.publishedAt))}</time>
      </div>
    </li>`;
  }

  function buildQuickBrief(full) {
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const keyOf = (s) => norm(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 80);
    const lead = norm(full && full.dek ? full.dek : '');
    const items = [];
    const keys = new Set();
    if (lead) keys.add(keyOf(lead));

    let root = null;
    try {
      const doc = new DOMParser().parseFromString(`<body><div id="brief-root">${full && full.bodyHtml ? full.bodyHtml : ''}</div></body>`, 'text/html');
      root = doc.getElementById('brief-root');
    } catch { root = null; }

    const paragraphs = root
      ? [...root.querySelectorAll('p')]
        .filter((p) => !p.closest('figure, figcaption, table, aside') && norm(p.textContent).length >= 50)
        .map((p) => norm(p.textContent))
      : [];

    const sentencesOf = (text) => {
      const parts = text.match(/[^.!?…。！？]+[.!?…。！？]+["”’»)\]]*|[^.!?…。！？]+$/g) || [text];
      const out = [];
      let buf = '';
      for (const part of parts) {
        const piece = norm(part);
        if (!piece) continue;
        buf = buf ? `${buf} ${piece}` : piece;
        if (buf.length >= 45 || buf.length > 260) {
          out.push(buf);
          buf = '';
        }
      }
      if (buf.length >= 45) out.push(buf);
      return out;
    };

    const primary = [];
    const secondary = [];
    for (const text of paragraphs) {
      const sents = sentencesOf(text);
      if (!sents.length) continue;
      primary.push(sents[0]);
      for (let i = 1; i < sents.length; i += 1) secondary.push(sents[i]);
    }

    const add = (text) => {
      if (items.length >= 4) return;
      const t = norm(text);
      if (t.length < 40) return;
      const key = keyOf(t);
      if (!key) return;
      const short = key.slice(0, 38);
      for (const k of keys) {
        if (k === key || k.slice(0, 38) === short) return;
      }
      keys.add(key);
      items.push(truncate(t, 190));
    };
    primary.forEach(add);
    if (items.length < 3) secondary.forEach(add);

    const fallbackLead = paragraphs.length ? truncate(paragraphs[0], 200) : '';
    return { lead: lead || fallbackLead, items };
  }

  function paintArticle(view, summary, full) {
    const cat = catOf(full.category || summary.category);
    const a = { ...summary, ...full, category: cat.id };
    const brief = buildQuickBrief(a);
    const src = full.source || summary.source || {};
    const trans = full.translation || {};
    const region = state.regionById[a.region] || REGION_FALLBACK[a.region] || { name: a.region || '', flag: String(a.region || '').toUpperCase() };
    const pageLang = 'vi';
    const srcLangAttr = LANG_ATTRS[src.lang] || src.lang || 'vi';
    const heroSrc = relativeAsset((a.image && a.image.src) || '');
    const heroAlt = (a.image && a.image.alt) || a.title;
    const heroCaption = (a.image && a.image.caption) || 'Hình minh họa tự tạo bởi AI Thời Đại trong quy trình dịch.';
    const origUrl = safeUrl(a.originalUrl, '#');
    const disclaimer = trans.disclaimer || 'Bản dịch tự động từ nguồn gốc. Nội dung có thể có sai lệch nhỏ; vui lòng đối chiếu bài gốc.';

    const sameCat = articles().filter((x) => x.id !== a.id && x.category === cat.id);
    const others = articles().filter((x) => x.id !== a.id && x.category !== cat.id);
    const related = sameCat.slice(0, 3);
    const sideList = [...sameCat, ...others].slice(0, 4);

    const author = a.author
      ? `<span class="meta-item" lang="${esc(srcLangAttr)}">${ICON.pen}<span><strong>${esc(a.author)}</strong></span></span>`
      : '';

    const blockInfo = trans.totalBlocks
      ? `<dt>Xử lý</dt><dd>${esc(trans.translatedBlocks != null ? trans.translatedBlocks : trans.totalBlocks)}/${esc(trans.totalBlocks)} khối nội dung · ${esc(a.sourceWordCount || '?')} từ gốc → ${esc(a.wordCount || '?')} từ tiếng Việt</dd>`
      : '';

    view.innerHTML = `<article class="article-layout view-enter" ${topicStyle(cat.id)}>
      <div class="article-main">
        <header class="article-head">
          <nav class="breadcrumb" aria-label="Đường dẫn">
            <a href="#/">Trang nhất</a><span class="crumb-sep" aria-hidden="true">/</span>
            <a href="${topicHref(cat.id)}">${esc(cat.name)}</a><span class="crumb-sep" aria-hidden="true">/</span>
            <span aria-current="page">${esc(truncate(a.title, 56))}</span>
          </nav>
          <div class="article-kicker">
            <a class="topic-pill" href="${topicHref(cat.id)}">${esc(cat.name)}</a>
            <span class="article-origin">
              <span class="region-code" title="Khu vực: ${esc(region.name)}">${esc(region.flag)}</span>
              <span lang="${esc(srcLangAttr)}">${esc(langBadge(src.lang))}</span> → VI · ${esc(src.name || 'Nguồn')}
            </span>
          </div>
          <h1 class="article-title" tabindex="-1">${esc(a.title)}</h1>
          ${a.dek ? `<p class="article-dek">${esc(a.dek)}</p>` : ''}
          <div class="article-meta">
            ${author}
            <span class="meta-item">${ICON.clock}<time datetime="${esc(a.publishedAt || '')}">${esc(a.publishedAt ? formatDateTime(a.publishedAt) : 'Không rõ thời gian')}${a.publishedAt ? ' GMT+7' : ''}</time></span>
            <span class="meta-item"><strong>${esc(a.readingMinutes || 1)} phút đọc</strong></span>
          </div>
        </header>

        ${brief.lead || brief.items.length ? `<section class="quick-brief" aria-labelledby="quick-brief-title">
          <div class="quick-brief-head">
            <h2 class="quick-brief-title" id="quick-brief-title">Tóm tắt nhanh</h2>
            <button class="quick-brief-toggle" id="quick-brief-toggle" type="button" aria-expanded="false" aria-controls="quick-brief-panel">
              <span class="quick-brief-toggle-text">Hiện tóm tắt</span>
              ${ICON.chevron}
            </button>
          </div>
          <div class="quick-brief-panel" id="quick-brief-panel" hidden>
            ${brief.lead ? `<p class="quick-brief-lead">${esc(brief.lead)}</p>` : ''}
            ${brief.items.length ? `<ul class="quick-brief-list">${brief.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
            <p class="quick-brief-note">Trích từ nội dung bài dịch · ${brief.items.length} ý chính</p>
          </div>
        </section>` : ''}

        <figure class="article-hero">
          <div class="article-hero-media" ${topicStyle(cat.id)}>
            ${heroSrc
              ? `<img src="${esc(heroSrc)}" alt="${esc(heroAlt)}" width="1600" height="900" loading="eager" decoding="async" fetchpriority="high" data-fb="${esc(cat.short)}">`
              : `<span class="img-fallback">${esc(cat.short)}</span>`}
          </div>
          <figcaption>${esc(heroCaption)}</figcaption>
        </figure>

        <div class="article-body" lang="${esc(pageLang)}">${full.bodyHtml || ''}</div>

        <div class="article-end">
          <a class="btn btn-primary" href="${topicHref(cat.id)}">Xem thêm mục ${esc(cat.name)} ${ICON.arrow}</a>
          <a class="btn" href="#/">${ICON.arrow}Về trang nhất</a>
        </div>

        <section class="about-box" aria-labelledby="about-title">
          <h2 class="about-title" id="about-title">Thông tin bài dịch</h2>
          <dl class="about-grid">
            <dt>Nguồn</dt><dd><a href="${esc(safeUrl(src.homepage, '#'))}" target="_blank" rel="noopener noreferrer">${esc(src.name || 'Nguồn gốc')}</a> · ${esc(region.name)} · ${esc(src.langName || langLabel(src.lang))}</dd>
            <dt>Bản gốc</dt><dd><a href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer nofollow">Xem bài gốc trên ${esc(src.name || 'trang nguồn')} ↗</a></dd>
            <dt>Đăng lúc</dt><dd>${esc(a.publishedAt ? formatDateTime(a.publishedAt) : 'Không rõ')} GMT+7${a.ingestedAt ? ` · dịch lúc ${esc(formatDateTime(a.ingestedAt))} GMT+7` : ''}</dd>
            <dt>Dịch</dt><dd>${esc(trans.engine || (state.manifest.translation && state.manifest.translation.engine) || 'Dịch tự động')} · ${esc(trans.sourceLangName || langLabel(src.lang))} → tiếng Việt</dd>
            ${blockInfo}
          </dl>
          <p class="disclaimer">${esc(disclaimer)}</p>
        </section>

        ${related.length ? `<section class="article-related" aria-labelledby="related-title">
          <h2 class="section-title" id="related-title">Cùng chuyên mục ${esc(cat.name)}</h2>
          <div class="topic-related-grid">${related.map(relatedCard).join('')}</div>
        </section>` : ''}
      </div>

      <aside class="article-side" aria-label="Thông tin thêm">
        ${sideList.length ? `<section class="side-card" aria-labelledby="readnext-title">
          <h2 class="side-card-title" id="readnext-title">Đọc tiếp</h2>
          <ul class="related-side-list">${sideList.map(relatedSideItem).join('')}</ul>
        </section>` : ''}
        <section class="side-card" aria-labelledby="origin-title">
          <h2 class="side-card-title" id="origin-title">Bài gốc</h2>
          <span class="kicker" ${topicStyle(cat.id)}>${esc(src.name || 'Nguồn gốc')}</span>
          <p class="orig-title" lang="${esc(srcLangAttr)}" dir="auto">${esc(a.originalTitle || a.title)}</p>
          <ul class="source-facts">
            <li>Khu vực: <strong>${esc(region.name)}</strong></li>
            <li>Ngôn ngữ: <strong>${esc(src.langName || langLabel(src.lang))}</strong></li>
            <li>Đăng lúc: <strong>${esc(a.publishedAt ? formatDateTime(a.publishedAt) : 'Không rõ')}</strong></li>
            <li>Tác giả: <strong>${esc(a.author || 'Không ghi tác giả')}</strong></li>
          </ul>
          <div class="source-actions">
            <a class="btn btn-primary" href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer nofollow">Đọc bài gốc ${ICON.external}</a>
          </div>
          <p class="source-note">Toàn bộ nội dung tiếng Việt là bản dịch tự động theo từng khối từ bài gốc. Minh họa đầu bài do ${SITE_NAME} tự tạo, không phải ảnh của nguồn.</p>
        </section>
      </aside>
    </article>`;

    decorateBody(view);
    bindQuickBrief();
    window.scrollTo(0, 0);
    setDocumentTitle(`${a.title} — ${SITE_NAME}`);
  }

  function bindQuickBrief() {
    const toggle = byId('quick-brief-toggle');
    const panel = byId('quick-brief-panel');
    if (!toggle || !panel) return;
    const label = toggle.querySelector('.quick-brief-toggle-text');
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
      panel.hidden = open;
      toggle.classList.toggle('is-open', !open);
      if (label) label.textContent = open ? 'Hiện tóm tắt' : 'Ẩn tóm tắt';
      announce(open ? 'Đã ẩn tóm tắt nhanh.' : 'Đã hiện tóm tắt nhanh.');
    });
  }

  function paintRawArticle(view, summary, full) {
    const a = { ...summary, ...full };
    const cat = catOf(a.category || summary.category);
    a.category = cat.id;
    const src = full.source || summary.source || {};
    const trans = a.translation || {};
    const lang = articleLang(a);
    const langAttr = LANG_ATTRS[lang] || src.lang || lang;
    const regionKey = a.region || src.region || '';
    const region = state.regionById[regionKey] || REGION_FALLBACK[regionKey] || { name: regionKey, flag: String(regionKey).toUpperCase() };
    const origUrl = safeUrl(a.originalUrl, '#');
    const disclaimer = trans.disclaimer || 'Bài gốc chưa dịch — nội dung hiển thị nguyên văn theo ngôn ngữ gốc từ bảng tin RSS của nguồn, không qua dịch máy. Vui lòng đối chiếu bài gốc.';
    const sourceName = src.name || 'Nguồn gốc';
    const sourceLangName = src.langName || langLabel(lang);

    const related = articles().filter((x) => x.id !== a.id && x.category === cat.id).slice(0, 3);
    const sideList = articles().slice(0, 4);

    const author = a.author
      ? `<span class="meta-item" lang="${esc(langAttr)}">${ICON.pen}<span><strong>${esc(a.author)}</strong></span></span>`
      : '';

    const bodyHtml = String(full.bodyHtml || '').trim();
    const hasBodyHtml = Boolean(bodyHtml);
    // RSS summaries usually repeat the first paragraph of the feed body; skip the dek when the body already opens with it.
    const plain = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const dekText = plain(a.dek);
    const bodyText = plain(bodyHtml);
    const showDek = Boolean(dekText) && !(dekText.length >= 40 && bodyText.startsWith(dekText.slice(0, 60)));

    view.innerHTML = `<article class="article-layout raw-article view-enter" ${topicStyle(cat.id)} data-raw-article="true">
      <div class="article-main">
        <header class="article-head">
          <nav class="breadcrumb" aria-label="Đường dẫn">
            <a href="#/">Trang nhất</a><span class="crumb-sep" aria-hidden="true">/</span>
            <a href="${topicHref(cat.id)}">${esc(cat.name)}</a><span class="crumb-sep" aria-hidden="true">/</span>
            <span aria-current="page">${esc(truncate(a.title, 56))}</span>
          </nav>
          <div class="article-kicker">
            <a class="topic-pill" href="${topicHref(cat.id)}">${esc(cat.name)}</a>
            <span class="raw-pill">Chưa dịch</span>
            <span class="article-origin">
              <span class="region-code" title="Khu vực: ${esc(region.name)}">${esc(region.flag)}</span>
              <span lang="${esc(langAttr)}">${esc(langBadge(lang))}</span> · ${esc(sourceName)}
            </span>
          </div>
          <h1 class="article-title" tabindex="-1" lang="${esc(langAttr)}" dir="auto">${esc(a.title)}</h1>
          ${showDek ? `<p class="article-dek" lang="${esc(langAttr)}" dir="auto">${esc(a.dek)}</p>` : ''}
          <div class="article-meta">
            ${author}
            <span class="meta-item">${ICON.clock}<time datetime="${esc(a.publishedAt || '')}">${esc(a.publishedAt ? formatDateTime(a.publishedAt) : 'Không rõ thời gian')}${a.publishedAt ? ' GMT+7' : ''}</time></span>
            <span class="meta-item"><strong>${esc(a.readingMinutes || 1)} phút đọc</strong></span>
            <span class="meta-item">${ICON.globe}<span>Ngôn ngữ gốc: <strong>${esc(sourceLangName)}</strong></span></span>
          </div>
        </header>

        <aside class="raw-notice" aria-label="Ghi chú bài gốc chưa dịch">
          <span class="raw-notice-icon" aria-hidden="true">${ICON.globe}</span>
          <div class="raw-notice-body">
            <p class="raw-notice-title">Bài gốc chưa dịch</p>
            <p class="raw-notice-text">Tiêu đề và nội dung dưới đây được lưu nguyên văn theo ngôn ngữ gốc (${esc(sourceLangName)}) từ bảng tin RSS của ${esc(sourceName)}, <strong>không qua dịch máy</strong>. Vui lòng đối chiếu bài gốc.</p>
          </div>
          <a class="btn btn-primary raw-notice-cta" href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer nofollow">Đọc bài gốc ${ICON.external}</a>
        </aside>

        ${hasBodyHtml
          ? `<div class="article-body raw-body" lang="${esc(langAttr)}" dir="auto">${bodyHtml}</div>`
          : `<div class="raw-empty" lang="vi">
              <p>Bảng tin RSS của ${esc(sourceName)} chỉ cung cấp tiêu đề cho bài này nên chưa có nội dung nguyên văn để hiển thị. Hãy mở bài gốc để đọc đầy đủ.</p>
              <a class="btn btn-primary" href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer nofollow">Đọc bài gốc trên ${esc(sourceName)} ${ICON.external}</a>
            </div>`}

        <div class="article-end">
          <a class="btn btn-primary" href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer nofollow">Đọc bài gốc ${ICON.external}</a>
          <a class="btn" href="#/">${ICON.arrow}Về trang nhất</a>
        </div>

        <section class="about-box" aria-labelledby="about-title">
          <h2 class="about-title" id="about-title">Thông tin bài gốc</h2>
          <dl class="about-grid">
            <dt>Nguồn</dt><dd><a href="${esc(safeUrl(src.homepage, '#'))}" target="_blank" rel="noopener noreferrer">${esc(sourceName)}</a> · ${esc(region.name)} · ${esc(sourceLangName)}</dd>
            <dt>Bản gốc</dt><dd><a href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer nofollow">Xem bài gốc trên ${esc(sourceName)} ↗</a></dd>
            <dt>Đăng lúc</dt><dd>${esc(a.publishedAt ? formatDateTime(a.publishedAt) : 'Không rõ')} GMT+7${a.ingestedAt ? ` · lưu lúc ${esc(formatDateTime(a.ingestedAt))} GMT+7` : ''}</dd>
            <dt>Dịch</dt><dd>Chưa dịch — đang hiển thị nguyên văn ${esc(sourceLangName)}</dd>
            <dt>Dữ liệu</dt><dd>${esc(a.contentSource === 'page' ? 'Thân bài đã tải đầy đủ từ trang gốc' : a.contentSource === 'feed' ? 'Thân bài từ bảng tin RSS' : a.contentSource === 'summary' ? 'Chỉ có tóm tắt từ bảng tin RSS' : 'Chỉ có tiêu đề trong bảng tin RSS')} · ${a.contentSource === 'page' ? 'đã tải trang gốc' : 'không tải trang gốc'}, không tạo minh họa</dd>
          </dl>
          <p class="disclaimer">${esc(disclaimer)}</p>
        </section>

        ${related.length ? `<section class="article-related" aria-labelledby="related-title">
          <h2 class="section-title" id="related-title">Cùng chuyên mục ${esc(cat.name)}</h2>
          <div class="topic-related-grid">${related.map(relatedCard).join('')}</div>
        </section>` : ''}
      </div>

      <aside class="article-side" aria-label="Thông tin thêm">
        ${sideList.length ? `<section class="side-card" aria-labelledby="readnext-title">
          <h2 class="side-card-title" id="readnext-title">Đọc tiếp</h2>
          <ul class="related-side-list">${sideList.map(relatedSideItem).join('')}</ul>
        </section>` : ''}
        <section class="side-card" aria-labelledby="origin-title">
          <h2 class="side-card-title" id="origin-title">Bài gốc</h2>
          <span class="kicker" ${topicStyle(cat.id)}>${esc(sourceName)}</span>
          <p class="orig-title" lang="${esc(langAttr)}" dir="auto">${esc(a.originalTitle || a.title)}</p>
          <ul class="source-facts">
            <li>Khu vực: <strong>${esc(region.name)}</strong></li>
            <li>Ngôn ngữ: <strong>${esc(sourceLangName)}</strong></li>
            <li>Đăng lúc: <strong>${esc(a.publishedAt ? formatDateTime(a.publishedAt) : 'Không rõ')}</strong></li>
            <li>Tác giả: <strong>${esc(a.author || 'Không ghi tác giả')}</strong></li>
            <li>Trạng thái: <strong>Chưa dịch</strong></li>
          </ul>
          <div class="source-actions">
            <a class="btn btn-primary" href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer nofollow">Đọc bài gốc ${ICON.external}</a>
          </div>
          <p class="source-note">Bài này nằm trong kho bài gốc: nội dung giữ nguyên ngôn ngữ nguồn, chưa qua dịch máy và không có minh họa tự tạo.</p>
        </section>
      </aside>
    </article>`;

    decorateBody(view);
    window.scrollTo(0, 0);
    setDocumentTitle(`${a.title} — ${SITE_NAME}`);
  }

  async function renderArticleView(view, token, id) {
    const rawSummary = rawArticles().find((a) => a.id === id);
    const summary = rawSummary || articles().find((a) => a.id === id);
    if (!summary) {
      view.innerHTML = notFoundState({
        mark: '?',
        title: 'Không tìm thấy bài báo',
        text: 'Bài này không có trong ấn phẩm hiện tại — có thể đường dẫn đã sai hoặc bài đã được gỡ. Hãy thử một chuyên mục bên dưới.',
        extra: topicChips(),
      });
      return;
    }

    const paint = rawSummary ? paintRawArticle : paintArticle;
    const cached = state.articleCache.get(id);
    if (cached) {
      paint(view, summary, cached);
      return;
    }

    view.setAttribute('aria-busy', 'true');
    view.innerHTML = articleSkeletonHtml();

    try {
      const res = await fetch(`data/articles/${encodeURIComponent(id)}.json`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const full = await res.json();
      if (!full || typeof full.bodyHtml !== 'string') throw new Error('Dữ liệu bài không hợp lệ');
      if (token !== state.renderToken) return;
      state.articleCache.set(id, full);
      paint(view, summary, full);
    } catch (err) {
      if (token !== state.renderToken) return;
      view.innerHTML = articleErrorHtml(summary);
      const retry = byId('retry-article');
      if (retry) retry.addEventListener('click', () => render(true));
    }
  }

  /* ---------- router ---------- */

  function parseRoute() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    let parts;
    try {
      parts = raw.split('/').filter(Boolean).map(decodeURIComponent);
    } catch {
      return { name: 'notfound' };
    }
    if (parts.length === 0) return { name: 'home' };
    if (parts[0] === 'chu-de' && parts[1]) return { name: 'topic', id: parts[1] };
    if (parts[0] === 'bai' && parts[1]) return { name: 'article', id: parts[1] };
    return { name: 'notfound' };
  }

  function activeTabFor(route) {
    if (route.name === 'topic' && state.catById[route.id]) return route.id;
    if (route.name === 'article') {
      const a = articles().find((x) => x.id === route.id) || rawArticles().find((x) => x.id === route.id);
      if (a && state.catById[a.category]) return a.category;
    }
    return 'home';
  }

  function syncTabs(route) {
    const tabsEl = byId('topic-tabs');
    if (!tabsEl) return;
    const active = activeTabFor(route);
    tabsEl.querySelectorAll('.topic-tab').forEach((tab) => {
      const on = tab.dataset.topic === active;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
      if (!on) return;
      const bar = tab.closest('.topicbar');
      if (bar && bar.scrollWidth > bar.clientWidth + 4) {
        const br = bar.getBoundingClientRect();
        const tr = tab.getBoundingClientRect();
        if (tr.left < br.left || tr.right > br.right) {
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          bar.scrollTo({
            left: bar.scrollLeft + (tr.left - br.left) - (bar.clientWidth - tr.width) / 2,
            behavior: reduce ? 'auto' : 'smooth',
          });
        }
      }
    });
    const view = byId('view-root');
    if (view) view.setAttribute('aria-labelledby', `tab-${active}`);
  }

  function setDocumentTitle(title) {
    document.title = title || `${SITE_NAME} — Nhật báo trí tuệ nhân tạo`;
  }

  function hideProgress() {
    const wrap = byId('reading-progress');
    const bar = byId('reading-progress-bar');
    if (wrap) wrap.hidden = true;
    if (bar) bar.style.width = '0%';
  }

  let progressRaf = 0;
  function updateProgress() {
    progressRaf = 0;
    const wrap = byId('reading-progress');
    const bar = byId('reading-progress-bar');
    const view = byId('view-root');
    if (!wrap || !bar || !view) return;
    const body = state.route && state.route.name === 'article' ? view.querySelector('.article-body') : null;
    if (!body) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    const rect = body.getBoundingClientRect();
    const startLine = 120;
    const total = rect.height - (window.innerHeight - 240);
    let p = total <= 0 ? 1 : (startLine - rect.top) / total;
    p = Math.max(0, Math.min(1, p));
    bar.style.width = `${(p * 100).toFixed(1)}%`;
  }

  function updateTopicScroll() {
    const bar = document.querySelector('.topicbar');
    const prev = byId('topic-prev');
    const next = byId('topic-next');
    if (!bar || !prev || !next) return;
    const max = bar.scrollWidth - bar.clientWidth;
    const overflow = max > 4;
    prev.hidden = !overflow;
    next.hidden = !overflow;
    if (!overflow) return;
    prev.disabled = bar.scrollLeft <= 2;
    next.disabled = bar.scrollLeft >= max - 2;
  }

  function focusAfterRender(view, route) {
    const active = document.activeElement;
    if (active && active.closest && active.closest('#topic-tabs')) return;
    if (route.name === 'article') {
      const h1 = view.querySelector('.article-title') || view.querySelector('.state-title');
      if (h1 && typeof h1.focus === 'function') {
        if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
        h1.focus({ preventScroll: true });
      }
    } else if (route.name === 'topic' || route.name === 'notfound') {
      const h1 = view.querySelector('.topic-title, .state-title');
      if (h1 && typeof h1.focus === 'function') {
        if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
        h1.focus({ preventScroll: true });
      }
    }
  }

  async function render() {
    if (!state.manifest) return;
    const token = ++state.renderToken;
    const route = (state.route = parseRoute());
    const view = byId('view-root');
    if (!view) return;

    syncTabs(route);
    hideProgress();
    view.setAttribute('aria-busy', 'true');
    window.scrollTo(0, 0);

    if (route.name === 'home') {
      renderHomeView(view);
      setDocumentTitle(`${SITE_NAME} — Nhật báo trí tuệ nhân tạo`);
      const rawCount = rawArticles().length;
      announce(`Trang nhất, ${articles().length} bài dịch${rawCount ? `, ${rawCount} bài gốc chưa dịch` : ''}.`);
    } else if (route.name === 'topic') {
      renderTopicView(view, route.id);
      const cat = state.catById[route.id];
      if (cat) {
        const n = articles().filter((a) => a.category === cat.id).length;
        setDocumentTitle(`${cat.name} — ${SITE_NAME}`);
        announce(`Chuyên mục ${cat.name}, ${n} bài viết.`);
      } else {
        setDocumentTitle(`Không tìm thấy chuyên mục — ${SITE_NAME}`);
        announce('Không tìm thấy chuyên mục.');
      }
    } else if (route.name === 'article') {
      const summary = articles().find((a) => a.id === route.id) || rawArticles().find((a) => a.id === route.id);
      setDocumentTitle(summary ? `${summary.title} — ${SITE_NAME}` : `Không tìm thấy bài báo — ${SITE_NAME}`);
      await renderArticleView(view, token, route.id);
      if (token !== state.renderToken) return;
      if (summary) {
        announce(`${summary.untranslated ? 'Đã mở bài gốc chưa dịch' : 'Đã mở bài'}: ${truncate(summary.title, 90)}.`);
      } else {
        announce('Không tìm thấy bài báo.');
      }
    } else {
      view.innerHTML = notFoundState({
        mark: '?',
        title: 'Không tìm thấy trang',
        text: 'Đường dẫn này không có trong ấn phẩm hiện tại. Hãy quay về trang nhất hoặc chọn một chuyên mục bên dưới.',
        extra: topicChips(),
      });
      setDocumentTitle(`Không tìm thấy trang — ${SITE_NAME}`);
      announce('Không tìm thấy trang.');
    }

    view.setAttribute('aria-busy', 'false');
    enhanceImages(view);
    focusAfterRender(view, route);
    updateProgress();
    updateTopicScroll();
  }

  /* ---------- chrome events ---------- */

  function activateTopic(topic) {
    const target = topicHref(topic);
    const current = location.hash || '#/';
    if (current === target) {
      if (topic === 'home') {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      }
      return;
    }
    location.hash = target;
  }

  function bindChrome() {
    const tabsEl = byId('topic-tabs');
    if (tabsEl) {
      tabsEl.addEventListener('click', (e) => {
        const tab = e.target.closest('.topic-tab');
        if (!tab) return;
        activateTopic(tab.dataset.topic);
      });

      tabsEl.addEventListener('keydown', (e) => {
        const tabs = [...tabsEl.querySelectorAll('.topic-tab')];
        const idx = tabs.indexOf(document.activeElement);
        if (idx < 0) return;
        let next = -1;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next < 0) return;
        e.preventDefault();
        tabs[next].focus();
        activateTopic(tabs[next].dataset.topic);
      });
    }

    const bar = document.querySelector('.topicbar');
    const prev = byId('topic-prev');
    const next = byId('topic-next');
    const moveTabs = (dir) => {
      if (!bar) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      bar.scrollBy({ left: dir * Math.max(180, bar.clientWidth * 0.6), behavior: reduce ? 'auto' : 'smooth' });
    };
    if (prev) prev.addEventListener('click', () => moveTabs(-1));
    if (next) next.addEventListener('click', () => moveTabs(1));
    if (bar) bar.addEventListener('scroll', updateTopicScroll, { passive: true });

    let resizeRaf = 0;
    window.addEventListener('resize', () => {
      if (resizeRaf) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        updateTopicScroll();
        updateProgress();
      });
    });

    window.addEventListener('scroll', () => {
      if (progressRaf) return;
      progressRaf = window.requestAnimationFrame(updateProgress);
    }, { passive: true });

    const themeSelect = byId('theme-select');
    if (themeSelect) {
      themeSelect.addEventListener('change', () => applyTheme(themeSelect.value, { persist: true, notify: true }));
    }

    window.addEventListener('storage', (e) => {
      if (e.key === THEME_KEY && e.newValue && THEMES[e.newValue] && e.newValue !== state.theme) {
        applyTheme(e.newValue, { persist: false });
      }
    });

    window.addEventListener('hashchange', () => render());
  }

  /* ---------- manifest loading & boot ---------- */

  function renderManifestError() {
    const view = byId('view-root');
    if (!view) return;
    const msg = state.loadError && state.loadError.message ? state.loadError.message : 'Lỗi không xác định';
    view.setAttribute('aria-busy', 'false');
    view.innerHTML = `<section class="state" role="alert">
      <div class="state-mark" aria-hidden="true">!</div>
      <h1 class="state-title">Chưa tải được bản tin</h1>
      <p class="state-text">Không đọc được <code>data/manifest.json</code> (${esc(msg)}). Nếu bạn vừa chạy quy trình bản tin, hãy thử lại. Nếu đang mở tệp trực tiếp từ ổ đĩa, hãy phục vụ thư mục <code>www</code> qua HTTP.</p>
      <code class="state-code">npx serve www
# rồi mở http://localhost:3000/ai-news-daily/</code>
      <div class="state-actions">
        <button class="btn btn-primary" type="button" id="retry-manifest">Thử lại</button>
        <a class="btn" href="../index.html">Về trang chủ YUNIE</a>
      </div>
    </section>`;
    setDocumentTitle(`Chưa tải được bản tin — ${SITE_NAME}`);
    const btn = byId('retry-manifest');
    if (btn) btn.addEventListener('click', () => loadManifest(true));
    announce('Chưa tải được bản tin.');
  }

  async function loadManifest(isRetry = false) {
    state.loadError = null;
    const view = byId('view-root');
    if (isRetry && view) {
      view.setAttribute('aria-busy', 'true');
      view.innerHTML = '<p class="loading-note" role="status">Đang tải lại bản tin…</p>';
    }

    let data;
    try {
      const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
      if (!data || !Array.isArray(data.articles)) throw new Error('manifest thiếu danh sách bài');
    } catch (err) {
      state.loadError = err;
      renderManifestError();
      return;
    }

    state.manifest = data;
    setCategories(Array.isArray(data.categories) && data.categories.length ? data.categories : DEFAULT_CATEGORIES);
    state.regionById = { ...REGION_FALLBACK };
    if (Array.isArray(data.regions)) {
      for (const r of data.regions) state.regionById[r.id] = { ...(REGION_FALLBACK[r.id] || {}), ...r };
    }
    state.articleCache.clear();
    state.homeVisible = PAGE_SIZE;
    state.rawLang = 'all';
    state.rawVisible = RAW_PAGE_SIZE;
    state.topicLimits = {};

    updateHeader();
    renderFooter(data);
    await render();
  }

  function init() {
    initTheme();
    bindChrome();
    loadManifest();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
