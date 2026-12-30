# AI Thời Đại — Responsive Guidelines

**Scope:** All five themes and all major page types.
**Implementation:** Final `TECHNOLOGY JOURNAL` layer in `www/ai-news-daily/styles.css`; breakpoints chosen to preserve existing contract tests (picker in nav row, sticky nav, sticky sidebar, raw grid 1 col at 375px) while aligning to the spec's reference viewports.

## 1. Responsive principles
- Design for reading behavior: hierarchy and line length first, device labels second.
- Do not shrink desktop layouts: lead, cards, side lists, sidebar, ticker and News Wire each have an intentional reflow.
- Headlines, body copy, controls and metadata keep their token floors (headline ≥ 17px, metadata ≥ 12px, body ≥ 16px).
- Reflow editorial hierarchy: lead remains first and strongest; sidebar moves below primary content when space is insufficient.
- No horizontal scrolling except the intentional sticky nav track and ticker track (both keyboard/touch scrollable, scrollbars hidden, no page-level overflow).
- Container: `max-width: calc(var(--content-max) + var(--page-gutter) * 2)` = 1240px content; page gutter `clamp(16px, 2.5vw, 24px)` (24px at ≥960px, 18px ≤680px).

## 2. Reference viewport matrix

| Label | Width | Grid | Gutter |
|---|---:|---|---:|
| Wide desktop | 1440px | 1240px content, full theme composition | 24px |
| Standard desktop | 1280px | 1240px content capped by viewport, full composition | 24px |
| Desktop/tablet boundary | 1024px | ≤1080 collapse rules: lead/stack, home-body single column, sidebar below main, terminal stacks | 24px |
| Tablet | 768px | Stacked lead, side list 2 cols (1 col where theme requires), 2-col latest cards (terminal/broadsheet per theme), home-side 2 cols | ~20px |
| Mobile | 390px | Single column, gutter 18px, masthead 31.8px, lead 28.6px | 18px |
| Narrow mobile | 360px | Same single column; no clipped wordmark/headlines/picker | 18px |

Intermediate widths tested by audit matrix: 375px (e2e contract) and all six widths above × five themes (30 home checks + 5 article/topic/raw checks at 1280).

## 3. Desktop — 1024px and above (base ≥ 1101px, boundary rules ≤ 1080px)

- Container 1240px. Header: utility bar (34px) → masthead (padding 24/20, 3-part grid) → sticky nav (46px tabs + picker, label inline).
- Homepage composition per theme:
  - **Broadsheet** (≥1101px): `.lead-grid` `7fr / 3fr` (≈70/30), gap 32px; `.home-side` sticky right 30%, `.home-body` `7fr / 3fr`, gap 32px; `.latest-grid` 2 cols; `.side-list` thumb+numeral rows.
  - **Midnight / Magazine / Cosmos**: single-column lead (full 1240px), side list below in 3 cols (midnight), 2-col mosaic (magazine), 3-col numbered text-only (cosmos); `.home-body` single col with `.home-side` 3-col grid below; latest grid: midnight/magazine 2 cols, cosmos 4 cols.
  - **Terminal** (≥1081px): `.home-body` `300px minmax(0,1fr)` with `grid-template-areas: "side main"`; `.home-side` sticky in the left column; lead single column text-first; side list 3 cols.
- Lead Story prominent; when lead is 2-col, headline stays in main column, side list is subordinate.
- Article layout: `.article-main` max 760px; `.article-body` max 720px (reading 680–760px); `.article-side` sticky right 290px on broadsheet (≥861px), static in others (cosmos 2-col grid). `.article-title` 44px desktop.
- News Wire: 2-col headline-led list (spec decision), 1px dividers, no cards-in-cards; 2 columns above 680px (including 1024 and 768), 1 column at ≤680px.
- Topic: `.topic-feature` 2-col image/text; `.topic-grid` 3 → 2 → 1.

## 4. Tablet — 768px to 1080px (collapse layer ≤1080px; layout stack ≤860px)

- ≤1080px: `.home-body` becomes single column (terminal stacks main above side, side static); `.home-side` 2 cols ≥681px and 1 col ≤680px; `.lead-grid` single column for 2-col themes; `.latest-grid` 2 cols (cosmos 2 cols); `.raw-grid` 2 cols (≤1080) and 1 col ≤680; article layout single column, `.article-side` static below.
- ≤860px: masthead single-column stacked (`mast-left`/`mast-center`/`mast-right` centered); `.mast-note` aligns center; `.side-list` 2 cols (theme-specific 1 col on some); article side static.
- 768px specifics (measured): gutter ~19px; utility bar single line 34px; nav tabs horizontally scrollable with picker still at right (151–159×32px); brand 39.36px; lead 35.42px; section 24.51px; card headline 19.46px; body 17px; summary 15px; no horizontal overflow (audited).
- Tables/code blocks: `.table-scroll` and `pre` scroll horizontally inside themselves only.

## 5. Mobile — below 681px (≤680px, verified at 390 and 360)

