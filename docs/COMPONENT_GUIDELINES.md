# AI Thời Đại — Component Guidelines

**Scope:** Shared components and controlled theme variants across all five themes.
**Implementation:** Final `TECHNOLOGY JOURNAL` layer in `www/ai-news-daily/styles.css`. Routes, data contracts, state/error markup and `app.js` business logic are unchanged. One accessibility-only markup change was made in `app.js`: the homepage lead headline element changed from `<h2 class="lead-title">` to `<h1 class="lead-title">` so every route exposes exactly one H1 (the home view previously had none).

## 1. Component principles
- Semantic structure comes from existing HTML/ARIA produced by `app.js`; the redesign restyles it with a single accessibility heading-level correction (home lead `<h2>` → `<h1>`, see top note).
- Visual expression comes from semantic tokens (`DESIGN_TOKENS.md`).
- Variants exist only where editorial or interaction needs are real (lead, card, row, sidebar module, theme compositions); no per-article one-off styles.
- No data-contract or business-logic changes.

## 2. Component inventory

| Component | Purpose | Required variants/states | Final treatment |
|---|---|---|---|
| Utility Bar | Date, edition, update time, language chips | Desktop compact / mobile 2-line | Flat `--utility-bg` strip, height 34–38px desktop / ≤62px mobile; rectangular 4px lang chips; no select inside |
| Masthead | Publication identity | Desktop (3-part grid) / stacked centered mobile | `.brand-name` token scale (44/31.8px), no text-shadow; `border-bottom: 3px double var(--border-strong)` (no gradient border-image); `.mast-note` plain stacked meta, no box |
| Navigation | Primary site navigation | Default / active tab / horizontal scroll on mobile / sticky | Solid `--bg-page` sticky bar (no blur/shadow), 1px bottom border; tab underline via `::after` (`--accent-primary`, 2px); counts plain mono |
| Theme Switcher | Theme selection | Current/available; 5 options preserved | Label `Giao diện` visible at all widths (stacked ≤680), rectangular `--radius-control` select on `--bg-elevated`, min target 32px (28px compact mobile), width ≥110px, focus ring `--focus-ring` |
| Lead Story | Highest-priority story | Image/no-image; theme composition variants | `.lead-title` token scale, flat 16/9 media 4px radius no shadow; 2-col 70/30 broadsheet; single-col midnight/magazine/terminal; centered portal cosmos |
| Article Card | Story preview | Lead/secondary/brief; text-first terminal | Flat surface, radius `--radius-editorial`, top rule, no shadow/lift, hover = title/link color + border; media 16/9 radius `--radius-image`; terminal hides media |
| News List (rows) | Compact headline feed | Default/empty (`latest-empty`)/loading skeleton | Headline-led rows with hairline dividers, thumb optional 140–180px, metadata 12px; no card boxes |
| Sidebar Module | Supporting editorial content | Panel list / compact grid | Flat `.panel` blocks: 2px top rule, 1px side/bottom border (or rule + dividers), no shadow, radius `--radius-editorial`; `.side-title`/`.panel-title` 11px uppercase; theme grids kept |
| News Ticker | Brief feed | Static scroll / reduced-motion | Compact flat strip: 1px hairlines, label text + 2px accent left rule (no pill, no pulsing dot, no animation); items 12.5px, horizontal manual scroll remains |
| Quick Brief | Article summary toggle | Collapsed (default) / expanded; per-theme flat panel | Flat `--bg-surface` panel, 1px border, 3px accent left rule, radius editorial; toggle button rectangular `--radius-control`; hidden panel + `aria-expanded` behavior untouched |
| Side list (lead-side) | Top stories beside/below lead | Broadsheet thumb+number rows; midnight/magazine 3-col/2-col cards; terminal 3-col text; cosmos text-only numbered 3-col | Per-theme grid kept; thumbs radius image; no card shadows |
| News Wire (`#raw-section`) | Untranslated original archive | 2-col desktop list / 1-col ≤680; filters selected/unselected; pagination; empty `.raw-empty`; article notice | Headline-led rows: surface, 1px border, 2px top rule, radius editorial, padding 16px, no shadow/lift; `.raw-title` 20–22px; neutral `.raw-pill`/`.lang-badge` (no accent pill); chips rectangular 6px; `.raw-count` plain mono; `.raw-notice` flat radius editorial with left rule |
| Language Filter | Original-news filtering | Selected/unselected/focus/disabled | `.raw-chip[aria-pressed]` rectangular, selected = `--accent-primary` fill + `--on-accent` text; min-height 36px (40px mobile) |
| Article Detail | Reading experience | Standard / raw article; wide/narrow | `.article-main` max 760px, `.article-title` token scale, `.article-body` max 720px; hero flat 4px; `.article-side` sticky right (broadsheet) / 2-col static (cosmos/magazine) / static; raw notice flat |
| Related / Topic | Category navigation | Topic head/feature/grid; related cards | Flat panels, no shadow; topic color via `--topic-color`; `.topic-feature` no boxed card lift; grid gap tokens |
| Footer | Publication links and identity | Desktop multi-col / mobile stack | Quiet: `--bg-page`/`--paper-deep` mix or flat, 1px top border, `.footer-bottom` hairline, link hover `--link-hover` |
| States | Loading / Empty / Error | Skeleton, `.latest-empty`, `.raw-empty`, fetch error/retry | Skeleton blocks use `--skeleton-a/b` with animation disabled for calm static shimmer; error uses `--status-danger` + text; retry `.btn` rectangular |

