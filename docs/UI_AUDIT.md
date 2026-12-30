# AI Thời Đại — UI Audit

**Purpose:** Record the actual state of the application before visual implementation.
**Rule:** Findings below were populated from the repository (source + Playwright baseline), not from assumptions.

## 1. Audit rules
- Inspected the full application structure before editing: `www/ai-news-daily/{index.html,styles.css,app.js,data/*}`, `tests/e2e/ai-news-daily.spec.ts`, `playwright.config.ts`.
- All five existing themes and exact IDs/keys were identified from `index.html` (`#theme-select` options) and `styles.css` (`html[data-theme='…']`).
- Theme switching, CSS scope, shared components, routing, data contracts, assets and responsive behavior inspected.
- Baseline screenshots captured before changes with `scripts/ai-news-daily/visual-audit.mjs` into `docs/ui-baseline/` (35 JPG + `metrics.json`).
- Defects are recorded separately from proposed improvements.
- No application code was modified during the inventory. Only docs/plan/audit-script/baseline artifacts were added.

## 2. Theme inventory

| # | Exact name (label in picker) | ID/key | Main files | Existing identity (measured baseline) | Light/dark support |
|---|---|---|---|---|---|
| 1 | Broadsheet · Báo giấy (default) | `broadsheet` | `styles.css` `:root` + base layer | Warm paper `#f4efe5`, ink `#181512`, red accent `#b3261e`; Newsreader + Be Vietnam Pro; centered masthead; 2-col lead; sticky right `.home-side` ≥1100px; dotted paper background; 3px double rule | Light only (art-directed print) |
| 2 | Đèn đêm · Tối | `midnight` | `styles.css` `html[data-theme='midnight']` | Deep navy `#0d1424`/`#16223b`, cream `#f4ecdc`, gold `#e2b65f`; Playfair Display; single-column lead; 3-col `.side-list`; 3-col `.home-side` gold-topped cards; `color-scheme: dark` | Dark |
| 3 | Tạp chí · Hiện đại | `magazine` | `styles.css` `html[data-theme='magazine']` | Warm white `#faf7f2`, indigo `#4f46e5`, teal link `#0f766e`; Fraunces + Plus Jakarta Sans; single-column cover lead; 2-col mosaic `.side-list`; 3-col `.home-side`; large radii (18–20px) | Light |
| 4 | Kỹ thuật · Tối giản | `terminal` | `styles.css` `html[data-theme='terminal']` | Cool gray `#eef1f5`, blue `#1d4ed8`; Space Grotesk; sticky LEFT sidebar (`grid-template-areas: side main`, 300px/1fr ≥1081px); media hidden in cards/lead; square/crisp geometry (`--radius: 0px`) | Light (technical) |
| 5 | Huyền bí · Vũ trụ | `cosmos` | `styles.css` `html[data-theme='cosmos']` | Deep navy `#070b1a`/`#111a3a`, lavender `#c9a6ff`, star gold `#f2d68a`, cyan link `#8ee3ff`; Cormorant Garamond + Manrope; centered portal lead; text-only numbered 3-col side list; 4-up `.latest-grid`; 3-col `.home-side`; gradient text + glass/gradient cards + star field | Dark |

Exact option labels from `index.html`: `Broadsheet · Báo giấy`, `Đèn đêm · Tối`, `Tạp chí · Hiện đại`, `Kỹ thuật · Tối giản`, `Huyền bí · Vũ trụ`.
Font loading: one `link#theme-fonts` element, href set per theme by `app.js` (Broadsheet uses the default document fonts, no external font link). `meta[name="theme-color"]`: midnight `#0d1424`, cosmos `#070b1a`.

## 3. Application inventory

