# Design Plan — Technology Journal across 5 themes

## Design system
- Add semantic tokens (`--bg-page`, `--bg-surface`, `--bg-elevated`, text/accent/border/status/focus/link) to every theme block; map existing legacy tokens (`--paper`, `--ink`, `--accent`, ...) to semantic tokens for compatibility.
- Type scale from the spec: masthead 40–48/30–36, lead & article H1 36–44/28–34, section 24–28/21–24, headlines 18–24/17–21, body 17/16, summary 15/14, metadata 12 minimum.
- Spacing 4/8/12/16/24/32/48/64; radii editorial 0–4, image 4, control 6, dialog 10; remove shadow/glass/gradient decoration on cards; container 1240px; home main/sidebar ≈ 70/30; reading width 680–760; mobile gutter 16–20.
- Shared components: utility bar, masthead, sticky nav with theme select, lead/secondary/brief variants, flat sidebar modules, static ticker (no auto motion; reduced-motion respected), News Wire list, article layout, quick brief, footer, state cards.
- States: focus-visible ring, hover color/border only, active/selected, disabled, skeleton/loading, empty/error, reduced-motion.

## Theme expressions
| Theme | Identity retained | Refinement |
|---|---|---|
| `broadsheet` | Warm paper + ink + red, Newsreader, centered masthead, 2-col lead + right sidebar, double rules | Classic journal guardrails, restrained cards, flat sidebar modules, brief rows headline-led, 2-col article with slim rail |
| `midnight` | Deep navy + cream + gold, Playfair Display, single-col lead, 3-col top-story cards, 3-col sidebar below main | Remove glow/glass, flat gold-topped cards radius ≤4, dark art-directed surfaces, reading-first article |
| `magazine` | Warm white + indigo/teal, Fraunces + Plus Jakarta Sans, single-col cover lead, 2-col mosaic side cards, 3-col sidebar, filled tabs, topic-topped cards | Keep cover + mosaic composition without giant radii/shadows; compact 6px control shapes; sans body article, side grid below |
| `terminal` | Cool gray blueprint grid, Space Grotesk + mono, left sticky sidebar, text-first cards with no media, mono labels | Crisp 0–2px geometry, underline tabs, blueprint grid subdued, no blur, 2-col side grid below article |
| `cosmos` | Deep space navy + lavender/star gold, Cormorant Garamond + Manrope, centered portal lead, numbered text-only constellation list, 4-up latest grid, centered article | Remove gradient text/glass/glows; sparse starfield, flat dark surfaces with thin gold top rule, serif body at readable size |

## Page composition
- Home: utility bar → masthead → nav → lead + top stories → static ticker → Mỗi cập nhật (secondary cards + brief rows) → sidebar modules (direction differs only for terminal) → Bản tin gốc News Wire → footer.
- Topic: breadcrumb, flat topic header, feature, grid, load-more, states.
- Article: breadcrumb/kicker/H1/dek/meta, quick brief (collapsed), optional hero with AI caption, body, end actions, about box, related, side rail; raw article uses notice + original-language body, no quick brief/hero.
- News Wire: headline-led two-column list (one column on mobile), subtle dividers, neutral language tag + explicit "Chưa dịch", source/time/original link, filters and pagination preserved.
