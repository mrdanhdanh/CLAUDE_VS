# AI Thời Đại — Visual Regression and Release Checklist

**Purpose:** Prove that all five themes and major pages meet the approved design baseline (`DESIGN_SPECIFICATION.md`) without functional regressions.

## 1. Verification rules
- Test the actual application, not isolated mockups alone.
- Use consistent representative data and viewport sizes (real `www/ai-news-daily/data/manifest.json`; stress data injected at the network layer only, never written to disk).
- Compare before/after screenshots at matching dimensions.
- Test all five themes independently.
- Record failures honestly; do not mark untested items as passed.
- Separate visual differences that are intentional from regressions.

## 2. Release/test report summary

- **Release/commit:** working tree on top of `241555c` (baseline). No commit was created by this task; `git diff --stat` = `styles.css +4505` (append-only layer), `app.js 1 line` (h2→h1), `tests/e2e/ai-news-daily.spec.ts 38 lines` (intentional geometry assertions + comments).
- **Date:** 2026-12-29 baseline audit; implementation and first verification pass 2026-12-29; final CSS tweaks + full re-verification 2026-12-30 (local, UTC+7).
- **Environment/browser:** Windows, Node v22.22.2, Playwright 1.62.1 (bundled Chromium, headless), static serve `npx serve www -l 3000` → `http://localhost:3000/ai-news-daily/` (sub-path serve, equivalent to a GitHub Pages project site).
- **Themes tested:** all five — `broadsheet` (default), `midnight`, `magazine`, `terminal`, `cosmos`.
- **Pages tested:** Homepage (`#/`), Category (`#/chu-de/products`, empty variant `#/chu-de/policy`), Article (`#/bai/wired-aa2d3172`), News Wire (homepage `#raw-section`, raw article `#/bai/ieee-2d95b016`, raw article without body `#/bai/yonhap-bf38e227`), loading/error/empty states, footer (style + contrast).
- **Viewports tested:** 1440, 1280, 1024, 768, 390, 360 (all themes × all sizes), plus 375 in the Playwright e2e suite, 320px reflow and 200% text-size checks.

**Evidence index**

| Evidence | Path |
|---|---|
| Baseline (before) screenshots + metrics | `docs/ui-baseline/` — 35 JPG + `metrics.json` |
| After screenshots + metrics (refreshed after final CSS) | `docs/ui-after/` — 35 JPG + `metrics.json` |
| Detail measurements + fold screenshots (after final CSS) | `docs/ui-after/detail/` — `detail-metrics.json` + 26 JPG |
| Content-stress screenshots | `docs/ui-after/stress/` — 19 JPG |
| Contrast / a11y / keyboard / reduced-motion / 120-run sweep | `docs/ui-after/verify-static.json` |
| Content stress, states, multilingual raw list | `docs/ui-after/verify-stress.json` |
| Side-thumbnail reset + extreme article images | `docs/ui-after/verify-followup.json` |
| 200% text zoom + 320px reflow | `docs/ui-after/verify-reflow.json` |
| Hover states, disabled rules, theme switch vs. filter state | `docs/ui-after/verify-states.json` |
| Capture/metrics script | `scripts/ai-news-daily/visual-audit.mjs` |
| Automated e2e suite | `tests/e2e/ai-news-daily.spec.ts` (8 tests) |

## 3. Theme/page matrix

Legend: **Pass** = rendered with real manifest data at the stated widths, visually inspected via screenshots, and checked for overflow/console/asset errors. Every theme's homepage was captured at 1440/768/390; category, article, News Wire section and raw article at 1280; article folds also at 390; raw article via the 120-run sweep at 6 widths.

### 3.1 Required regression matrix (spec §14)

Desktop = 1440 + 1280 + 1024; Tablet = 768; Mobile = 390 + 360 (plus 375 e2e, 320 reflow, 200% text). Light/dark = the theme's native surface mode (the product has one appearance per theme, no in-theme light/dark toggle; `color-scheme` is `light` for broadsheet/magazine/terminal and `dark` for midnight/cosmos). All cells were executed against the real app.

| Theme | Desktop | Tablet | Mobile | Light/Dark | Homepage | Article | News Wire |
|---|---|---|---|---|---|---|---|
| Broadsheet | Pass | Pass | Pass | Light — Pass | Pass | Pass | Pass |
| Midnight | Pass | Pass | Pass | Dark — Pass | Pass | Pass | Pass |
| Magazine | Pass | Pass | Pass | Light — Pass | Pass | Pass | Pass |
| Terminal | Pass | Pass | Pass | Light — Pass | Pass | Pass | Pass |
| Cosmos | Pass | Pass | Pass | Dark — Pass | Pass | Pass | Pass |

Per-theme matrix checks required by §14: typography + line wrapping (metrics + stress long multilingual headlines), image crop + fallback (16:9 frames, magazine 21:9 desktop cover, missing/wide/tall images), layout shift (structural aspect-ratio/fixed control sizing; numeric CLS not instrumented), active/hover/focus/disabled states (selected chips/tabs/theme, hover color/border only, 2px focus ring, `topic-scroll:disabled` rule checked, `.btn[disabled]` styled), long headlines + multilingual, empty/loading/error states, theme switching without route/content/filter loss (`verify-states.json`).

| Theme | Homepage | Category | Article | News Wire | Archive | Footer |
|---|---|---|---|---|---|---|
| Broadsheet (`broadsheet`) | Pass | Pass | Pass | Pass | N/A¹ | Pass² |
| Đèn đêm (`midnight`) | Pass | Pass | Pass | Pass | N/A¹ | Pass² |
| Tạp chí (`magazine`) | Pass | Pass | Pass | Pass | N/A¹ | Pass² |
| Kỹ thuật (`terminal`) | Pass | Pass | Pass | Pass | N/A¹ | Pass² |
| Huyền bí (`cosmos`) | Pass | Pass | Pass | Pass | N/A¹ | Pass² |