| Area | Actual implementation | Files/selectors | Risks/notes |
|---|---|---|---|
| App entry point | Static shell loading `styles.css`, `app.js` (classic script), `data/manifest.json`; SPA rendered into `#view-root` | `www/ai-news-daily/index.html`, `app.js` | Must keep all IDs/hooks used by `app.js` and tests |
| Theme selection/state | `<select id="theme-select" class="theme-select">` inside `.topicbar-tools` at right of sticky `.topicbar-inner`; `html[data-theme]`; persisted in `localStorage['ai-news-daily:theme']`; validates ID, falls back to default | `index.html`, `app.js` `THEMES`/`applyTheme`; `styles.css` theme blocks | Theme changes must not reset route; picker label `Giao diện` must remain visible at all widths; select width ≥110px |
| Homepage | `#/` → `.lead-grid` (`.lead-main` + `.lead-side > .side-list`), `.ticker`, `.home-body` (`.home-main` with `.latest-grid` + `.latest-rows` + `#raw-section`, `.home-side` with `.panel`s), `.site-footer` | `app.js` `renderHome`, `styles.css` 807–1419 | Spec order requires raw/News Wire after home-body and before footer (already so); DOM order `utility-bar > masthead > topicbar > lead > ticker > home-body > raw-section > footer` |
| Category/list pages | `#/chu-de/<id>` → `.topic-view` (`.topic-head`, `.topic-feature`, `.topic-grid`), optional related section | `app.js` `renderTopic`, `styles.css` 1420–1553 | Topic color via `--topic-color` from manifest `categories[].color` |
| Article detail | `#/bai/<id>` → `.article-layout` (`.article-main` + `.article-side`), `.article-head`, `.article-hero`, `.article-body`, `.article-side` (`.quick-brief` toggle + `.about-box` / side cards), `.related` | `app.js` `renderArticle`, `styles.css` 1554–2139 | `.article-hero img` must stay visible at every width; `.article-title` must equal manifest title; quick brief default hidden with `aria-expanded` toggle (`Hiện tóm tắt`/`Ẩn tóm tắt`) |
| Original News / News Wire | `#raw-section` sibling after `.home-body`; `.raw-head`, `.raw-filters` chips (`data-raw-lang`, `aria-pressed`), `.raw-grid` with 12 `.raw-card` initial, `#raw-progress` (`Đang hiển thị N/M bài`), `.raw-more` load more; empty state `.raw-empty` | `app.js` `rawSectionHtml`, `rawCard`; `styles.css` 5506–6060 | Keep `#raw-progress` format, 12-card page size, filter state, pagination; grid 3→2 cols ≤1080→1 col ≤680 (test checks 1 col at 375) |
| Raw article | `#/bai/<raw id>` → raw notice `.raw-notice` (`Bài gốc chưa dịch`, `.raw-pill` first `Chưa dịch`, `.about-title` `Thông tin bài gốc`, `.raw-notice-cta` `Đọc bài gốc` `target=_blank`), no quick brief / no `.article-hero` | `app.js` `renderRawArticle`; `styles.css` 5859–6050 | Original-language body font fallback; long CJK titles have `:lang()` rules |
| Archive/edition | No separate archive route; edition/date metadata lives in the utility bar (`#utility-date`, `#utility-updated`), `manifest.edition`, `manifest.generatedAt`, footer | `app.js` header/footer render | Not in scope to add routes |
| Navigation | Sticky `.topicbar-wrap` with scrolling `.topicbar` tabs (`.topic-tab[aria-selected]`, counts) + `.topicbar-tools` (theme picker); masthead brand links to `#/`; footer category links | `index.html`, `app.js`; `styles.css` 214–536 | `.topicbar-wrap` must remain sticky; tabs + picker in one row; picker right of tabs |
| Sidebar | Home: `.home-side` sticky (broadsheet) / 3-col (midnight, magazine, cosmos) / left sticky column (terminal); Article: `.article-side` sticky right 290px (broadsheet) / 2-col grid (cosmos) / static in others | `.panel`, `.quick-brief`, `.about-box`; `styles.css` theme blocks | Sidebar must stay subordinate to main content |
| Footer | `.site-footer` with `.footer-top`, `.footer-brand`, source list, region list, `.footer-bottom` | `styles.css` 2140–2427 | Quiet separation, theme tokens |
| Search/filters | No free-text search in app; filters are News Wire language chips (`.raw-chip`) and "Xem thêm" pagination `.btn` | `app.js` raw handlers | Do not invent search contract; keep chip semantics |
| Data/API contracts | Static JSON in `www/ai-news-daily/data/` (`manifest.json`: `version, site, generatedAt, lastScanAt, edition, translation, categories, regions, sources, articles, stats, rawArticles, raw`); article fields include `id,title,dek,content,bodyHtml?,category,source{id,name},publishedAt,url,originalUrl,lang,...` | `data/manifest.json`; `app.js` data helpers | No schema/field renames; no data edits for visual work |
| GitHub Pages routing/base path | Hash routing (`#/`, `#/chu-de/<id>`, `#/bai/<id>`); all page assets referenced relatively (`./styles.css`, `./app.js`, `./data/manifest.json`), served from `/ai-news-daily/` under `www/` | `index.html`, `app.js` | No root-absolute URLs; must work under subpath |