Dialogs/popovers: the app has no modal dialog; the only layered surfaces are the select dropdown (native, `--bg-elevated`) and sticky nav; `--radius-dialog` / `--shadow-overlay` tokens are reserved and documented, used for `.theme-select` menu backdrop via `option` styling where the platform supports it. Search does not exist in the product (not invented).

## 3. Masthead
- Identity: `.brand-name` "AI Thời Đại" always present, centered, `white-space: nowrap`, 44px desktop / 31.8px mobile; tagline uppercase 11px desktop / 10px mobile, `--text-muted`, max 2 lines.
- Sides (`.mast-left`, `.mast-right`) stay mono meta at ≥861px; stack centered below ≤860px.
- No boxed `.mast-note`, no gradient `border-image`, no `text-shadow`; double rule in ink/`--border-strong`.
- Utility bar above stays a thin dark strip with exactly two `.utility-inner` children (`#utility-date`, `.utility-right`).

## 4. Navigation
- `.topicbar-wrap` is sticky at top (`position: sticky; top: 0; z-index: 60`) with solid `--bg-page` background and 1px `--border-subtle` bottom border; no `backdrop-filter`, no box-shadow.
- Tabs: `.topic-tab` min-height 46px desktop (44px mobile), 12.5px UI font, `aria-selected` tab underlined with `::after` 2px `--accent-primary` (terminal square, magazine rectangular rounded 2px, cosmos gold/lavender). Hover = text color change.
- Horizontal scrolling remains for narrow widths; `.topicbar-tools` stays inside `.topicbar-inner` at the right with a 1px left divider and picker label `Giao diện` always visible (9px mono; stacked above select ≤680px).
- Focus: all tabs and the select show `outline: 2px solid var(--focus-ring); outline-offset: 2px`.

## 5. Lead Story
- Content order and markup unchanged (kicker, title, dek, meta, media).
- Hierarchy: largest headline on the page (`--text-lead`), dek 16–18px summary in `--text-secondary`, meta 12px.
- Media: 16/9, `.lead-media` radius `--radius-image` (2px broadsheet, 4px others), no shadow, no border, no hover zoom. Terminal keeps `.lead-media` hidden per existing identity/test.
- Headlines wrap (`overflow-wrap: anywhere`, `text-wrap: balance`) and never overflow at 360px.

## 6. Article Card variants

### Lead
- Largest headline, longer summary, prominent 16/9 media, meta row at bottom. Flat, no border-radius > 4px.

### Secondary (`.story-card`)
- Flat surface, 1px `--border-subtle` (plus 2px top rule `--border-strong`/accent where theme calls for it), radius `--radius-editorial`, padding 16px, no shadow.
- Hover/focus-within: no transform/shadow; border-color shifts toward `--accent-primary`, title link color `--link-hover` (or `--accent-ink` legacy). Media no zoom.
- Headline `--text-headline` (22.48px at 1440 → 18px mobile clamp floor), summary `--text-summary` (15/14px), meta 12px with hairline top.

### Brief (rows, side list, News Wire rows)
- Headline-led, minimal metadata, image optional (side thumbs 72–92px; rows 150–180px; terminal/cosmos hide as before).
- Dividers instead of card borders; no shadow; meta 12px.

Variants are selected by the existing `app.js` logic and theme compositions — no random variants.

## 7. News List
- Headline-led rows: hairline `border-top`, padding 16–24px vertical, thumb + body grid (unless media hidden), title `--text-headline`, dek clamped 2 lines at `--text-summary`, meta 12px.
- No repeated decorative badges; only `.lang-badge` (source language) and `.raw-pill`/`.kicker` (meaningful classification) remain as small rectangular labels.
- Empty: `.latest-empty` italic editorial note in `--text-muted`. Loading: `.skeleton` blocks static.

