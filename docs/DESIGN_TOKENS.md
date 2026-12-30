# AI Thời Đại — Design Tokens

**Authority:** Conforms to `DESIGN_SPECIFICATION.md`.
**Scope:** Shared semantic token contract for all five existing themes, implemented in the final `TECHNOLOGY JOURNAL` layer of `www/ai-news-daily/styles.css`.
**Baseline:** Before this upgrade, 15 of the semantic roles were undefined (empty) and components consumed legacy `--paper/--ink/--accent` directly (see `UI_AUDIT.md` AUD-001).

## 1. Token principles
- Components consume semantic tokens, not theme-specific literal colors.
- Every theme defines the same required token roles on `:root` (default broadsheet) and `html[data-theme='…']`.
- Legacy tokens (`--paper`, `--paper-deep`, `--surface`, `--ink`, `--ink-soft`, `--muted`, `--rule`, `--rule-soft`, `--rule-strong`, `--accent`, `--accent-ink`, `--link`, `--on-accent`, `--body-ink`, `--utility-*`, `--shadow-soft`, `--hatch`, `--skeleton-*`, `--code-*`, `--mark-bg`, `--star`) are kept (tests assert `--paper`) and mapped onto the semantic roles where they overlap. Commented "legacy mapping" lines in the final CSS layer do this explicitly.
- Theme-specific values vary; token meaning does not.
- Public theme IDs are not renamed. Theme-specific literals only remain for `--topic-color` (from manifest data) and occasional decorative star accents confined to `cosmos`.
- Exceptions are documented in §10.

## 2. Required semantic color tokens

| Token | Meaning |
|---|---|
| `--bg-page` | Main page background |
| `--bg-surface` | Main content surface (cards, panels, brief, archive rows) |
| `--bg-elevated` | Popover, menu, dialog, select surface |
| `--text-primary` | Primary readable text |
| `--text-secondary` | Supporting text (deks, summaries, secondary copy) |
| `--text-muted` | Low-priority metadata |
| `--accent-primary` | Primary theme accent |
| `--accent-secondary` | Secondary accent (links / contrast accent) |
| `--border-subtle` | Quiet separators |
| `--border-strong` | Prominent separators and rules |
| `--link` | Link color (legacy token, re-declared with semantic value) |
| `--link-hover` | Link hover color |
| `--focus-ring` | Keyboard focus indicator |
| `--status-success` | Success state |
| `--status-warning` | Warning state |
| `--status-danger` | Error/destructive state |

## 3. Typography tokens

Font role tokens: `--font-masthead`, `--font-editorial` (headlines, deks, article body serif voice), `--font-body` (UI copy), `--font-ui` (controls/labels), `--font-mono` (metadata/eyebrows). Each theme aliases its legacy `--serif`/`--sans`/`--mono` and sets `--font-masthead` to the same editorial face.

Type scale tokens (fluid, clamped to spec ranges):

