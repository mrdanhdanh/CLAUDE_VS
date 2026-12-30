# AI Thời Đại — Theme Guidelines

**Scope:** All five existing themes.
**Authority:** `DESIGN_SPECIFICATION.md`.
**Implementation:** Final `TECHNOLOGY JOURNAL` layer appended to `www/ai-news-daily/styles.css` (after the legacy theme blocks and archive overrides). No theme ID, label, option order, persistence key, or font URL was changed.

## 1. Governing rule

All five themes remain real, selectable product experiences under the shared Technology Journal system. Each retains its exact name, identifier, selection behavior and recognizable identity. The exact IDs/labels below were discovered from `index.html` and `styles.css` — not assumed.

## 2. Theme inventory

| Slot | Actual theme name (picker label) | Exact ID/key | Existing visual identity | Main token file/selector |
|---|---|---|---|---|
| Theme 1 | Broadsheet · Báo giấy (default) | `broadsheet` | Warm paper, black ink, muted red; Newsreader/Be Vietnam Pro; centered broadsheet masthead; 2-col lead; sticky right sidebar; double rule | `:root` + base layer (default), `html[data-theme='broadsheet']` optional overrides |
| Theme 2 | Đèn đêm · Tối | `midnight` | Deep navy night edition, cream text, gold accent; Playfair Display/Inter; single-column lead; 3-col side & sidebar cards; dark `color-scheme` | `html[data-theme='midnight']` |
| Theme 3 | Tạp chí · Hiện đại | `magazine` | Warm white, indigo primary, teal secondary; Fraunces/Plus Jakarta Sans; cover-style single-column lead; 2-col mosaic side list; 3-col sidebar | `html[data-theme='magazine']` |
| Theme 4 | Kỹ thuật · Tối giản | `terminal` | Cool gray, blue accent; Space Grotesk; sticky LEFT sidebar (300px) with main on right; text-first (card/row/lead media hidden); crisp square geometry | `html[data-theme='terminal']` |
| Theme 5 | Huyền bí · Vũ trụ | `cosmos` | Deep space navy, lavender accent, star gold; Cormorant Garamond/Manrope; centered portal lead; text-only numbered side list; 4-up latest grid; 3-col sidebar | `html[data-theme='cosmos']` |

Token values for every theme: see `DESIGN_TOKENS.md` §8.

## 3. Shared invariants across all themes

All themes share:
- Semantic meaning of the 16 color tokens + typography/spacing/shape/layout/motion tokens.
- Information hierarchy: utility bar → masthead → nav → lead → top stories → ticker/brief → "Mỗi cập nhật" → sidebar → "Bản tin gốc" → footer.
- Component behavior (theme picker, tabs, quick brief toggle, News Wire chips/pagination, article links).
- Navigation and hash-route behavior; theme switch never resets route.
- Article data, metadata fields and source attribution.
- Accessibility: `--focus-ring` focus-visible ring, contrast, semantics, reduced-motion, keyboard.
- Responsive breakpoints: 1101+/1081 desktop, 1024 boundary, ≤1080 tablet collapse, ≤860 lead/masthead stack, ≤680 mobile (gutter 18px, single column, metadata floor 12px).
- Loading, empty and error state styling with semantic tokens.
- Image presentation: 16/9 lead/card/row frames, 4px radius (0px terminal), no shadows, no zoom on hover, article hero always visible on article pages.

A user must not lose functionality when switching themes.

## 4. Permitted theme differences

Themes differ deliberately in: palette, serif/sans mix, masthead treatment (centered broadsheet vs editorial nameplate vs cover vs technical label vs portal), border/surface treatment (hairlines, gold top rules, flat blocks, square grid, dark flat panels), obvious composition differences (2-col lead vs single-col vs cover vs left sidebar vs centered portal), density within the balanced range, and restrained decoration (sparse star field in cosmos, fine grid in terminal only).

## 5. Theme-specific refinement worksheet