## 4. Baseline screenshot matrix

Captured with Chromium (Playwright), server `npx serve www -l 3000`, base `http://localhost:3000/ai-news-daily/`, baseline commit `241555c`. Each theme is a fresh browser context with `localStorage['ai-news-daily:theme']` set before load. Representative content: article `wired-aa2d3172` (majority category), topic `products`, raw article `ieee-2d95b016`. All 35 files live in `docs/ui-baseline/`, metrics in `docs/ui-baseline/metrics.json`.

| Theme | Desktop 1440 (home) | Tablet 768 (home) | Mobile 390 (home) | Article 1280 | News Wire 1280 | Topic 1280 | Raw article 1280 |
|---|---|---|---|---|---|---|---|
| Broadsheet | `broadsheet-home-1440.jpg` | `broadsheet-home-768.jpg` | `broadsheet-home-390.jpg` | `broadsheet-article-1280.jpg` | `broadsheet-news-wire-1280.jpg` | `broadsheet-topic-1280.jpg` | `broadsheet-raw-article-1280.jpg` |
| Midnight | `midnight-home-1440.jpg` | `midnight-home-768.jpg` | `midnight-home-390.jpg` | `midnight-article-1280.jpg` | `midnight-news-wire-1280.jpg` | `midnight-topic-1280.jpg` | `midnight-raw-article-1280.jpg` |
| Magazine | `magazine-home-1440.jpg` | `magazine-home-768.jpg` | `magazine-home-390.jpg` | `magazine-article-1280.jpg` | `magazine-news-wire-1280.jpg` | `magazine-topic-1280.jpg` | `magazine-raw-article-1280.jpg` |
| Terminal | `terminal-home-1440.jpg` | `terminal-home-768.jpg` | `terminal-home-390.jpg` | `terminal-article-1280.jpg` | `terminal-news-wire-1280.jpg` | `terminal-topic-1280.jpg` | `terminal-raw-article-1280.jpg` |
| Cosmos | `cosmos-home-1440.jpg` | `cosmos-home-768.jpg` | `cosmos-home-390.jpg` | `cosmos-article-1280.jpg` | `cosmos-news-wire-1280.jpg` | `cosmos-topic-1280.jpg` | `cosmos-raw-article-1280.jpg` |

Baseline numeric evidence (from `metrics.json`):

| Measurement | Broadsheet | Midnight | Magazine | Terminal | Cosmos | Spec target |
|---|---|---|---|---|---|---|
| `.brand-name` @1440 | 85.6px | 86.4px | 86.4px | 86.4px | 86.4px | 40–48px |
| `.brand-name` @390 | 50.7px (clamp 2.7rem–3.6rem) | 46.8px | 46.8px | 46.8px | 46.8px | 30–36px |
| `.lead-title` @1280–1440 | 53–68.8px | 53–64px | 53–64px | ~53–64px | 53–64px | 36–44px |
| `.lead-title` @390 | 33.6px | 32.8–36.7px | 36.8px | ~33.6px | 32.8px | 28–34px |
| `.section-title` | 32–36px (also at 390) | 32–36px | 32–36px | 32–36px | 32–36px | 24–28 / 21–24px |
| `.article-title` @1280 | 58.88px | 58.88px | 58.88px | 58.88px | 58.88px | 36–44px |
| Body / article body font | 16 / 17.92px | 16 / 17.92px | 16 / 16.32px | 16 / 16.32px | 16 / 19.84px | 16–18 / 16–17px |
| Card radius `.story-card` / `.panel` | 16 / 16px | 16 / 16px | 18 / 18px | 8 / 8px | 18 / 18px | 0–4px editorial |
| Lead media radius | 20px (14 @390) | 12px | 0px | 0px | 26px | 2–6px |
| `.raw-card` radius | 16px | 14px | 18px | 8px | 18px | 0–4px |
| `.raw-chip` / `.raw-pill` radius | 999px | 999px | 999px | 7px | 999px | 4–8px controls |
| `.btn` radius | 999px | 999px | 999px | 999px | 999px | 4–8px controls |
| Card hover lift | `translateY(-4px)` + shadow | same | same | same | same | none (border/color only) |
| Container | 1320px + gutter clamp(16,3vw,34) | same | same | same | same | ~1240px |
| Home columns | main 852 / side 426 (sticky side) | 1 col, side below | 1 col, side below | side 300 left / main 992 | 1 col, side below | lead / home 70/30 where 2-col |
| Article reading width | 710px | 793px | 780px | 753px | 681px | 680–760px |
| Horizontal overflow / console errors / failed requests | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 |