| Token | Value | Desktop | Mobile (390) | Role |
|---|---|---|---|---:|
| `--text-masthead` | `clamp(1.875rem, 1.5rem + 2vw, 2.75rem)` | 44px | 31.8px | Masthead wordmark (spec 40–48 / 30–36) |
| `--text-display` | `clamp(2rem, 1.35rem + 1.8vw, 2.75rem)` | 44px cap | 32px (clamp floor) | Topic title / article H1 (cosmos mobile 31.2px) |
| `--text-lead` | `clamp(1.75rem, 1.35rem + 1.8vw, 2.75rem)` | 44px | 28.62px (28.08px at 360) | Lead headline (spec 36–44 / 28–34); terminal overrides to `clamp(1.75rem, 1.35rem + 1.7vw, 2.625rem)` → 42px / 28.23px |
| `--text-section` | `clamp(1.3125rem, 1.1rem + 0.9vw, 1.75rem)` | 28px | 21.11px (21px at 360) | Section titles (spec 24–28 / 21–24) |
| `--text-headline` | `clamp(1.125rem, 1rem + 0.45vw, 1.5rem)` | 22.48px | 18px (clamp floor) | Card/row/feature headlines (spec 18–24 / 17–21) |
| `--text-body` | `1.0625rem` (mobile `1rem`) | 17px | 16px | Base body (spec 16–18 / 16–17) |
| `--text-article` | `1.125rem` (mobile `1.0625rem`) | 18px | 17px | Article body copy |
| `--text-summary` | `0.9375rem` (mobile `0.875rem`) | 15px | 14px | Summaries/deks (spec 14–16 / 14–15) |
| `--text-meta` | `0.75rem` | 12px | 12px | Metadata floor (spec 12–13 / 12 min) |
| `--text-label` | `0.6875rem` | 11px | 11px | Eyebrows/section labels (uppercase, letter-spaced) |
| `--leading-tight` | `1.08` | — | — | Display headlines |
| `--leading-snug` | `1.22` | — | — | Card/row headlines |
| `--leading-normal` | `1.58` | — | — | UI/summary copy |
| `--leading-relaxed` | `1.72` | — | — | Article body |

Mobile overrides for `--text-body`, `--text-article`, `--text-summary` are applied at `@media (max-width: 680px)`. Actual rendered range at 1440/390 is checked in `VISUAL_REGRESSION.md`.

Fonts with Vietnamese diacritics: Newsreader/Be Vietnam Pro (broadsheet), Playfair Display/Inter (midnight), Fraunces/Plus Jakarta Sans (magazine), Space Grotesk (terminal), Cormorant Garamond/Manrope (cosmos). No extra weights added; weights already loaded by `link#theme-fonts` are reused (400/500/600/700/800).

## 4. Spacing tokens

| Token | Value |
|---|---:|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 24px |
| `--space-6` | 32px |
| `--space-7` | 48px |
| `--space-8` | 64px |

Component usage: grid gaps `--space-6`/`--space-5`; card padding `--space-4`; stack rhythm `--space-3`/`--space-4`; section vertical padding `--space-6` (mobile `--space-5`); no arbitrary 13/15/17/22px one-offs in the final layer.

## 5. Shape and elevation tokens

| Token | Broadsheet | Midnight | Magazine | Terminal | Cosmos | Meaning |
|---|---:|---:|---:|---:|---:|---|
| `--radius-editorial` | 0px | 2px | 4px | 0px | 2px | Cards, panels, editorial blocks (spec 0–4) |
| `--radius-image` | 2px | 4px | 4px | 0px | 4px | Lead/card/row/article images (spec 2–6) |
| `--radius-control` | 6px | 6px | 6px | 4px | 6px | Buttons, selects, chips (spec 4–8) |
| `--radius-dialog` | 8px | 10px | 10px | 8px | 10px | Menus, popovers, dialogs (spec 8–12) |
| `--radius-pill` | 999px | 999px | 999px | 999px | 999px | Reserved: dot/topic marker only; never cards or buttons |
| `--shadow-subtle` | `0 1px 2px rgba(24,21,18,.06)` | `0 1px 2px rgba(0,0,0,.45)` | `0 1px 2px rgba(34,28,83,.07)` | `0 1px 2px rgba(11,18,32,.06)` | `0 1px 2px rgba(0,0,0,.45)` | Layered surfaces only |
| `--shadow-overlay` | `0 10px 28px rgba(24,21,18,.14)` | `0 14px 36px rgba(0,0,0,.6)` | `0 12px 32px rgba(34,28,83,.16)` | `0 10px 26px rgba(11,18,32,.14)` | `0 14px 36px rgba(0,0,0,.6)` | Select menu, overlay |

Legacy `--shadow-card`, `--shadow-hover`, `--radius-lg` are neutralized in the final layer (`none` / `2px`) so any rule still referencing them cannot reintroduce shadows or large radii. Cards, panels, cards hover, raw rows, article-notice, quick brief: **no shadow, no transform**. Surfaces are separated by whitespace and 1px borders / top rules.