¹ The product has no separate archive page or archive route; edition/date metadata lives in the utility bar and footer and was verified there. No archive view was invented.
² Footer rendered on every homepage run; footer contrast measured in `verify-static.json` (`footerBrand`, `footerText`, `footerLink`, `footerBottom`) and passes in all themes. There is no dedicated footer screenshot.

Per-theme page evidence:

| Theme | Homepage shots | Category | Article | News Wire / raw |
|---|---|---|---|---|
| broadsheet | `ui-after/broadsheet-home-1440/768/390.jpg`, fold refresh in `detail/broadsheet-home-*`, `detail/detail-metrics.json` | `broadsheet-topic-1280.jpg` | `broadsheet-article-1280.jpg`, `detail/broadsheet-article-390-fold.jpg` | `broadsheet-news-wire-1280.jpg`, `broadsheet-raw-article-1280.jpg` |
| midnight | `midnight-home-1440/768/390.jpg`, `detail/midnight-home-*` | `midnight-topic-1280.jpg` | `midnight-article-1280.jpg`, `detail/midnight-article-390-fold.jpg` | `midnight-news-wire-1280.jpg`, `midnight-raw-article-1280.jpg` |
| magazine | `magazine-home-1440/768/390.jpg`, `detail/magazine-home-*` | `magazine-topic-1280.jpg` | `magazine-article-1280.jpg`, `detail/magazine-article-390-fold.jpg` | `magazine-news-wire-1280.jpg`, `magazine-raw-article-1280.jpg` |
| terminal | `terminal-home-1440/768/390.jpg`, `detail/terminal-home-*` | `terminal-topic-1280.jpg` | `terminal-article-1280.jpg`, `detail/terminal-article-390-fold.jpg` | `terminal-news-wire-1280.jpg`, `terminal-raw-article-1280.jpg` |
| cosmos | `cosmos-home-1440/768/390.jpg`, `detail/cosmos-home-*` | `cosmos-topic-1280.jpg` | `cosmos-article-1280.jpg`, `detail/cosmos-article-390-fold.jpg` | `cosmos-news-wire-1280.jpg`, `cosmos-raw-article-1280.jpg` |

Intentional per-theme differences verified (not regressions):

| Theme | 1440 composition measured | 390 composition measured | Radius card / panel / lead-media / raw-card |
|---|---|---|---|
| broadsheet | lead grid `845.6 / 362.4px` (7fr/3fr), `.home-side` sticky right at ≥1100px & ≥880px height, latest 2 cols, ticker 1240×41.4 | single column, lead 28.62px, side thumbs 56×56 (1:1) | 0 / 0 / 2 / 0 px |
| midnight | single-column lead (1240), 3-col side list, 3-col home-side (402.7px each), latest 2 cols, dark flat page (no body glow) | single column, side thumbs 84×63 (4:3) | 2 / 2 / 4 / 2 px |
| magazine | single-column cover lead with 21:9 media (2.33), 2-col mosaic side list, 3-col home-side, latest 2 cols, selected tab radius 4px | single column, side thumbs 324×182 (16:9), cover lead 16:9 at mobile | 4 / 4 / 4 / 4 px |
| terminal | `.home-body` `300px / 912px`, `grid-template-areas: "side main"`, `.home-side` sticky left; lead/card/row media hidden (0×0), ticker 1240×41.4 | single column text-first, media hidden | 2 / 2 / 0 / 2 px |
| cosmos | centered portal lead (single col 1240), 3-col numbered text-only side list, 4-up latest (298px each), 3-col home-side, flat dark surfaces (`background-image: none`), static sparse stars | single column, lead 31.2px, latest 1 col | 2 / 2 / 4 / 2 px |

Light/dark: `broadsheet` light, `midnight` dark (`color-scheme: dark`), `magazine` light, `terminal` light, `cosmos` dark (`color-scheme: dark`). The inline theme bootstrap in `index.html` was untouched; no flash-of-unstyled theme was introduced.

## 4. Viewport matrix

Cell = theme at viewport. All cells verified with the visual audit (screenshots + overflow/console requests) **and** the technical sweep (home, topic, article, raw article at that width): 24 route checks per theme, 120 total.

| Theme | 1440 | 1280 | 1024 | 768 | 390 | 360 |
|---|---|---|---|---|---|---|
| Broadsheet | Pass | Pass | Pass | Pass | Pass | Pass |
| Midnight | Pass | Pass | Pass | Pass | Pass | Pass |
| Magazine | Pass | Pass | Pass | Pass | Pass | Pass |
| Terminal | Pass | Pass | Pass | Pass | Pass | Pass |
| Cosmos | Pass | Pass | Pass | Pass | Pass | Pass |

- Overflow: `overflowX = 0` in every one of the 120 sweep rows and all 30 viewport-matrix rows; no unclipped element exceeding the viewport by >2px in any run (the only wider element is the intentionally horizontally scrollable `.ticker-track`, clipped by `.ticker`).
- Console/network: 0 console errors, 0 page errors, 0 failed requests, 0 HTTP ≥400, 0 broken images across the 120 sweep rows.
- Per-theme sweep totals (bad rows): broadsheet 0/24, midnight 0/24, magazine 0/24, terminal 0/24, cosmos 0/24.
- 375px: Playwright e2e "no horizontal overflow (>2px) at 375/768/1280 for every theme" passes.
- 320px reflow (below target viewports, WCAG reflow proxy): home + article × 5 themes = 10 runs, `overflowX = 0`, no unclipped overflow (`docs/ui-after/verify-reflow.json`).
- 200% text size (`html { font-size: 200% }`): 5 themes × 1280/390 = 10 runs, `overflowX = 0`, no unclipped overflow.

Measured type/radius matrix at 1440 / 390 (from `docs/ui-after/metrics.json`; 360 values in parentheses where they differ):

