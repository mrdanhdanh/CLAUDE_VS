# PRD — AI Thời Đại · Technology Journal UI Upgrade

- **Source of truth:** `docs/DESIGN_SPECIFICATION.md` (v1.0) + `docs/{UI_AUDIT,DESIGN_TOKENS,THEME_GUIDELINES,COMPONENT_GUIDELINES,RESPONSIVE_GUIDELINES,VISUAL_REGRESSION}.md`.
- **App:** `www/ai-news-daily/` (static, hash-routed, GitHub Pages relative paths).
- **Goal:** Refine all five existing themes (`broadsheet`, `midnight`, `magazine`, `terminal`, `cosmos`) into one coherent Technology Journal design system while preserving each theme's identity, all IDs/names/persistence, routes, data and features.

## Scope
- Refine shared semantic tokens, typography scale, spacing, radii, focus/status states, editorial hierarchy, homepage composition, category page, article detail, News Wire / Bản tin gốc, footer and responsive behavior.
- Remove/reduce anti-patterns: heavy rounded cards, glassmorphism/backdrop-filter, large shadows, gradient text/glows, hover lift, decorative pill saturation, tiny metadata, repetitive cards.
- Preserve application logic, JSON schemas, manifest/state contracts, routes, theme loading/persistence and all existing features.
- Keep the 5 theme IDs/names/labels/fonts/persisted keys unchanged. Do not add or remove a theme.

## Non-goals
- No rewrite of pipeline, data or translation logic; no new frameworks/dependencies; no data contract changes.
- No fabricated photography or logo assets. Existing generated illustrations stay but are used selectively (rows/News Wire/terminal/cosmos sides are text-first; captions disclose AI generation).

## Persistence
- Theme preference: `localStorage['ai-news-daily:theme']` · F5: preserved · Scope: per-browser. Existing inline head bootstrap is kept.

## Success criteria
- All five themes verified independently at 1440/1280/1024/768/390/360 with no horizontal overflow, no console/page errors, no failed local assets.
- Functional Playwright suite passes (design assertions updated only where the spec intentionally changes geometry).
- All §17 docs populated with real inventory, token values, theme worksheets, component rules, responsive checks and before/after evidence.
- Gates A–F reported honestly in `docs/VISUAL_REGRESSION.md`.