## 6. Layout tokens

| Token | Value | Notes |
|---|---:|---|
| `--content-max` | `1240px` | Replaces 1320px container (`--container: var(--content-max)`) |
| `--article-reading-max` | `720px` | Reading column inside 680–760px |
| `--article-main-max` | `760px` | `.article-main` cap (article + side still fit 1240) |
| `--layout-gap` | `32px` | Home main/sidebar and lead gap (spec 28–36) |
| `--layout-gap-sm` | `24px` | Secondary stacks |
| `--page-gutter` | `clamp(16px, 2.5vw, 24px)` | Desktop 24px at 1440 |
| `--page-gutter-mobile` | `18px` | ≤680px (spec 16–20) |
| `--sidebar-width` | `300px` | Terminal left sticky sidebar |
| `--lead-side-min` | `300px` | Lead side column minimum before stacking |
| `--header-offset` | `64px` | Sticky nav scroll padding |

Home grid: lead `.lead-grid` two columns `minmax(0, 7fr) minmax(0, 3fr)` (≈70/30) on broadsheet ≥1101px; `.home-body` `minmax(0, 7fr) minmax(0, 3fr)` with `gap: var(--layout-gap)`; broardsheet `.home-side` sticky `top: calc(var(--header-offset) + var(--space-4))`. Other themes keep their intentional compositions (single-col lead / side below, left sidebar for terminal, cover lead for magazine, centered portal for cosmos).

## 7. Motion tokens

| Token | Value |
|---|---:|
| `--motion-fast` | `140ms` |
| `--motion-standard` | `180ms` |
| `--motion-slow` | `260ms` |
| `--ease-standard` | `cubic-bezier(0.22, 0.61, 0.36, 1)` |

Motion is limited to color/border/background/opacity transitions on interactive controls and `:focus-visible` feedback. No auto-playing ticker animation, no pulsing dots, no card hover lift, no image zoom. `@media (prefers-reduced-motion: reduce)` sets `animation: none`, `transition: none`, `scroll-behavior: auto` for all component selectors and hides the ticker track overflow behaviour unchanged (scroll remains user-driven).

## 8. Theme token matrix

| Token role | Broadsheet (`broadsheet`) | Midnight (`midnight`) | Magazine (`magazine`) | Terminal (`terminal`) | Cosmos (`cosmos`) |
|---|---|---|---|---|---|
| `--bg-page` | `#f4efe5` | `#0d1424` | `#faf7f2` | `#eef1f5` | `#070b1a` |
| `--bg-surface` | `#fffcf6` | `#16223b` | `#ffffff` | `#ffffff` | `#111a3a` |
| `--bg-elevated` | `#fffaf0` | `#1a2946` | `#ffffff` | `#ffffff` | `#18234a` |
| `--text-primary` | `#181512` | `#f4ecdc` | `#191622` | `#0b1220` | `#f2edff` |
| `--text-secondary` | `#4a4239` | `#cfc6b4` | `#46415a` | `#334155` | `#c9c2e8` |
| `--text-muted` | `#6b6156` | `#a39b8a` | `#6d677f` | `#52607a` | `#9c95c4` |
| `--accent-primary` | `#b3261e` | `#e2b65f` | `#4f46e5` | `#1d4ed8` | `#c9a6ff` |
| `--accent-secondary` | `#1e4f7a` | `#8cb9ea` | `#0f766e` | `#0b1220` | `#f2d68a` |
| `--border-subtle` | `#d6ccbc` | `#27344f` | `#e4deee` | `#c9d2de` | `#27325f` |
| `--border-strong` | `#181512` | `#b8934a` | `#2b2358` | `#0b1220` | `#b9a2f5` |
| `--link` | `#1e4f7a` | `#8cb9ea` | `#0f766e` | `#1d4ed8` | `#8ee3ff` |
| `--link-hover` | `#b3261e` | `#b9d4f5` | `#4f46e5` | `#1e3a8a` | `#c9a6ff` |
| `--focus-ring` | `#b3261e` | `#e2b65f` | `#4f46e5` | `#1d4ed8` | `#f2d68a` |
| `--status-success` | `#2f6b3a` | `#6fcf97` | `#15803d` | `#146c36` | `#7ee0b8` |
| `--status-warning` | `#8a5a00` | `#e2b65f` | `#b45309` | `#92400e` | `#f2d68a` |
| `--status-danger` | `#b3261e` | `#ff8a7a` | `#b91c1c` | `#b91c1c` | `#ff9a9a` |
| Editorial font | Newsreader (`--font-editorial`) | Playfair Display | Fraunces | Space Grotesk | Cormorant Garamond |
| Body/UI font | Be Vietnam Pro | Inter | Plus Jakarta Sans | Space Grotesk | Manrope |
| Mono | IBM Plex Mono | IBM Plex Mono | IBM Plex Mono | IBM Plex Mono | IBM Plex Mono |
| Masthead size @1440 | 44px | 44px | 44px | 42px | 44px |
| Lead size @1440 | 44px | 44px | 44px | 42px | 44px |