Semantic tokens (`--bg-page`, `--bg-surface`, `--bg-elevated`, `--text-*`, `--accent-primary/secondary`, `--border-*`, `--focus-ring`, `--status-*`, `--link-hover`) are **empty** in baseline for all 5 themes (only `--link` exists). This is the baseline token gap.

Baseline theme-layout signatures that tests assert and that must be kept (test lines 307–560):
- `midnight`: `.panel` background-color not transparent, card radius ≠ 0, border-top-width > 0; `.lead-grid` 1 col; `.side-list` 3 cols; `.home-side` 3 cols.
- `magazine`: `.lead-grid` 1 col; `.side-list` 2 cols grid (first item spans); `.home-side` 3 cols; `.article-side` grid static.
- `terminal`: `.home-body` grid 2 cols with areas `side main` (side left, sticky); card/row media `display:none`; side left of main; `.side-list` 3 cols; `.home-side` sticky.
- `cosmos`: `.lead-main` centered text; `.lead-media` 16/9; `.side-list` 3 cols; side thumb hidden; `.latest-grid` 4 cols; `.home-body` 1 col; `.home-side` 3 cols; `.article-side` grid 2 cols static.
- `broadsheet`: `.lead-grid` 2 cols; sticky right `.home-side` ≥1100px × ≥880px height.
- All: `--paper` value per theme must remain exactly as declared in theme roots; theme fonts strings in `link#theme-fonts` (`Playfair+Display`, `Fraunces`, `Space+Grotesk`, `Cormorant+Garamond` + `Manrope`); header contracts (see §6).

## 5. Findings log