| Theme | Brand 1440→390 | Lead 1440→390 | Section 1440→390 | Card title 1440→390 | Meta | Radii (card/panel/media/raw) |
|---|---|---|---|---|---|---|
| broadsheet | 44 → 31.8 (31.2) | 44 → 28.62 (28.08) | 28 → 21.11 (21) | 22.48 → 18 | 12px | 0/0/2/0 |
| midnight | 44 → 31.8 | 44 → 28.62 | 28 → 21.11 | 22.48 → 18 | 12px | 2/2/4/2 |
| magazine | 44 → 31.8 | 44 → 28.62 | 28 → 21.11 | 22.48 → 18 | 12px | 4/4/4/4 |
| terminal | 42 → 28.23 (28) | 42 → 28.23 (28) | 28 → 21.11 (21) | 22.48 → 18 | 12px | 2/2/0/2 |
| cosmos | 44 → 31.8 (31.2) | 44 → 31.2 (28.8) | 28 → 21.11 (21) | 22.48 → 18 | 12px | 2/2/4/2 |

768 specifics (measured, all themes): utility bar 34px, picker 151–159×32px inside the nav row, container content 729.6px, latest 2 cols (356.8px), lead grid single column; terminal/others stack `.home` per theme; no overflow.

360 specifics: brand 31.2px (terminal 28px), lead 28.08px (cosmos 28.8px), section 21px, card 18px, picker 122×28, label 52×9.3, gutter 18px, no overflow.

390 specifics: utility bar height 42.9px (≤62px, top 0 when scrolled to top), masthead 93.3–97px, topic nav 45px, picker 122×28px (≥110px wide) with visible `Giao diện` label, tagline 9.5px / max 34ch / 2 lines, lead 28.62px (terminal 28.23, cosmos 31.2), article H1 32px (cosmos 31.2), article body 17px, card title 18px, summary 14px tokens.

## 5. Before/after comparison highlights

| Aspect | Baseline (`docs/ui-baseline/metrics.json`) | After (`docs/ui-after/metrics.json`, `detail/detail-metrics.json`) |
|---|---|---|
| Semantic token contract | absent (legacy variables only) | full 16 color tokens + type/space/shape/layout/motion tokens; per-theme matrices documented in `DESIGN_TOKENS.md` |
| Card / panel / lead-media / raw radius | broadsheet 16/16/20/16; midnight 14/14/12/14; magazine 18/18/0/18 (lead media 0 → cover ratio 21:9); terminal 8/8/0/8; cosmos 18/18/26/18 (18 at 390) | broadsheet 0/0/2/0; midnight 2/2/4/2; magazine 4/4/4/4; terminal 2/2/0/2; cosmos 2/2/4/2 |
| Shadows / hover lift / image zoom | card/panel shadows, translate lift on hover in premium layer | removed: `--shadow-card/hover: none`, no transform on hover, no image zoom |
| Cosmos glass/gradient/glow | gradient-clipped text, glow text-shadow, glass card gradient, gradient ticker | flat dark surfaces, `background-image: none`, no gradients/glass/glow; sparse static stars |
| Masthead / lead / section scale @1440 | oversized wordmark/headline (see UI_AUDIT AUD-002/003) | brand 44 (terminal 42), lead 44 (42), section 28; all inside spec ranges |
| Mobile type @390 | tiny metadata, oversized or inconsistent display | lead 28.62 (28.23 terminal / 31.2 cosmos), section 21.11, card 18, meta 12, body 16, article 17, summary 14 |
| Content container | 1320px | 1240px content (`max-width: calc(1240px + 2×gutter)` = 1288px box at 1440, container left 76, content 100) |
| Reading width | narrower/uneven | `.article-body` 720px inside `.article-main` 760px at 1280; hero 760px |
| News Wire | pill chips/count, accent pills, gradient quirks | 2-col headline-led rows (1 col ≤680), neutral pills/badges, rectangular chips, plain mono count, flat notice |
| Ticker | pill/pulse/animated | static flat strip, hairline rules, 2px accent left rule, label text, no animation; reduced-motion verified |
| A11y | no H1 on home, focus not uniformly tokenized | one H1 per route (home lead title now `<h1>`), 2px `--focus-ring` on every focusable control, AA contrast everywhere, reduced-motion respected |

## 6. Content stress cases

All stress mutations were applied with Playwright `context.route()` interception of `manifest.json` / article JSON / image requests; no file under `www/` was edited. Content stress ran for all 5 themes at 390 and 1280 (`verify-stress.json`, `verify-followup.json`).