## 8. Sidebar modules
- Remain visually subordinate: `.panel` uses flat surface, 1px border, 2px top rule, radius editorial, padding 16–20px, no shadow; `.panel-title` 11px uppercase with hairline bottom.
- `.home-side` is sticky on broadsheet ≥1100px & ≥880px height (`top: calc(var(--header-offset) + var(--space-4))`), grid 3-col on midnight/magazine/cosmos, left sticky 300px on terminal, stacked below main elsewhere and ≤1080px.
- `.quick-brief` and `.about-box` share the flat panel rules (left rule accent for brief, top rule for about); `.about-box` metadata 12px; no glass, no gradients.

## 9. Badge and metadata
- Allowed badges: language (`EN`, `JA`, …), original-status (`Chưa dịch`), category kicker, edition/count meta. Rectangular 4–6px radius, 1px border, no accent pill fills; `.raw-pill` neutral `--bg-page`/`--text-secondary`/`--border-subtle` (cosmos star-gold text only, no gradient).
- Metadata uses `--font-mono`, `--text-meta` (12px floor), `--text-muted`; never competes with headlines.
- Status never encoded by color alone: labels remain (`Đang hiển thị…`, `Chưa dịch`, error text).

## 10. Search and filters
- No free-text search exists in this product; filters are `.raw-chip[data-raw-lang]` with count inside, `aria-pressed`, `lang` attribute, active text/icon contrast ≥ 4.5:1.
- Selected chip is filled with `--accent-primary` / `--on-accent`; unselected is `--bg-surface` / `--text-secondary` with border; hover border-strong; focus ring token; 36px height desktop / 40px mobile (touch target).
- Filter state preserved by existing `app.js`; chips only exist for languages with counts and an unavailable stored language falls back to `all`, so an empty filter result cannot be reached. `.raw-empty` is rendered for a raw article whose feed provides no body (with source CTA); when the archive itself is empty the whole News Wire section is omitted by `app.js` (existing behavior).

## 11. Theme switcher
- Native `<select id="theme-select">` inside `.topicbar-tools`; 5 options in original order/labels; persistence key unchanged; switching keeps the current route.
- Visual: `--bg-elevated` surface, 1px `--border-subtle`, `--radius-control`, `--text-primary`; the chevron is a CSS `background-image` data-URI SVG (no icon font, no external request). Each theme sets its own arrow stroke so the chevron stays visible on its surface: broadsheet `#181512`, midnight `#f4ecdc`, magazine `#4f46e5`, terminal `#0b1220`, cosmos `#f2d68a`; `background-repeat: no-repeat` at the right edge with padding reserved so option text never overlaps it. No `filter` hacks.
- Label `Giao diện` visible at every width (8.5–9px mono, `--text-muted`); select min-height 32px desktop / 28px mobile, min-width 110px, max-width 174px (154px mobile), font-size 11px desktop / 10.5px mobile.
- No full-page flash: theme tokens are CSS variables applied synchronously on `html[data-theme]`.

## 12. Interaction states

| State | Standard |
|---|---|
| Default | Semantic surfaces/text; borders subtle |
| Hover | Color/border/background tint only (`--link-hover`, `--accent-primary` border); no translate/shadow; 140–180ms |
| Focus-visible | `outline: 2px solid var(--focus-ring); outline-offset: 2px` on all links, buttons, chips, tabs, select, toggles; never removed |
| Active/selected | Tab `aria-selected` underline/indicator + text strong; chip `aria-pressed` fill; toggle `aria-expanded` filled ink/paper (or accent) |
| Disabled | `opacity: .55; cursor: not-allowed; pointer-events: none` (existing `.btn[disabled]`/`aria-disabled` extended) |
| Loading | Skeleton blocks `--skeleton-a/b` static (no shimmer animation in final layer) |
| Empty | `.latest-empty`, `.raw-empty` dashed `--border-strong` container flat, explanatory text |
| Error | State card with `--status-danger` left rule + text label + retry `.btn` (existing markup), never color-only |

Essential content is never revealed by hover only. Touch targets ≥ 32px (controls) / 40px (mobile chips/buttons), 44px nav tabs.

## 13. Component review checklist
- [x] Semantic markup (ARIA/roles preserved from `app.js`; only the home lead headline element changed `h2` → `h1`).
- [x] Uses shared tokens (semantic + mapped legacy).
- [x] Documented variants (above).
- [x] Applicable states covered (default/hover/focus-visible/active/selected/disabled/loading/empty/error).
- [x] Keyboard accessible (native links/buttons/select; visible focus ring).
- [x] Works in all five themes.
- [x] Works at desktop/tablet/mobile (verified 1440→360).
- [x] No hardcoded theme-specific color leakage (exceptions documented in `DESIGN_TOKENS.md` §10).
- [x] No change to data or route contracts.