| ID | Theme(s)/page | Finding | Severity | Evidence | Proposed action | Status |
|---|---|---|---|---|---|---|
| AUD-001 | All | Required semantic token contract missing: 15 semantic roles resolve to empty; components read legacy `--paper/--ink/...` directly | High | `metrics.json` `tokens.bgPage=""` … `tokens.focusRing=""` for all themes | Define semantic tokens on `:root` + all 5 `html[data-theme]` blocks; map legacy tokens onto them | Open |
| AUD-002 | All | Masthead wordmark is oversized (85.6–86.4px desktop, 46.8–50.7px mobile vs 40–48/30–36) and steals hierarchy from the Lead Story | High | metrics `brand.fontSize`; `styles.css:5160-5164`, `5417` | Token-driven `--text-masthead` clamp, remove text-shadow | Open |
| AUD-003 | All | Lead headline too large at desktop (53–68.8px vs 36–44) and section titles don't scale on mobile (32–36px vs 21–24) | High | metrics; `styles.css:5208-5214, 5190-5193, 5425` | Bind `.lead-title`, `.section-title`, `.brand-name` etc. to scale tokens | Open |
| AUD-004 | All | Article headline 58.9px at 1280 (spec 36–44); article reading width 793/780/753px exceeds 760 max (broadsheet 710, cosmos 681) | Medium | metrics article; `styles.css:5321-5339` | Clamp `.article-title` token; set `.article-body` max-width within 680–760px | Open |
| AUD-005 | All | Card/panel geometry is generic SaaS: radii 14–18px, shadows, hover `translateY(-4px)`; magazine 18px; cosmos 18px | High | metrics radii; `styles.css:5253-5266, 5367-5391, 5985-6026` | Flatten surfaces: editorial radius 0–4px, image 4px, controls 6px; remove card shadows and lift; hover = accent color/border only | Open |
| AUD-006 | All | Pill-heavy controls: `.btn`, `.raw-chip`, `.raw-pill`, `.raw-count`, `.lang-chips li` use 999px radius (except terminal) | Medium | `styles.css:5154, 5286, 5565, 5605, 5683, 5993` | Rectangular editorial controls with `--radius-control`; neutral language pills (no accent pill decoration) | Open |
| AUD-007 | All | Decorative effects: masthead `border-image` gradient, brand `text-shadow`, sticky nav `backdrop-filter: blur(14px)` + box-shadow, body radial/gradient washes | Medium | `styles.css:5139-5144, 5158, 5163, 5170-5176`; gradients listed in baseline `body.background-image` | Remove gradient border/blur/shadow; flat page background with theme-specific restrained texture only | Open |
| AUD-008 | Cosmos | Gradient text (`background-image: linear-gradient(...)` + `-webkit-text-fill-color`), glass/gradient cards, gradient ticker/panels, text-shadow glow on brand/headings, dense starfield washes | High | `styles.css:4228-4234, 4257, 4321, 4348, 4480, 4509, 4543, 4591, 4607, 4686, 4723, 4825, 4866`; screenshot `cosmos-home-1440.jpg` | Art-directed dark astronomy: flat surfaces, solid text colors, sparse star accents only, no glow/glass/gradient images | Open |
| AUD-009 | Broadsheet | Lead grid ratio 1.55fr/0.9fr (~63/37) instead of ~70/30; `.home-body` uses 8fr/4fr (not exact 70/30); container 1320 vs 1240 | Medium | metrics; `styles.css:5127-5129, 5197-5199, 1073-1076` | Container 1240px; lead 7fr/3fr; home-body 7fr/3fr with gap 32px | Open |
| AUD-010 | All (home) | Ticker is a heavy inverted rounded pill with pulsing dot animation (`ticker-pulse`) and large margins | Medium | `styles.css:5236-5246, 1017-1029`; screenshot | Compact flat strip with top/bottom hairline, static label (no animation/dot), no pill radius, reduced-motion safe | Open |
| AUD-011 | All (home sidebar) | Sidebar panels use shadow cards; broadsheet `.mast-note` is a bordered rounded chip; side titles repeat identical heavy card framing | Medium | `styles.css:5166, 5292-5303`; screenshots | Flatten sidebar modules to editorial blocks (top rule + dividers, no shadow); keep subordinate scale | Open |
| AUD-012 | All (News Wire) | News Wire is a 3-col card grid (boxed, shadowed, translateY(-3px) hover), visually disconnected from editorial rows; accent pill badges | Medium | `styles.css:5634-5653, 5679-5694, 5814-5820`; `*-news-wire-1280.jpg` | Headline-led two-column list (2 cols desktop, 1 col ≤680) with subtle dividers, flat rows, neutral labels; DOM/data contract untouched | Open |
| AUD-013 | All (hero/article) | `.lead-media` radius 20px and `box-shadow`; `.article-hero-media` radius 18px + shadow; `.article-body` images 14px | Low | metrics leadMediaRadius; `styles.css:5202-5207, 5333, 5350` | Radius tokens (image 4px; cosmos 4px), no shadow; keep images and 16/9 framing | Open |
| AUD-014 | All | Focus indicator relies on `outline: 2px solid var(--accent)` on generic `:focus-visible`; no `--focus-ring` role; some interactive custom controls lack per-theme focus styling | Medium | `styles.css:104-107, 268-271`; metrics `focusRing=""` | Add `--focus-ring` per theme and consistent `:focus-visible` ring (2px + offset 2px) incl. controls, links, inputs; verify contrast | Open |
| AUD-015 | All (quick brief) | Quick brief is shadowed card with accent left bar and 999px pill toggle; cosmos overrides use glass/gradient-like surfaces | Low | `styles.css:2753-2884, 5352`; screenshot | Flat panel using surface + 1px border; toggle uses control radius; brief defaults hidden/toggle unchanged | Open |
| AUD-016 | All (masthead/utility) | Utility bar language chips are 999px pills; mono 10px; fine, but masthead side box (`mast-note`) is boxed decoration | Low | `styles.css:205-212, 5166` | Rectangular language chips (radius 4px); masthead note becomes plain stacked meta (no box) | Open |
| AUD-017 | Terminal | Layout identity (left sticky sidebar, text-first) is good, but cards still have radius 8px and shadow rules inherited from premium layer; no tokens for sidebar width | Low | metrics; `styles.css:3914-3959, 5379-5385` | Crisp radius ≤4px (0 for editorial), keep left sticky sidebar + hidden media; grid `300px / 1fr` ≤1080 stacks | Open |
| AUD-018 | Magazine | Identity (cover lead, Fraunces, indigo/teal) is distinct, but 18px card radii, pill tabs (`::after` / topic-tab), shadowed cards make it look like generic SaaS rather than a magazine | Medium | metrics; screenshot `magazine-home-1440.jpg`; `styles.css:3376, 3319, 5373-5378` | Keep cover lead + mosaic side list; reduce radii to editorial 4px, flat surfaces, rectangular selected tab underline, no shadows | Open |
| AUD-019 | Midnight | Identity (dark navy/gold, Playfair) good, but gold-top cards have hover lift/shadows and 16px radius; glows in body | Low | screenshot `midnight-home-1440.jpg`; `styles.css:2928, 5367-5372` | Flat gold-top rules (`border-top: 2px solid var(--accent-primary)`), radius 2px, no glow/lift; keep 3-col side/home-side | Open |
| AUD-020 | All | Metadata scale below 12px in places (card-dek 12px, meta 10–11.5px, tagline 8.5–10px) and `card-dek`/`row-dek` too small on mobile (12px) | Medium | `styles.css:1143-1160, 1200-1215, 5434`; CSS grep | Introduce `--text-meta: 12px` floor for metadata; summary 14–16px desktop / 14–15 mobile; tagline 11–12px | Open |
| AUD-021 | All | Static ticker scroll is okay but `overflow-x: auto` track has no visible affordance and long labels use 12.5px; no ARIA label on ticker region (verify) | Low | `app.js` ticker markup; `styles.css:1031-1069` | Keep static scroll (no auto-animation); 12–13px meta floor; preserve reduced-motion | Open |
| AUD-022 | All | Baseline has 0 overflow and 0 console/page errors at all 6 viewports × 5 themes — must remain true after redesign | Info | `metrics.json` `viewportMatrix` | Re-run `visual-audit.mjs` and e2e at 360/375/390/768/1024/1280/1440 after changes | Open |