- Single-column flow for every theme:
  - Homepage order: utility bar → masthead → nav → lead (media, kicker, title, dek, meta) → side list → ticker → "Mỗi cập nhật" cards (1 col) → rows → sidebar panels (1 col) → News Wire (1 col headline rows) → footer.
  - Article: breadcrumb → head (centered only in cosmos) → hero image (always visible) → body (max 720px, 17px) → quick brief → article side → related.
  - Topic: head → feature (single col) → grid 1 col (2 cols where it fits ≥521px).
- Gutter 18px (16–20 spec). Wordmark token 31.8px at 390 / 31.2px at 360 (terminal 28.23px); lead 28.62/28.08px (terminal 28.23/28px; cosmos 31.2/28.8px); section 21.11/21px; headline 18px (clamp floor); body 16px; article 17px; summary 14px; metadata ≥ 12px (tagline measured 9.5–10px uppercase is brand super; picker label 8.5px; all content metadata 12px).
- Header: utility strip wraps to max 2 lines (height ≤ 62px; audited), date + updated + language chips; masthead stacks; `.brand-tagline` may use full row; sticky nav stays single row: scrollable tabs + `.topicbar-tools` with stacked `Giao diện` label and select (min 28px tall, ≥110px wide, max 154px).
- Lead 2-col themes stack: `.lead-side` gets a top hairline and 18px padding; `.side-list` 1 col with 76px thumbs (cosmos text-only 1 col; terminal 1 col text).
- Cards: `.latest-grid` 1 col, gap 16px; `.story-card` flat, padding 14–16px; `.story-row` `112px / 1fr`, gap 12px; card dek 14px (not 12px); hidden media per terminal.
- Ticker: compact strip, label above/beside with 2px accent rule, horizontal track manually scrollable, no page overflow.
- Sidebar panels stack after main content, full width, 16px padding; quick brief toggle full-width-friendly (button ≥ 32px tall, wraps text safely).
- News Wire: 1 column; `.raw-card` rows 14–16px padding; chips wrap, heights 40px; filters and "Xem thêm" full-width; `.raw-notice-cta` full-width centered; empty state full-width.
- Footer: single-column stacks, brand 24–28px, links wrap, no fixed elements covering content.
- Touch targets: nav tabs 44px min-height; buttons/toggles 38–44px; chips 40px; select 28px compact (label provides target area within 44px tool cell).

## 6. Page-specific behavior

### Homepage
Lead first; ticker after side stories; top stories grid; rows; sidebar panels; News Wire; footer. No forced 3-col cards on mobile; cosmos 4-up collapses 2 cols (≤1080) then 1 col (≤680) — final check: `.latest-grid` 1 col ≤680 except 2 cols at 681–1080 as existing.

### Category (topic)
Single-column list or 3-col grid depending on width; category color bar kept; feature image 16/9; cards flat; light thumbnails.

### Article detail
Reading first: title → dek → meta → hero → body → quick brief → related; `.article-body` max 720px, 18px desktop / 17px mobile; hero image 100% container width, 16/9 cover, never hidden; source/date/caption 12px; related after article.

### Original News / News Wire
2 cols above 680px, 1 col ≤680px (test at 375); headline-led rows with language/status/source meta above title; filters wrap and remain visible (not collapsed into a menu); "Xem thêm" full width mobile.

### Archive
No separate archive UI; edition/date metadata in utility bar and footer. Utility meta wraps cleanly on mobile (≤2 lines, ≤62px).

## 7. Responsive accessibility
- All controls keyboard/touch accessible; focus ring `2px solid var(--focus-ring)` + 2px offset visible on all backgrounds (contrast checked in `VISUAL_REGRESSION.md`).
- No hover-only essential interactions; hover is enhancement only.
- Text zoom 200%: no fixed heights on text containers (except utility/button min-heights), tokens use rem, content reflows (spot-check plan in `VISUAL_REGRESSION.md`).
- Reduced motion: `@media (prefers-reduced-motion: reduce)` disables ticker animation (already static), view-enter animation, transitions, smooth scroll; ticker remains user-scrollable.
- Menus/dialogs stay within viewport: native select; no modal dialog exists.
- Horizontal overflow prevented by `min-width: 0` on grid/flex children, `overflow-wrap: anywhere` on headlines, `max-width: 100%` media, and single-column collapse ≤680px.

## 8. Responsive test checklist — repeated for each theme
- [x] 1440px.
- [x] 1280px.
- [x] 1024px.
- [x] 768px.
- [x] 390px.
- [x] 360px.
- [x] No horizontal overflow.
- [x] No clipped content.
- [x] No overlapping controls.
- [x] Headline wrapping is acceptable.
- [x] Image crop is appropriate.
- [x] Navigation works.
- [x] Sidebar reflows correctly.
- [x] Article reading width is comfortable.
- [x] Theme-specific layout remains intentional.

Evidence: `docs/ui-after/metrics.json` `viewportMatrix` (30 home runs + 10 article/topic/raw runs) and `docs/VISUAL_REGRESSION.md` §3.