### Theme: Broadsheet · Báo giấy
- Exact ID/key: `broadsheet` (default, `:root`)
- Current visual identity: warm paper `#f4efe5`, ink `#181512`, red `#b3261e`, blue links `#1e4f7a`, Newsreader/Be Vietnam Pro, centered masthead with double rule, 2-col lead, sticky right sidebar.
- Existing user expectations: newspaper front page; strongest lead; quiet serif reading experience; sticky right rail with briefs/economy panels.
- Main strengths to preserve: warm paper, serif authority, centered masthead, 2-col lead + sticky right sidebar, section rules.
- Main visual problems (AUD-002/003/005/007/009/010/011/020): oversized wordmark/headline, 16px rounded shadow cards with lift, gradient border + dotted/gradient body, lead split 63/37 and 1320px container, pill buttons/ticker, tiny metadata.
- Palette direction: unchanged brand values mapped to semantic tokens (page `#f4efe5`, surface `#fffcf6`, accent `#b3261e`, secondary `#1e4f7a`).
- Typography direction: Newsreader for masthead/headlines/deks; Be Vietnam Pro for UI; masthead 44px desktop / 31.8px mobile (31.2px at 360); lead 44/28.6; section 28/21.1; article H1 44/32; body 17/16; article 18/17; summary 15/14; meta 12px floor.
- Surface/border direction: flat surface cards/panels (radius 0), hairlines `--border-subtle`, strong 2–3px top/bottom rules (`--border-strong`), no shadows, no hover lift; sidebar modules = top rule + dividers, no card box shadow.
- Image treatment: 16/9, radius 2px, flat (no shadow), no zoom.
- Homepage composition: container 1240px; lead grid 7fr/3fr (~70/30) with side list (thumb 72px, numbered); ticker = compact flat strip (label + scrollable items, hairline top/bottom, no pill); home-body 7fr/3fr with sticky right sidebar (top offset header + 16px); latest 2-col grid of flat cards with top rule; rows below.
- Article page treatment: main + 290px sticky side; title 44px; body max 720px, 18px Newsreader; flat hero radius 2px; quick brief flat panel with left accent rule 3px; about box flat.
- News Wire treatment: headline-led 2-col list inside plain surface rows with top hairline; rectangular chips; count as plain mono text; no shadows, no lift.
- Mobile behavior: single column, gutter 18px, masthead 31.8px, lead 28.6px, images full width; sidebar after main; ticker compact; cards stacked.
- Light/dark behavior: light (art-directed print); no dark variant.
- Components needing variants: lead side list (thumb+number), sticky sidebar, topic tab underline (red), quick brief, raw row.
- Risks and regression cases: `.brand-name` nowrap on 360px; sticky sidebar height on short viewports; `.lead-grid` 2-col assertion at 1280; article-side width 290; raw grid col count.

### Theme: Đèn đêm · Tối
- Exact ID/key: `midnight`
- Current visual identity: deep navy `#0d1424`/`#16223b`, cream `#f4ecdc`, gold `#e2b65f`, Playfair Display/Inter, `color-scheme: dark`, single-column lead, 3-col `.side-list` and 3-col `.home-side` gold-topped cards.
- Existing user expectations: calm night reading; gold accents; cards with visible gold top rule; single-column lead.
- Main strengths to preserve: dark navy palette, gold top rules, Playfair voice, single-column lead, 3-col side list and 3-col sidebar grid.
- Main visual problems (AUD-005/007/008/019/020): 16px radius shadowed gold-top cards with hover lift, top glow radial gradient, tiny 12.5px deks, pill buttons/chips, 1320px container.
- Palette direction: unchanged brand values; semantic tokens dark art-directed (page `#0d1424`, surface `#16223b`, accent `#e2b65f`, secondary `#8cb9ea`, text `#f4ecdc`/`#cfc6b4`/`#a39b8a`).
- Typography direction: Playfair for masthead/headlines/deks; Inter for UI/body; lead 44/28.6; section 28/21.1; headline 22.5/18; body 17/16; article 18/17; meta 12px; article H1 44/32.
- Surface/border direction: flat surface blocks radius 2px, gold top rule `2px solid var(--accent-primary)` on cards/panels, 1px `--border-subtle` elsewhere; zero shadows/hover lift; remove body radial glow (flat navy page, optional no texture).
- Image treatment: 16/9 lead 4px radius flat; cards keep 16/9 media flat; no zoom.
- Homepage composition: container 1240px; single-column lead (`.lead-grid` 1 col) with wide media, 3-col side list below; ticker flat dark strip with gold label text (no pill/glow); home-body single col; home-side 3-col grid of flat gold-topped cards; latest 2-col cards (flat).
- Article page treatment: title 44px; body 18px Playfair max 720px; flat hero radius 4px; side cards flat; quick brief flat panel with gold left rule; about box gold-top flat.
- News Wire treatment: flat rows on surface radius 2px, gold top hairline; chips rectangular 6px, selected = gold fill with `--on-accent` text; count plain mono.
- Mobile behavior: single column; masthead 31.8px; lead 28.6px; 3-col side list collapses to 1 col ≤680; home-side 1 col ≤860; gutter 18px.
- Light/dark behavior: dark (`color-scheme: dark`).
- Components needing variants: gold-topped cards/panels, dark ticker, dark quick brief, dark raw rows.
- Risks: test asserts `.panel` non-transparent background, radius ≠ 0, border-top-width > 0; `.lead-grid` 1 col split length 1; `.side-list` 3 cols; `.home-side` 3 cols; `--paper` stays `#0d1424`; contrast of muted text.