## 6. Contract and regression inventory

**Theme identifiers, labels, persistence**
- IDs (order in `<select>`): `broadsheet`, `midnight`, `magazine`, `terminal`, `cosmos`. Labels as in §2.
- Default: `broadsheet`. Persistence key: `localStorage['ai-news-daily:theme']`. Invalid stored value → fallback default. `html[data-theme]` attribute is the CSS scope. `meta[name="theme-color"]` updated per theme.
- Fonts: `link#theme-fonts` href built per theme; strings `Playfair+Display:wght@600;700;800`, `Fraunces`, `Space+Grotesk`, `Cormorant+Garamond` + `Manrope`; broadsheet has no external link.

**Routes and hash routing**
- `#/` home; `#/chu-de/<categoryId>` topic; `#/bai/<articleId>` article (also raw article IDs); unknown hash → home/not-found state rendered by `app.js`. Back/forward handled by `hashchange`; theme change must not navigate.
- Deep links tested: `#/bai/wired-aa2d3172`, `#/bai/ieee-2d95b016`, `#/chu-de/products`.
- `relative assets`: `./styles.css`, `./app.js`, `./data/manifest.json`, images from manifest URLs (remote) — no leading `/ai-news-daily` absolute paths in app code.

**JSON schemas / required fields (do not alter)**
- `manifest.json`: `version, site, generatedAt, lastScanAt, edition, translation, categories[{id,name,short,description,color}], regions, sources, articles[], stats, rawArticles[], raw`.
- Article fields used by UI/tests: `id, title, dek, category, source{id,name}, publishedAt, lang, content/bodyHtml, originalUrl, url, image{...}` etc. Raw article: `contentSource: 'feed'`, `lang`, `originalUrl`.
- Manifest/state behavior: read-only fetch; no localStorage state beyond theme (verify: `app.js` stores only theme + maybe nothing else).