| Case | How tested | Result | Evidence |
|---|---|---|---|
| Very long Vietnamese headline | 230+ char headline with diacritics, quotes, dashes, `|` on lead + dek | 0 overflow at 390/1280 in all 5 themes; lead wraps to 4–6 lines (broadsheet 243px @390, 326px @1280); `overflow-wrap: anywhere` + `text-wrap: balance`; no clipped titles | `verify-stress.json` `contentStress.*`, `stress/content-broadsheet-390-top.jpg`, `stress/content-broadsheet-1280-top.jpg` |
| Headlines with diacritics/punctuation | Included in the long Vietnamese string („“”, —, ?, |, ệ/ữ/ỗ) | Rendered correctly, no truncation of graphemes, no overflow | same |
| Long JA / ZH / KO / EN (and unbroken EN token) | Raw cards + mixed-language article title; 150+ char strings; a 140-char token with no spaces | 0 overflow; titles wrap, no clipping; `lang`/`dir` preserved on raw titles; raw list at 390 in all themes 0 overflow, 12 cards, 0 clipped titles (EN 1, KO 2, JA 3, DE 2, ZH 4 in first page) | `verify-stress.json` `multilingual`, `stress/raw-multilingual-broadsheet-390.jpg`, `stress/raw-multilingual-cosmos-390.jpg` |
| Missing image | Manifest `image: null` on one article; 404 on an in-body image | Card/lead falls back to `.img-fallback` monogram; broken in-body image replaced by `Không tải được ảnh` fallback at 16:9 (720×405 @1280, 354×199 @390); no broken `<img>` | `verify-followup.json` `articleBody`, `stress/article-extreme-images-1280.jpg`, `stress/article-extreme-images-390.jpg` |
| Very wide / very tall image | Intercepted SVGs 3200×400 (8:1) and 400×3600 (1:9) as lead media and as in-article figures | Lead/card frames keep 16:9 (broadsheet/midnight/cosmos 1.78; magazine 2.33 desktop cover lead; terminal media hidden); in-article wide 8:1 image renders 720×90 @1280 and 354×44 @390; tall 1:9 image is capped by `max-height: 85vh` and renders 85×765 at both widths (fits the 900px viewport); 0 overflow in every case | `verify-followup.json` `articleBody`, `contentStress.*.media`, `stress/article-extreme-images-*.jpg` |
| Missing source metadata | `source: null` and `source: {id}` without name | No `undefined`/`null` text anywhere; fallback label `Nguồn` on raw cards; article origin still resolves from data; 0 overflow | `verify-stress.json` `contentStress.*.hasUndefinedText=false`, `cardFallbacks` |
| Long source name | 120+ char Vietnamese/English source name | Wraps in card source line and article origin; no overflow | `verify-stress.json` |
| Long article body | Injected 50 extra paragraphs + H2 + figures + table + external link (68 paragraphs total) | Desktop 1280: body 720px, page height 18,927px, 0 overflow; mobile 390: body 354px, body font 17px, 0 overflow; wide table scrolls inside `.table-scroll` (759 vs 718/352, `tabindex="0"`); long links wrap | `verify-stress.json` `articleStress`, `stress/article-long-390-body.jpg` |
| Empty category | All articles reassigned to `models`, open `#/chu-de/policy` | `.state[role="status"]` "Chưa có bài trong mục này" at 390 and 1280 (broadsheet + cosmos); 0 overflow; theme switch works on empty state | `verify-stress.json` `states.emptyCategory`, `stress/state-empty-category-390.jpg`, `stress/state-empty-category-cosmos-1280.jpg` |
| Empty News Wire result | (a) `rawArticles: []`; (b) raw article with no body (real data `yonhap-bf38e227`); (c) language filter with zero results | (a) `app.js` omits the entire `.raw-section` when the archive is empty (existing behavior, section absent, homepage + footer render, 0 overflow); (b) `.raw-empty` dashed flat note with CTA "Đọc bài gốc trên Yonhap News", radius 0, 0 overflow; (c) cannot occur — chips are generated only for languages with counts, and an unknown `state.rawLang` falls back to `all` (verified in source; untouched) | `verify-stress.json` `states.zeroRawArchive`, `states.rawEmptyBody`, `stress/state-raw-empty-390.jpg`, `stress/state-zero-raw-390.jpg` |
| Loading state | Manifest delayed 1.5s; article JSON delayed 1.2s | Manifest: 19 static skeleton blocks, note "Đang dựng trang nhất…", skeleton animation `none`, 0 overflow; article: 10 skeleton blocks, note "Đang mở bài báo…", `aria-busy="true"`, resolves cleanly | `verify-stress.json` `states.manifestLoading`, `states.articleLoading`, `stress/state-loading-390.jpg`, `stress/state-loading-article-390.jpg` |
| Error state | Manifest HTTP 500; article JSON HTTP 500 | Manifest: `.state[role="alert"]` "Chưa tải được bản tin" with 3px `--status-danger` left rule, "Thử lại" (`#retry-manifest`) recovers to the homepage; 0 overflow at 390/1280. Article: `.state[role="alert"]` "Không tải được bài báo" (354px wide, radius 0, 3px danger left rule), actions "Thử lại" / "Chuyên mục …" / "Về trang nhất", `#retry-article` recovers to the article (`retryRecovered: true`), 0 overflow, 1 H1; only the expected test-induced HTTP 500 was logged | `verify-stress.json` `states.manifestError`, `states.articleError`, `stress/state-error-manifest-390.jpg`, `stress/state-error-manifest-1280.jpg`, `stress/state-error-article-390.jpg` |
| Multiple filters selected | N/A | The product exposes a single-select language chip group (`aria-pressed` one active at a time); no source filter or multi-select exists | `app.js` `raw-filters` handler; e2e language filter test |

Note on the tall in-body image: exact measured frames from `verify-followup.json` are 720×90 wide image, 85×765 tall image (capped at 85% of the 900px viewport) at 1280, and 354×44 wide image, 85×765 tall image at 390; missing image fallback 720×405 / 354×199.

## 7. Interaction regression

