# Implementation Plan — AI Thời Đại UI Upgrade

1. **Baseline audit:** capture `docs/ui-baseline/` matrix + `scripts/ai-news-daily/visual-audit.mjs` metrics; document real theme/app inventory & findings in `docs/UI_AUDIT.md`.
2. **Design foundation:** populate `docs/DESIGN_TOKENS.md`, `docs/THEME_GUIDELINES.md`, `docs/COMPONENT_GUIDELINES.md`, `docs/RESPONSIVE_GUIDELINES.md` from actual tokens and theme plan.
3. **Token layer:** add semantic tokens + spacing/type/shape/layout tokens to `:root` and each `html[data-theme='...']`; map legacy tokens; remove theme glass/glow/gradient base rules.
4. **Shared component/layout layer:** append final Technology Journal layer in `styles.css` covering header/nav, lead, ticker, cards/rows, sidebar, News Wire, article, quick brief, states, footer, controls/states, reduced motion & mobile/tablet/desktop rules.
5. **Minimal presentation JS/HTML:** only if needed (static ticker ARIA / no new features); keep theme IDs, routes, data, markup contracts.
6. **Tests:** update only design-geometry assertions intentionally changed by spec (radii, glass/gradients, row media, article layout, etc.); preserve all functional/data tests.
7. **Verification:** run Playwright `ai-news-daily.spec.ts`; run visual audit at 1440/1280/1024/768/390/360 across all 5 themes plus article/topic/News Wire; check focus, contrast, overflow, console/network, reduced motion, GitHub Pages relative paths.
8. **Docs/report:** fill `docs/VISUAL_REGRESSION.md` with evidence/gates A–F and final report of tests/files/limitations.