### Theme: Tạp chí · Hiện đại
- Exact ID/key: `magazine`
- Current visual identity: warm white `#faf7f2`, indigo `#4f46e5`, teal link `#0f766e`; Fraunces + Plus Jakarta Sans; single-column cover lead; 2-col mosaic `.side-list` (first item spans both columns); 3-col `.home-side`; soft rounded surfaces (18–20px).
- Existing user expectations: modern magazine cover; expressive serif; indigo accents; editorial mosaic; clean white surfaces.
- Main strengths to preserve: Fraunces voice, indigo/teal palette, cover lead, 2-col mosaic side list, 3-col sidebar, active pill/rounded tab character (adapted to 4px editorial radius).
- Main visual problems (AUD-005/006/007/018/020): 18px radii + shadows + lift feel SaaS; gradient body washes; pill buttons/raw chips/count; 1320px container; tiny deks.
- Palette direction: unchanged brand values; page `#faf7f2`, surface `#ffffff`, accent `#4f46e5`, secondary `#0f766e`, text `#191622`/`#46415a`/`#6d677f`.
- Typography direction: Fraunces for masthead/headlines/deks; Plus Jakarta Sans for UI/body; lead 44/28.6; section 28/21.1; article H1 44/32; body 17/16; article 18/17; summary 15/14; meta 12px.
- Surface/border direction: flat surfaces radius 4px (`--radius-editorial`), no shadows/lift; thin `--border-subtle` borders; indigo top rules (2px) on panels/cards; page background flat warm white (remove radial washes); selected tab rectangular (radius 4px top) with indigo underline/indicator.
- Image treatment: 16/9, radius 4px, flat; cover lead media edge-to-edge within column; no zoom.
- Homepage composition: container 1240px; single-col cover lead (`.lead-main` wider media, title below); 2-col mosaic side list (first item spans 2 cols); ticker flat strip with indigo label text; home-body single col; home-side 3-col flat cards with indigo top rule; latest 2-col compact flat cards.
- Article page treatment: title 44px; body 18px Fraunces max 720px; flat hero 4px; `.article-side` grid static (2 cols); quick brief flat panel with indigo left rule (radius 4px); about box flat.
- News Wire treatment: flat 2-col headline-led rows on white with 1px border, radius 4px, indigo left/top rule; chips rectangular 6px, selected indigo fill; count plain mono.
- Mobile behavior: single column; side mosaic 1 col; home-side 1 col; gutter 18px; masthead 31.8px; lead 28.6px.
- Light/dark behavior: light.
- Components needing variants: cover lead, mosaic side list, 3-col home-side, rectangular selected tab, flat quick brief.
- Risks: test asserts `.lead-grid` 1 col, `.side-list` 2-col grid (and first item spans), card radius 2–4px (existing assertion will be updated from 18px), tab radius not 999px, article-side static grid, `--paper` `#faf7f2`; font string `Fraunces`.