- [x] Theme switching — native select change applies immediately; keyboard `ArrowDown` on focused `#theme-select` changes theme and keeps the current hash/heading (`verify-static.json` `a11y.*.selectKeyboard`); all 5 options present in original order (`broadsheet, midnight, magazine, terminal, cosmos`).
- [x] Theme preference persistence — stored under `ai-news-daily:theme`, re-applied on reload and on deep-linked article reload (e2e test 5 & 6).
- [x] Navigation links — topic tabs, brand link, breadcrumbs, footer links, "Đọc bài đầy đủ"; hash changes render expected view.
- [x] Hash routing/deep links — `#/`, `#/chu-de/<id>`, `#/bai/<id>` deep-link reload and back/forward covered by e2e tests 2 & 3.
- [x] Article open/back behavior — home → article → browser back restores previous view (e2e test 2).
- [x] Category navigation — tab click + keyboard Enter navigates to `#/chu-de/<id>`, `aria-selected` moves, topic heading renders (e2e + `verify-static.json` `tabKeyboard`).
- [x] Quick brief toggle — mouse, `Enter`, and `Space` toggle `aria-expanded` / `hidden` and swap labels "Hiện tóm tắt"/"Ẩn tóm tắt" (all 5 themes).
- [ ] Search — N/A: the product has no search UI; not invented.
- [x] Language filter — `.raw-chip[data-raw-lang]` click filters, updates counts/`aria-pressed`, announces via live region, resets pagination (e2e test 4).
- [ ] Source filter — N/A: not present in the product.
- [ ] Edition/date selection — N/A: no picker; edition/date metadata is read-only in utility bar/footer.
- [x] Pagination / load more — `#raw-more` paginates 12 at a time, `#raw-progress` reports `Đang hiển thị N/M bài`, hides when exhausted (e2e test 4; stress runs observed 12 cards + progress text).
- [x] Dropdowns — `#theme-select` native select, 5 options, label associated (`label[for="theme-select"]`).
- [ ] Modals — N/A: no modal/dialog exists.
- [ ] Ticker pause/stop — N/A: ticker is static (no animation, no auto-scroll); track is user-scrollable and keyboard-focusable links remain reachable; reduced-motion verified.
- [x] Original source links — raw card `.raw-orig` (`target="_blank" rel="noopener noreferrer nofollow"`) and raw/article "Đọc bài gốc" CTAs render valid URLs (e2e raw test asserts original-language article opens; raw notice CTA tested).
- [x] Theme switch does not reset route/content — verified on home, topic, article, raw article.
- [x] Theme switch preserves language filter state and pagination — on home with raw filter `en` active (12 cards, "Đang hiển thị 12/529 bài", tab "Trang nhất"), switching theme keeps hash, `aria-pressed` chip, card count, progress text and active topic tab identical in all 5 themes (`verify-states.json` `themePreservesFilter`).
- [x] Hover states — hovering a `.story-card` in all 5 themes never lifts or shadows it (`transform: none`, `box-shadow: none`) and only changes border color; hovering the `.card-title a` changes its color to `--link-hover` in every theme (`verify-states.json` `hover`).
- [x] Disabled states — `.topic-scroll:disabled` computes `opacity: 0.32; cursor: default` (arrows are hidden at 390 where the topic bar relies on touch scroll; they are shown at wider widths when overflow exists). No naturally disabled primary button exists in the product; `.btn[disabled]` / `[aria-disabled="true"]` styling is defined for parity.

## 8. Accessibility checks

- [x] Keyboard-only navigation — 16-step `Tab` sequence per theme on home: every focused element shows a visible outline `2px solid` in the theme focus color; first `Tab` lands on the skip link.
- [x] Visible focus indicators — `outline: 2px solid var(--focus-ring); outline-offset: 2px`; focus-ring colors: broadsheet `#b3261e`, midnight `#e2b65f`, magazine `#4f46e5`, terminal `#1d4ed8`, cosmos `#f2d68a`; contrast vs page/surface ≥ 3:1 in every theme.
- [x] Logical heading hierarchy — exactly one `H1` per route (home, topic, article, raw) in all themes; 0 skipped heading levels; heading counts per theme: home 40, topic 11, article 16, raw 14. (Home previously had no H1; homepage lead title changed from `h2` to `h1` in `app.js`.)
- [x] Semantic landmarks — header/nav/main/footer present on every route (secondary routes contain an inner semantic `<header>` inside the article/topic head in addition to the site header).
- [x] Form labels — `#theme-select` has an explicit `<label for="theme-select">Giao diện</label>`; 0 unlabeled interactive controls on any route in any theme (decorative media links are `aria-hidden="true" tabindex="-1"`, excluded per ARIA).
- [ ] Accessible menu/dialog behavior — N/A: no custom menu/dialog; native `<select>` only.
- [x] Contrast checked for each theme — see table below; all 24 token pairs per theme pass, and all 49 rendered home elements + 22 rendered article elements measured per theme pass their applicable threshold (4.5:1 normal text, 3:1 large text ≥24px or ≥18.66px bold).
- [x] Status not communicated by color alone — chips use `aria-pressed` + selected fill; errors use `role="alert"` + title/text + danger rule; raw labels ("Chưa dịch", language badges) are text; live regions announce filter/load changes.
- [x] Reduced-motion preference — with `prefers-reduced-motion: reduce`, all 5 themes: `.view-enter` animation `none`, card transition `0s`, ticker track animation `none`, ticker scroll-behavior `auto`, skeleton animation `none`, body scroll-behavior `auto`, ticker label animation `none`.
- [x] Image alt text — 0 `<img>` without `alt` on any route in any theme; decorative thumbnails wrapped in `aria-hidden`/`tabindex="-1"` links; decorative fallbacks are text monograms.
- [x] Zoom/reflow does not hide content — 200% text size (10 runs) and 320px width (10 runs) at 0 overflow / 0 unclipped elements; `.table-scroll` scrolls internally with `tabindex="0"`.
- [x] Live regions — home 2 (`#raw-progress` status + toast/live region), other routes 1; error state uses `role="alert"`.

Contrast summary per theme (lowest passing ratios; full matrix in `docs/ui-after/verify-static.json`):

| Theme | Lowest token pair | Lowest rendered element | Token failures | Rendered failures |
|---|---|---|---|---|
| broadsheet | `status-warning` on `bg-page` 5.17 | `footer-bottom` 4.74 (12px) | 0 | 0 |
| midnight | `text-muted` on `bg-surface` 5.74 | `side-meta` 5.74 (11px) | 0 | 0 |
| magazine | `status-success` on `bg-page` 4.69; warning 4.70 | `footer-bottom` 4.54 (12px) | 0 | 0 |
| terminal | `text-muted` on `bg-page` 5.60 | `footer-bottom` 5.15 (12px) | 0 | 0 |
| cosmos | `text-muted` on `bg-surface` 6.09 | `card-meta` 6.09 (12px) | 0 | 0 |

Note: terminal `--status-success` / `--status-warning` originally measured 4.43:1 on `#eef1f5`; darkened to `#146c36` / `#92400e` (see §10).

## 9. Technical checks