Contrast notes (WCAG AA): primary ink/text pairs are ≥ 7:1 on page and surface in all themes; secondary ≥ 4.5:1; muted ≥ 4.5:1 on page (broadsheet `#6b6156` on `#f4efe5` 5.28:1, on `#fffcf6` 5.91:1; midnight `#a39b8a` on `#0d1424` 6.66:1; cosmos `#9c95c4` on `#070b1a` 7.01:1). Accent-on-surface for text/links is checked in `VISUAL_REGRESSION.md` §8; `--accent-primary` is used for fills/underlines/rules and text where contrast passes (magazine indigo on white 6.29:1; terminal blue on white 6.70:1; broadsheet red on paper 5.70:1; midnight gold and cosmos lavender pass comfortably on their dark surfaces — exact values in `docs/ui-after/verify-static.json`). Status colors come with text labels/dots, never color alone. Terminal originally reused `#15803d`/`#b45309`, which measured 4.43:1 on `#eef1f5` (below 4.5); they were darkened to `#146c36` (5.74:1) and `#92400e` (6.26:1) so every status token passes AA on both `--bg-page` and `--bg-surface`. Measured ratios for every token pair and representative rendered elements are recorded in `docs/ui-after/verify-static.json` (`themes.*.tokenContrast`, `renderedContrast`).

## 9. Editorial Premium reference palette

Reference only; the broadsheet theme already aligns with this direction and keeps its own brand values (`#f4efe5` paper, `#181512` ink, `#b3261e` red, `#1e4f7a` link). No theme's `--paper` value was changed.

## 10. Implementation rules and exceptions
- All tokens live in one predictable location: the header of the appended `TECHNOLOGY JOURNAL` layer (`:root` + `html[data-theme='…']` token blocks), after all legacy layers so they win the cascade.
- Theme values are scoped to `html[data-theme='…']` / `html[data-theme]` selectors; no unscoped theme overrides.
- Shared components use only semantic or legacy-mapped tokens; no hardcoded theme colors inside component rules in the final layer, except:
  - `html[data-theme='cosmos']` star-field background (documented sparse accent, uses `rgba(242,214,138,…)` / `rgba(201,166,255,…)` for 1px stars) and terminal grid lines (uses `rgba(11,18,32,.035)`), both decorative and disabled under `prefers-reduced-motion` where animated.
  - `--topic-color` fallback from manifest `categories[].color` (data-driven, not a theme color).
  - `color-mix(in srgb, var(--accent-primary) …, transparent)` tints for subtle backgrounds/borders derived from semantic tokens.
- `--skeleton-a/--skeleton-b` shimmer is kept but the shimmer animation is disabled in the final layer for a calm static loading block (state remains distinguishable).
- Exceptions are limited to the two sub-rules above and reviewed in `VISUAL_REGRESSION.md`.