### Theme: Kỹ thuật · Tối giản
- Exact ID/key: `terminal`
- Current visual identity: cool gray `#eef1f5`, blue `#1d4ed8`; Space Grotesk; sticky LEFT sidebar via `grid-template-areas: side main` 300px/1fr (≥1081px); media hidden in cards/rows/lead; crisp geometry (`--radius: 0px`); faint 32px grid background.
- Existing user expectations: technical, text-first reading console; left sidebar navigation/summary; no images in feeds; blue links; square UI.
- Main strengths to preserve: left sticky sidebar on desktop, text-first cards (no card/row media), square geometry, Space Grotesk, cool gray/blue palette, grid-paper background (kept very faint).
- Main visual problems (AUD-006/007/017/020): card/panel radius 8px + shadows from later layer; pill buttons; 1320px container; tiny 12.5px deks; `backdrop-filter` on sticky nav; oversized masthead.
- Palette direction: unchanged brand values; page `#eef1f5`, surface `#ffffff`, accent `#1d4ed8`, secondary `#0b1220`, text `#0b1220`/`#334155`/`#52607a`.
- Typography direction: Space Grotesk everywhere (masthead slightly tighter tracking); masthead/lead `clamp(1.75rem, 1.35rem + 1.7vw, 2.625rem)` → 42/28.23; section 28/21.1; headline 22.5/18; body 17/16; article 18/17; meta 12px; mono for eyebrows/section notes; article H1 44/32 (uses default display scale).
- Surface/border direction: square/flat: cards/panels radius 0–2px, 1px `--border-subtle` all around + 2px `--border-strong` top rule (ink); no shadows, no hover lift; nav solid `--bg-page` (no blur); body faint 32px grid kept at ~0.03 alpha or removed in favor of flat page (final: barely-visible grid kept, static).
- Image treatment: media hidden in `.card-media`, `.row-media`, `.lead-media`, `.side-thumb`, `.feature-media` (preserves existing test-required hiding of card/row/lead media); article hero and article body images remain visible (radius 0, flat).
- Homepage composition: container 1240px; lead single column text-first; side list 3 cols; ticker compact flat strip with square label chip (radius 0–2, blue fill) no pulse; home-body `grid-template-columns: 300px minmax(0,1fr); grid-template-areas: "side main"`; `.home-side` left sticky; latest 2 cols flat cards with top ink rule.
- Article page treatment: H1 42px; body 18px Space Grotesk max 720px; hero image visible, square, flat; `.article-side` static below/right per existing; quick brief square panel with blue left bar; about box flat.
- News Wire treatment: 2-col list of flat square rows with top ink rule; chips square (radius 2–4px, mono labels); selected blue fill; count mono plain.
- Mobile behavior: ≤1080 home-body single column with order main then side (or side after main) matching existing stack; lead 28px; gutter 18px; no media in cards.
- Light/dark behavior: light.
- Components needing variants: left sidebar layout, text-only cards, square ticker label, mono chips.
- Risks: test asserts `.home-body` 2 cols with grid areas containing `side main`, `.home-side` sticky, side left of main, card/row media display none, card/panel radius ≤4px (existing 8px assertion will be updated), `--paper` `#eef1f5`, font string `Space+Grotesk`, article hero visible on article route.