**Data loading, error, empty states**
- `#view-root` shows loading state then content; fetch failure renders an error state with retry (`.state-*` / `.error-*`); empty category/list renders `.latest-empty` / `.raw-empty`; raw empty filter state `.raw-empty`; `.btn` used for retry/load-more.
- States are styled with `--bg-surface`, `--border-*`, `--text-*`, `--status-danger` where applicable (must keep behavior).

**Existing browser support assumptions**
- Modern evergreen browsers (Chromium-based Playwright); CSS uses `color-mix()`, `clamp()`, `:focus-visible`, `aspect-ratio`, CSS grid/flex, `-webkit-line-clamp`. No IE. `color-scheme: dark` on midnight/cosmos. Reduced-motion supported.
- No frameworks/bundlers; plain static files.

**Header / test contracts that must not regress** (from `tests/e2e/ai-news-daily.spec.ts`)
- `.utility-inner` has exactly 2 direct children (`#utility-date` and `.utility-right`); no `#theme-select` inside `.utility-bar`; utility bar height ≤42px desktop and ≤62px at ≤680px; `.masthead .brand-name` text `AI Thời Đại`; `.topicbar-wrap` `position: sticky`; `.topicbar-tools` inside `.topicbar-inner` (same flex row at right, tabs left; picker inside the bar row, right of the tabs); `#theme-select` width ≥110px and fully inside the viewport; `.theme-picker-label` visible with text `Giao diện` at every tested width (390 included); `.article-hero img` visible at 360/390/768/1280; `.raw-section` immediately after `.home-body`; `.raw-grid` 1 col at 375; 12 `.raw-card` initial; `#raw-progress` text `Đang hiển thị N/M bài`; `.raw-chip[data-raw-lang]` with `aria-pressed`; raw article has no `#quick-brief-toggle`, no `.article-hero`, `.raw-notice-title` = `Bài gốc chưa dịch`, `.raw-pill:first` = `Chưa dịch`, `.about-title` = `Thông tin bài gốc`, `.raw-notice-cta` = `Đọc bài gốc` with `target="_blank"`; article `.article-title` equals manifest title; quick brief toggle texts; `overflowX ≤ 2` at 375/768/1280.

## 7. Audit completion checklist

- [x] All five themes identified from source.
- [x] Theme IDs/keys recorded exactly.
- [x] Relevant files and selectors mapped.
- [x] Main pages and interactive states inventoried.
- [x] Baseline screenshots captured (35 JPG + metrics.json).
- [x] Data and routing contracts documented.
- [x] Existing functional risks recorded (none failing at baseline; contracts listed).
- [x] Findings prioritized (AUD-001…022).
- [x] Implementation plan mapped to actual code (see `.agent/plans/ai-news-daily-design-upgrade/plan.md`).

## 8. Audit summary

**Date:** 2026-12-29
**Commit/branch:** baseline `241555c` (working tree: only docs/plans/audit script/baseline added)
**Auditor:** OpenCode agent (automated audit + source reading)
**Five themes verified:** yes — `broadsheet`, `midnight`, `magazine`, `terminal`, `cosmos`
**Critical findings:** 0 (none block release; no overflow/console/asset errors at baseline)
**High-priority findings:** AUD-001 (semantic tokens missing), AUD-002 (oversized masthead), AUD-003 (oversized lead/section scale), AUD-005 (generic SaaS card geometry/shadows/lift), AUD-008 (cosmos glow/gradient/glass excess)
**Known limitations:** No free-text search, no separate archive route (not part of product); baseline auth network fonts depend on Google Fonts availability (no failed requests observed); screenshots are Chromium-only.
**Recommended implementation order:** tokens → base typography/spacing/surfaces → per-theme layouts & identity refinements → ticker/sidebar → News Wire → responsive (1440→360) → a11y/focus/reduced-motion → update design assertions → full e2e + after audit.