- [x] No new browser console errors — 0 console errors / 0 page errors across the 120-run sweep and 30 audit rows; the only console errors observed anywhere were the deliberately injected HTTP 500/404 responses in state/stress tests.
- [x] No new failed network requests — 0 failed requests and 0 HTTP ≥400 in normal runs (fonts, illustrations, data all loaded).
- [x] No broken image assets — 0 broken visible images in 120 sweep rows; image fallback verified.
- [x] No horizontal overflow at target viewports — `overflowX = 0` everywhere (see §4).
- [x] No unexpected layout shift (structural) — media boxes reserve 16:9 (or theme-intentional ratio) frames, no web-font-induced control reflow introduced, no late-injected banners; numeric CLS was not instrumented (see limitations).
- [x] Existing JSON contracts unchanged — `www/ai-news-daily/data/**` untouched (`git status` shows no data file modified).
- [x] Existing manifest/state behavior preserved — loading, error+retry, empty, raw-empty, theme storage key, font link logic all verified unchanged.
- [x] Existing theme IDs unchanged — `<option>` values `['broadsheet','midnight','magazine','terminal','cosmos']`, storage key `ai-news-daily:theme`, `html[data-theme]` scope.
- [x] Existing routes and hash routing preserved — `#/`, `#/chu-de/<id>`, `#/bai/<id>` all verified; no router changes.
- [x] GitHub Pages base paths and relative assets work — 0 root-absolute `href`/`src`/`action` in `index.html`; 0 root-absolute app asset paths in `app.js`; `MANIFEST_URL = 'data/manifest.json'` relative; site served and tested under the `/ai-news-daily/` sub-path (same shape as a project Pages URL).
- [x] Production build/deployment succeeds — N/A/static: no build step; static serve of `www/` at `/ai-news-daily/` returns 200 for HTML/CSS/JS/manifest and fonts/illustrations load with no errors.

## 10. Defects found and fixed during verification

| # | Defect found by verification | Fix | Re-verified |
|---|---|---|---|
| 1 | Home route had **0 H1** headinglevels (lead headline was `h2`, brand is not a heading) | `www/ai-news-daily/app.js`: lead headline element `h2` → `h1` (class, id, text, link, business logic untouched) | `verify-static.json` — `h1 = 1` on home/topic/article/raw in all themes; heading skips 0 |
| 2 | Terminal `--status-success #15803d` and `--status-warning #b45309` measured **4.43:1** on terminal `--bg-page #eef1f5` (below 4.5) | Darkened terminal tokens to `#146c36` (5.74:1) and `#92400e` (6.26:1) in `styles.css` | contrast token pairs 0 failures all themes |
| 3 | At ≤680px, legacy fixed `.side-thumb { width: 68px; height: 68px }` leaked into the new mobile layouts → stretched 4.76:1 frames in magazine (and wrong frames in broadsheet/midnight) | Added `html[data-theme] .side-thumb { width: 100%; height: auto; }` inside the ≤680px block | `verify-followup.json` `sideThumbs`: broadsheet 56×56 (1:1), midnight 84×63 (4:3), magazine 324×182 (16:9), terminal/cosmos 0×0 (hidden); 0 overflow |
| 4 | Very tall in-article image (400×3600) rendered **720×6480px** at 1280 and 354×3186 at 390 — unusable reading length | `max-height: 85vh; width: auto` on in-body images (`figure img`, direct/p images, `.raw-body img`); figure img width auto | `verify-followup.json`: tall image 85×765 (within 900px viewport), wide 8:1 720×90 / 354×44, 0 overflow |
| 5 | Magazine cover lead media radius was 0 while all other cover media used `--radius-image` | `.lead-grid .lead-media` radius → `var(--radius-image)` (4px), keeping the legacy 21:9 cover ratio | audit metrics: magazine radii 4/4/4/4 |
| 6 | Mobile `--text-body` / `--text-article` / `--text-summary` overrides were not applied at ≤680px (article body stayed 18px, summary 15px) | Added the three mobile token values in the ≤680px token block (`1rem`, `1.0625rem`, `0.875rem`) | `detail-metrics.json`: article body 17px @390; stress: body 16px, summary 14px |

## 11. Quality gates

| Gate | Result | Evidence / notes |
|---|---|---|
| **A — Theme integrity** | **Pass** | All 5 original themes selectable with unchanged IDs/labels/order/default/persistence (`verify-static.json` `technical`); each theme retains distinct composition/typography/surfaces (measured table §3, screenshots); theme-scoped token blocks; no cross-theme leakage observed in any viewport/theme screenshot or metric. |
| **B — Editorial quality** | **Pass** | Clear Lead → Secondary → Brief hierarchy (lead largest, cards smaller, metadata 12px muted, sidebar subordinate); News Wire is headline-led 2-col rows (>680px) / 1-col (≤680); flat editorial surfaces with restrained rules; images relevant with 16:9 frames (magazine cover 21:9 intentional), no shadows/lift/zoom/glow/glass; 5 distinct editorial identities preserved. |
| **C — Responsive quality** | **Pass** | 5 themes × 6 widths (1440/1280/1024/768/390/360) + 375 e2e + 320 reflow: 0 horizontal overflow; 0 unclipped elements; controls ≥28px/32px/40px; picker visible at all widths; no compressed layouts (single-column reflow at 390/360, tablet collapse at ≤1080). |
| **D — Accessibility** | **Pass** | One H1 per route, 0 skipped heading levels, landmarks on every route, 0 unlabeled controls, 16-step keyboard focus sequence with 2px focus ring in all themes, Enter/Space/arrow-key operations verified, AA contrast in all themes (tokens + rendered elements), reduced-motion respected, 200% text zoom & 320px reflow clean, alt text present. Limitations: screen-reader announcement not tested with real AT. |
| **E — Functional regression** | **Pass** | Playwright e2e 8/8 passed, including home render, topic tabs + deep links + back/forward, article deep link + quick brief hidden by default, raw archive filter/pagination/open, 5-theme switching + fonts on-demand + persistence, article-view theme persistence, 375/768/1280 overflow + quick brief toggle all themes, data guarantees (28 free sources, illustrations). Stress tests confirmed loading/error/empty states and retry. |
| **F — Deployment** | **Pass** | Served under `/ai-news-daily/` (GitHub Pages project sub-path); 0 root-absolute paths in HTML/app assets; manifest URL relative; 0 failed requests, 0 HTTP ≥400, 0 broken images, 0 console/page errors in 120 normal runs; no build step required. |

## 12. Required reporting