### Theme: Huyền bí · Vũ trụ
- Exact ID/key: `cosmos`
- Current visual identity: deep navy `#070b1a`/`#111a3a`, lavender `#c9a6ff`, star gold `#f2d68a`, cyan link `#8ee3ff`; Cormorant Garamond + Manrope; centered portal lead (`.lead-main` text-align center, max 1000px); text-only numbered 3-col `.side-list` (no thumbs); 4-up `.latest-grid`; 3-col `.home-side`; centered article head; 2-col static `.article-side`.
- Existing user expectations: poetic astronomy portal; centered serif display; lavender/gold accents; 4-up latest; text-only side list; spacious dark canvas.
- Main strengths to preserve: dark navy, lavender + star gold, Cormorant/Manrope pairing, centered portal lead, 3-col numbered text-only side list, 4-up latest grid, 3-col home-side, centered article header, 2-col article side.
- Main visual problems (AUD-005/008/018/020): gradient-clipped text + glow text-shadows, glass/gradient card backgrounds, dense animated-looking star field, 18–26px radii, shadows, pill chips, 1320px container, gradient ticker.
- Palette direction: unchanged brand values; page `#070b1a`, surface `#111a3a`, elevated `#18234a`, accent lavender `#c9a6ff`, secondary star gold `#f2d68a`, text `#f2edff`/`#c9c2e8`/`#9c95c4`, borders `#27325f`/`#b9a2f5`.
- Typography direction: Cormorant Garamond for masthead/display/headlines/deks; Manrope for UI; article body Cormorant Garamond (`--text-article`: 18px desktop / 17px mobile, `--leading-relaxed`); summary 15/14 Manrope; lead 44/31.2 (`clamp(1.75rem, 8vw, 2.3rem)` ≤680); article H1 44/31.2 (`clamp(1.9rem, 8vw, 2.4rem)` ≤680); section 28/21.1; headline 22.5/18; meta 12px; letter-spacing on uppercase labels wide.
- Surface/border direction: flat dark surfaces (radius 2–4px), no gradient background images, no glass/blur, no glow/text-shadow, no gradient-clipped text; sparse static stars only as page-level 3–4 dot layers with low density (or none) and no colored nebula washes; borders `--border-subtle`, accent top/left rules lavender/gold.
- Image treatment: lead media 16/9 radius 4px flat; no glow; article hero radius 4px; images untouched by filters.
- Homepage composition: container 1240px; centered portal lead (lead-main max 1000px, margin auto, title centered, meta centered, circular/lavender-free quiet meta); lead side full-width below with 3-col numbered text-only list; ticker flat dark strip with star-gold label text, no gradient; home-body 1 col; home-side 3-col flat cards with lavender top rule; 4-up latest grid of flat cards with 1px border + subtle star-gold top hairline.
- Article page treatment: centered `.article-head` (title, dek, meta), H1 44px; hero flat radius 4px; body Manrope or Cormorant 18–19px max 720px; `.article-side` 2-col static; quick brief flat panel radius 4px, no gradient, border-left gold 3px or none; about box flat.
- News Wire treatment: 2-col list of flat rows radius 2px, lavender/gold hairline top; chips rectangular 6px, selected lavender fill with dark text; count plain mono; no gradient background images.
- Mobile behavior: single column; 4-up latest collapses 2 cols ≤1080? (existing: 4→2→1); 3-col side list → 2 → 1; home-side 3→2→1; gutter 18px; masthead 31.8px; lead 28.6px.
- Light/dark behavior: dark (`color-scheme: dark`).
- Components needing variants: centered portal lead, numbered text-only side list, 4-up latest, centered article head, dark flat panels.
- Risks: test asserts `.lead-main` centered, `.lead-media` aspect 16/9 & radius ≤6px (updated from 26px), `.side-list` 3 cols, `.side-thumb` display none, `.latest-grid` 4 cols, `.home-body` 1 col, `.home-side` 3 cols, `.article-side` grid 2 cols static, story-card/panel `background-image: none`, radius ≤4px (updated from 18px), quick-brief border-left/radius assertions updated, `--paper` `#070b1a`, font string `Cormorant+Garamond` + `Manrope`.

## 6. Theme isolation
- Theme tokens are scoped to `:root` (broadsheet default) and `html[data-theme='…']` blocks in the final layer. Component rules use `html[data-theme] …` only where the shared rule is not enough; theme composition overrides use `html[data-theme='…'] …` placed after shared rules in the final layer.
- Theme switching is verified on home, topic, article and raw-article routes at multiple widths; route is preserved; saved theme re-applies on reload (e2e covers it).
- No theme block touches another theme's selectors.
- No flash-of-unstyled theme is introduced: the inline theme bootstrap in `index.html` is untouched (no FOUC changes).

## 7. Visual identity guardrails
Do not: make all themes identical except accent; remove or rename a theme; replace a theme with a generic preset; add gradients/neon/glow/glass; force rounded cards everywhere; add decorative badges.
Do: preserve each theme's strongest trait (broadsheet print lead + sticky rail; midnight gold-top night cards; magazine cover + mosaic; terminal left sticky text-first; cosmos centered portal + numbered list + 4-up); improve typography/spacing; use flat editorial surfaces; keep every theme intentional.

## 8. Theme acceptance checklist

For each of the five themes (final status lives in `VISUAL_REGRESSION.md`):
- [x] Existing name and ID preserved.
- [x] Distinct identity retained.
- [x] Shared semantic tokens implemented.
- [x] Homepage checked.
- [x] Article page checked.
- [x] News Wire checked.
- [x] Desktop checked.
- [x] Tablet checked.
- [x] Mobile checked.
- [x] Supported light/dark states checked.
- [x] Keyboard focus and contrast checked.
- [x] No cross-theme CSS leakage.
- [x] Theme switching preserves route and content.