### 12.1 Tests actually run

| # | Command / script | Scope | Result |
|---|---|---|---|
| 1 | `npx playwright test tests/e2e/ai-news-daily.spec.ts --reporter=line` | 8 tests: contracts, themes, persistence, raw archive, responsive 375/768/1280, data guarantees | **8 passed (33.8s)** — final run after all CSS/app.js tweaks |
| 2 | `node scripts/ai-news-daily/visual-audit.mjs --out docs/ui-baseline --label baseline` | 30 viewport-matrix runs (5 themes × 6 widths) + 10 secondary-route runs + 35 screenshots | baseline captured |
| 3 | `node scripts/ai-news-daily/visual-audit.mjs --out docs/ui-after --label after` | same after implementation, re-run after final CSS tweaks | 30/30 rows `overflow=0`, `pageErrors=0`, assets ok; 35 shots + `metrics.json` |
| 4 | `node test-results/verify-static.mjs` | token + rendered contrast (all themes), a11y semantics on 4 routes (all themes), keyboard (Tab ×16, select arrow, quick brief Enter/Space, tab Enter), reduced-motion (all themes), 120-run technical sweep, static path/theme contract checks | 0 contrast failures; focus ok ×5; h1=1 / unlabeled=0 / skip=0 ×5; select/tabs/brief keyboard ok; reduced-motion ok; sweep 120/120 clean; 0 root-absolute paths |
| 5 | `node test-results/verify-stress.mjs` (+ `verify-article-error.mjs` for the article-error probe merged into the same JSON) | 5 themes × 390/1280 content stress, long article (68 paragraphs + table + images), 7 state scenarios, multilingual raw list ×5 | 0 overflow, 0 broken images, 0 undefined text; states render/retry; screenshots saved |
| 6 | `node test-results/verify-followup.mjs` | 390 side thumbs ×5; extreme wide/tall/missing in-body images at 1280/390 | side thumbs corrected (1.78 / 1.33 / 1 / hidden); tall image capped 765px; fallback renders; 0 overflow |
| 7 | `node test-results/detail-refresh.mjs` | 25 measurement rows + 5 rows at 768 + 26 fold/utility screenshots | refreshed `docs/ui-after/detail/detail-metrics.json` |
| 8 | `node test-results/verify-reflow.mjs` | 200% text zoom ×5 themes ×1280/390; 320px ×5 themes × home/article | 20 runs, all `overflowX=0`, worst unclipped 0 |
| 9 | `node test-results/verify-states.mjs` | hover states (card + title link ×5 themes), disabled rules, theme switch vs. raw language filter/pagination/tab state | 5/5 themes: no lift/shadow on hover, link color changes on hover, filter state preserved |

Earlier intermediate test runs (not counted as final): the first Playwright run passed 8/8 before the final CSS tweaks; it was re-run after the tweaks (result above). The first stress run exposed defects #3 and #4, which were fixed and re-verified by runs 6 and the final sweep.

### 12.2 Tests passed and failed
- **Passed:** e2e 8/8; visual audit 30/30 matrix rows + 10/10 secondary runs clean; technical sweep 120/120 route checks clean; contrast 5 themes × (0 token failures, 0 rendered failures); a11y checks 5/5 themes; keyboard & reduced-motion 5/5; stress content 10/10 theme-width runs; states 7/7 scenarios; reflow 20/20.
- **Failed:** 0 in the final runs. (Defects found during earlier runs are listed in §10 and were fixed.)
- **Not tested / N/A:** see limitations.

### 12.3 Known limitations
1. **Magazine cover lead ratio:** at desktop the cover lead keeps the legacy 21:9 frame (measured 2.33) instead of the spec's illustrative 16:9/3:2, to preserve the existing "cover" identity; all card/row/lead media elsewhere are 16:9, and magazine lead drops to 16:9 at ≤680px.
2. **Product scope N/A items:** no search, no source filter, no multi-select filters, no edition/date picker, no modal dialogs, no ticker pause control, no separate archive route. These were not invented; "Archive" column is covered by utility-bar/footer edition metadata.
3. **Empty News Wire behavior:** when `rawArticles` is empty `app.js` omits the whole News Wire section (existing behavior, untouched); the `.raw-empty` component is used for raw articles without body text. A language filter with zero matches cannot be reached because chips only exist for languages with counts.
4. **`app.js` touched once:** homepage lead headline element changed `h2` → `h1` (accessibility). This is the only source change outside `styles.css` and tests; business logic, state, routes, data contracts unchanged.
5. **External fonts:** four themes load Google Fonts at runtime (existing behavior, not changed). In this environment all font requests succeeded; offline, system fallback stacks apply. Font rendering was verified only with network available.
6. **Browser coverage:** verification ran in headless Chromium (Playwright 1.62.1). Firefox/WebKit/Safari and real mobile devices were not run. Screenshots are Chromium-only.
7. **Assistive technology:** automated ARIA/landmark/heading/contrast checks and keyboard simulation were run, but no real screen reader (NVDA/VoiceOver) pass was performed.
8. **CLS:** layout-shift risk was checked structurally (fixed aspect-ratio media, reserved control sizes, no late banners), not instrumented numerically with PerformanceObserver.
9. **Ticker track:** `.ticker-track` is intentionally horizontally scrollable and wider than the viewport (clipped by `.ticker`); page-level `scrollWidth` remains equal to viewport width. Some ad-hoc "widest element" probes report the ticker track unless clipped descendants are excluded — the sweep and audit report `overflowX = 0`.
10. **Raw article without body (`yonhap-bf38e227`)** is real data from a feed-only source; its `.raw-empty` note is the intended empty state, not an error.
11. **Zoom emulation:** the 200% check sets `html { font-size: 200% }` (text-size zoom) rather than driving the browser's page-zoom UI; 320px reflow covers the narrow-viewport equivalent. Hover/focus states were measured via Playwright mouse/keyboard input; no real touch device was used. No primary button is naturally disabled in the product, so the `.btn[disabled]` rule is verified by computed-style parity only, and the topic scroll arrows are `display: none` at 390px (touch scroll) — their `:disabled` style was read from computed styles on the hidden elements.
12. **Stress screenshots** in `docs/ui-after/stress/` were captured during the 2026-12-29 verification, before the last CSS tweaks. The only shots showing pre-fix styling are `content-broadsheet-390-top.jpg` and `content-cosmos-390-top.jpg` (pre side-thumb reset; cosmos thumbs are hidden anyway). `article-extreme-images-*.jpg`, `state-error-article-390.jpg` and all `docs/ui-after/detail/*` fold images reflect the final CSS. Scripts used for verification live under `test-results/` (untracked scratch area, not shipped in `www/`); note that running Playwright empties `test-results/`, so the ad-hoc scripts there are disposable — their outputs are preserved in `docs/ui-after/*.json`.

### 12.4 Screenshots captured
- **Before:** 35 JPGs in `docs/ui-baseline/` (per theme: home 1440/768/390; article, topic, News Wire, raw article at 1280) + `metrics.json`.
- **After:** 35 JPGs in `docs/ui-after/` (refreshed after final CSS) + `metrics.json`.
- **After detail:** 26 JPGs in `docs/ui-after/detail/` (per theme: home 1440/390 fold, article 1280/390 fold, raw 1280 fold = 25, plus `utility-390.jpg`).
- **Stress/state:** 19 JPGs in `docs/ui-after/stress/` (long headline 390/1280, raw multilingual 390, empty category 390/1280, zero-raw home, raw-empty article, loading home/article, manifest/article error 390/1280, long article body 390, extreme images 1280/390).

### 12.5 Files changed
- `www/ai-news-daily/styles.css` — appended `TECHNOLOGY JOURNAL` layer (lines 6062–10566, +4505 lines); legacy lines 1–6061 untouched. Includes tokens (default + 5 theme blocks), shared component rules, per-theme compositions, responsive/reduced-motion/print rules, plus verification fixes (terminal status tokens, mobile type tokens, mobile side-thumb reset, in-body image height cap, magazine lead radius).
- `www/ai-news-daily/app.js` — one line: home lead headline `h2` → `h1` (accessibility heading hierarchy).
- `tests/e2e/ai-news-daily.spec.ts` — intentional geometry assertions updated to approved tokens: magazine card radius 18→4px, tab 999→4px, quick-brief radius 4px / left rule 3px; terminal card/panel 8→2px; cosmos lead media 26→4px, card/panel 18→2px, `background-image` `linear-gradient`→`none`, quick-brief radius 20→2px / left 1→3px; comments updated.
- `docs/UI_AUDIT.md`, `docs/DESIGN_TOKENS.md`, `docs/THEME_GUIDELINES.md`, `docs/COMPONENT_GUIDELINES.md`, `docs/RESPONSIVE_GUIDELINES.md`, `docs/VISUAL_REGRESSION.md` (new supporting docs, §17 structure; `DESIGN_SPECIFICATION.md` unchanged).
- `docs/ui-baseline/` (35 JPG + metrics), `docs/ui-after/` (35 JPG + metrics + detail/ + stress/ + verification JSONs), `scripts/ai-news-daily/visual-audit.mjs`, `.agent/plans/ai-news-daily-design-upgrade/{prd,design,plan}.md`.
- `test-results/.last-run.json` — modified by Playwright runs (test harness artifact); scratch verification scripts under `test-results/` are untracked and not part of the site.
- Untouched: `www/ai-news-daily/index.html`, all `www/ai-news-daily/data/**` (manifest, articles, raw archive), all images/illustrations/fonts, `playwright.config.ts`.

### 12.6 Behavior intentionally left unchanged
- All five theme IDs, labels, option order, default (`broadsheet`), persistence key `ai-news-daily:theme`, `html[data-theme]` scoping, `meta[name="theme-color"]` updates, and the inline FOUC bootstrap in `index.html`.
- Routes/hash router (`#/`, `#/chu-de/<id>`, `#/bai/<id>`, back/forward, `scrollTo(0,0)` on render), document titles, breadcrumbs.
- All manifest/article/raw data and JSON contracts, source attribution fields, free-source guarantee (28 sources), language metadata, external links (`target="_blank" rel="noopener noreferrer nofollow"`).
- `app.js` business logic: state, fetch/data loading, raw archive filter/pagination/sorting, quick-brief behavior, theme switching/persistence, font on-demand loading, image fallback enhancement, error/retry logic, empty-state markup ("latest-empty", "raw-empty", "Chưa có bài trong mục này", "Chưa tải được bản tin"), `aria-live` announcements.
- Ticker content/scroll behavior (already static; no animation added), raw archive initial page size (12), language chip semantics (`aria-pressed`, `lang`), `.topic-tab` role/tabindex/arrow-key behavior.
- Legacy CSS lines 1–6061 — append-only change; no existing theme block was edited or deleted.

## 13. Release acceptance

- [x] All five actual themes verified.
- [x] All major pages verified (Homepage, Category, Article, News Wire/raw article; states; footer).
- [x] Required viewport checks complete (1440/1280/1024/768/390/360 + 375 e2e + 320 reflow + 200% zoom).
- [x] Functional regression checks complete (e2e 8/8 + interaction checklist §7).
- [x] Accessibility issues documented and critical issues resolved (0 open critical; limitations in §12.3).
- [x] Deployment compatibility confirmed (relative paths, sub-path serve, 0 network failures).
- [x] Known limitations disclosed (§12.3).

**Release decision: Pass** — all gates A–F pass on the working tree built on `241555c`; the limitations in §12.3 are documented and non-blocking. No required theme or critical page remains untested.

**Evidence location:** `docs/ui-baseline/`, `docs/ui-after/` (including `detail/`, `stress/`, `verify-static.json`, `verify-stress.json`, `verify-followup.json`, `verify-reflow.json`), `scripts/ai-news-daily/visual-audit.mjs`, `tests/e2e/ai-news-daily.spec.ts`.
