# AI THỜI ĐẠI --- DESIGN SPECIFICATION

## Technology Journal · Multi-Theme Design System

**Version:** 1.0\
**Status:** Approved Design Baseline\
**Scope:** All 5 existing themes\
**Primary direction:** Technology Journal\
**Image direction:** Mixed Editorial Visuals\
**Information density:** Balanced

------------------------------------------------------------------------

## 1. Purpose and Design Vision

This document defines the approved design baseline for the AI Thời Đại
website across **all five existing themes**.

The objective is to evolve the product into a professional technology
journalism publication: credible, readable, visually distinctive, and
editorially coherent.

This is a design-system and interface-refinement specification, **not an
application rewrite**.

### 1.1 Product identity

**AI THỜI ĐẠI --- Technology Journal**

Editorial positioning: - Intelligence - Technology - Perspective

The publication should feel like a carefully art-directed technology
journal, not: - A generic AI-generated website template. - A SaaS
landing page. - An analytics dashboard. - A collection of
interchangeable cards. - A futuristic interface built from neon
gradients and decorative effects.

### 1.2 Approved design direction

  -----------------------------------------------------------------------
  Dimension                           Approved direction
  ----------------------------------- -----------------------------------
  Design language                     Technology Journal

  Visual character                    Editorial, modern, restrained,
                                      credible

  Image strategy                      Real photography + product
                                      imagery + selective illustration

  Information density                 Balanced

  Typography                          Editorial serif + highly readable
                                      sans-serif

  Layout                              Responsive editorial grid

  Theme strategy                      Preserve and refine all 5 existing
                                      themes

  Implementation                      Shared design system +
                                      theme-specific expression

  Quality standard                    All five themes must pass the same
                                      verification gates
  -----------------------------------------------------------------------

### 1.3 Core principles

1.  Content is the product; decoration is secondary.
2.  Editorial hierarchy is more important than the number of UI
    components.
3.  Typography, spacing, and composition should create visual quality.
4.  Images must contribute information or editorial meaning.
5.  Each theme must retain a recognizable identity.
6.  All themes must share the same functional and accessibility
    standards.
7.  Balanced density means neither overcrowded nor unnecessarily empty.
8.  Design decisions must be based on the actual application, not
    generic assumptions.

------------------------------------------------------------------------

## 2. Five-Theme Governance

### 2.1 Non-negotiable requirement

The specification applies to **all five themes currently implemented in
the project**.

The implementation agent MUST inspect the source code and identify: -
The exact five theme names. - Their existing IDs or keys. - Their CSS
files, selectors, variables, and component overrides. - Their
theme-switching mechanism. - Their light/dark behavior, if applicable. -
Any theme-specific layout or component differences.

Do not infer theme names from screenshots, previous descriptions, or
this document.

### 2.2 Preserve existing theme identity

For every existing theme: - Preserve its name, ID, key, and user-facing
selection behavior. - Preserve its recognizable visual character. -
Refine its visual quality using this specification. - Do not delete,
merge, rename, or replace a theme without explicit authorization. - Do
not make all five themes visually identical. - Do not introduce a sixth
theme as a substitute for an existing one.

The five themes may differ in palette, typography expression, image
treatment, and composition. They must not differ in usability,
information meaning, accessibility, or functional behavior.

### 2.3 Theme inventory deliverable

Before implementation, produce a mapping table:

  -----------------------------------------------------------------------------
  Existing theme Existing       Main visual    Files/selectors   Planned
                 ID/key         identity                         refinement
  -------------- -------------- -------------- ----------------- --------------
  Theme 1        Inspect source Inspect source Inspect source    Define after
                                                                 audit

  Theme 2        Inspect source Inspect source Inspect source    Define after
                                                                 audit

  Theme 3        Inspect source Inspect source Inspect source    Define after
                                                                 audit

  Theme 4        Inspect source Inspect source Inspect source    Define after
                                                                 audit

  Theme 5        Inspect source Inspect source Inspect source    Define after
                                                                 audit
  -----------------------------------------------------------------------------

The table must be populated from the actual project. Do not leave it as
a guessed list.

### 2.4 Shared foundation, distinct expression

Use this architecture:

-   **Shared Design Tokens:** semantic color, spacing, typography,
    radii, borders, shadows, motion, and layout tokens.
-   **Theme Definitions:** values and visual expression for each of the
    five existing themes.
-   **Shared Components:** common semantic structure and behavior.
-   **Theme Variants:** controlled visual variations where a theme
    genuinely requires them.
-   **Existing Application Logic:** preserved independently from
    presentation.

Avoid five unrelated CSS implementations and avoid copying the same
stylesheet five times with only color changes.

------------------------------------------------------------------------

## 3. Visual Identity and Art Direction

### 3.1 Overall direction

Technology Journal should combine: - The hierarchy and restraint of a
newspaper. - The visual storytelling of a technology magazine. - The
clarity of a modern digital publication. - The precision expected from a
technology-focused information source.

The result should be contemporary without relying on fashionable
effects.

### 3.2 Editorial Premium reference direction

The current default theme already has a recognizable warm-paper and
serif identity. Preserve that direction while refining: - Masthead
proportions. - Headline hierarchy. - Article composition. - Image
selection. - Sidebar weight. - Section spacing. - Metadata legibility.

Do not replace the existing brand identity with a generic newspaper
clone.

### 3.3 Visual anti-patterns to remove where present

Audit and reduce: - Excessive gradients. - Glassmorphism. - Neon glow
and decorative blur. - Excessive rounded cards. - Repetitive card
grids. - Shadows on every container. - Decorative icons without
functional meaning. - Emoji used as a substitute for designed assets. -
Too many colored badges. - Unnecessary centered text. - Repeated hover
lift animations. - Arbitrary font sizes and spacing. - Generic
AI-generated vector thumbnails repeated across unrelated stories. -
Excessive metadata competing with headlines.

Do not remove an effect merely because it exists. Remove it when it
weakens hierarchy, readability, consistency, or the publication's
identity.

------------------------------------------------------------------------

## 4. Design Tokens

All five themes must use the same semantic token names. Theme-specific
values may differ.

### 4.1 Semantic color tokens

Required token roles:

  Token                  Purpose
  ---------------------- -------------------------------
  `--bg-page`            Main page background
  `--bg-surface`         Content surface
  `--bg-elevated`        Menus, dialogs, popovers
  `--text-primary`       Main text
  `--text-secondary`     Summaries and supporting text
  `--text-muted`         Low-priority metadata
  `--accent-primary`     Main theme accent
  `--accent-secondary`   Secondary accent
  `--border-subtle`      Quiet separators
  `--border-strong`      Prominent separators
  `--status-success`     Success state
  `--status-warning`     Warning state
  `--status-danger`      Error or destructive state
  `--focus-ring`         Keyboard focus indicator
  `--link`               Link color
  `--link-hover`         Link hover color

Rules: - Use semantic roles rather than hardcoding colors in
components. - Maintain sufficient contrast in every theme. - Do not
communicate status through color alone. - Do not use multiple competing
accent colors without a clear semantic reason. - Dark mode must be
art-directed, not produced by mechanically inverting every color. - Keep
text and surface colors stable across all components within a theme.

### 4.2 Editorial Premium palette reference

The following is a starting reference for the default warm-paper theme,
not a mandate to overwrite existing brand values without inspection.

  Role        Reference
  ----------- -----------
  Paper       `#F3EAE0`
  Ink         `#252521`
  Teal        `#286D70`
  Muted red   `#A34436`

Inspect the existing theme before changing values. Preserve brand
continuity where current values already work.

### 4.3 Typography

Recommended type roles: - Masthead: distinctive editorial serif. - Lead
and article headlines: readable editorial serif where appropriate. -
Body: highly legible sans-serif. - UI and metadata: compact but readable
sans-serif.

Possible font families: - Serif: Newsreader, Georgia, or an equivalent
available editorial serif. - Sans-serif: Be Vietnam Pro, Inter, or an
equivalent. - Use fonts already bundled by the project where
practical. - Do not add large font payloads without a performance
reason. - Verify Vietnamese diacritics and all supported original-news
languages.

Recommended size ranges:

  Role                  Desktop                Mobile
  ------------------ ---------- ---------------------
  Masthead             40--48px              30--36px
  Lead headline        36--44px              28--34px
  Section title        24--28px              21--24px
  Article headline     18--24px              17--21px
  Body                 16--18px              16--17px
  Summary              14--16px              14--15px
  Metadata             12--13px   12px minimum target

These are ranges, not fixed values. Verify actual rendering, line
wrapping, and font metrics.

Typography rules: - Use a deliberate type scale. - Keep body text
comfortable to read. - Do not make metadata so small that it becomes
illegible. - Avoid excessive uppercase. - Use line length and line
height appropriate to the content. - Long Vietnamese and
foreign-language headlines must wrap without clipping.

### 4.4 Spacing scale

Use a consistent spacing scale:

  Token         Value
  ----------- -------
  `space-1`       4px
  `space-2`       8px
  `space-3`      12px
  `space-4`      16px
  `space-5`      24px
  `space-6`      32px
  `space-7`      48px
  `space-8`      64px

Apply spacing according to hierarchy. Do not force every section and
component to use identical gaps.

### 4.5 Radius, borders, and shadows

Recommended ranges: - Editorial content blocks: 0--4px. - Images:
2--6px. - Controls: 4--8px. - Dialogs: 8--12px.

Rules: - Avoid large rounded corners on every card. - Prefer fine
borders and whitespace to unnecessary shadows. - Reserve elevated
surfaces for actual layering or interaction. - Keep divider contrast
subtle but visible.

### 4.6 Layout tokens

Initial desktop reference:

  Area                         Recommendation
  -------------------------- ----------------
  Maximum content width         Around 1240px
  Main column                      Around 70%
  Sidebar                          Around 30%
  Column gap                         28--36px
  Article reading width            680--760px
  Mobile horizontal gutter           16--20px

Inspect current layouts before changing widths. Preserve layouts that
already work and adapt these values to actual content and viewport
constraints.

------------------------------------------------------------------------

## 5. Image System --- Mixed Editorial Visuals

The approved image strategy combines real photography, official product
imagery, scientific illustration, and selective editorial illustration.

### 5.1 Image categories

**A. Real Photography** Use for: - Companies and offices. - People and
executives. - Events and conferences. - Laboratories and research
environments. - Real-world technology use.

**B. Product Photography** Use for: - Devices and hardware. - Official
product images. - Product interfaces and screenshots. - Officially
released product visuals.

**C. Scientific Illustration** Use for: - AI model architecture. -
Neural networks and technical concepts. - Security mechanisms. -
Research concepts that cannot be explained well with ordinary
photography. - Diagrams and data-driven explanations.

**D. Editorial Illustration** Use selectively: - Abstract or conceptual
stories. - Topics without a suitable real image. - Stories where a
commissioned visual adds genuine explanatory value.

### 5.2 Image selection rules

1.  Do not force every article to have an image.
2.  Do not reuse the same image for unrelated stories.
3.  Do not fabricate company logos or product imagery.
4.  Do not present AI-generated images as documentary photography.
5.  Do not use generic stock imagery merely to fill empty space.
6.  Prefer relevant, attributable, high-quality images.
7.  Preserve image source, author, license, and generation status when
    available.
8.  Use a typography-led layout when no suitable image exists.
9.  Avoid a repeated AI illustration template across every article.
10. Keep image treatment coherent within each theme without making every
    image look identical.

### 5.3 Image ratios

  Placement            Recommended ratio
  -------------------- ------------------------
  Lead Story           16:9 or 3:2
  Secondary Story      4:3 or 3:2
  News card            16:9
  Source avatar/logo   1:1
  Article detail       16:9 or original ratio

Do not crop meaningful content, faces, diagrams, or product details. Use
appropriate object positioning.

### 5.4 Image metadata and fallback

Where supported by the existing data model, retain: - Alt text. -
Caption. - Source/credit. - License or attribution. - Image type or
origin. - Fallback state.

Do not change JSON contracts solely to add these fields. If metadata is
unavailable, use a safe presentation fallback and document the
limitation.

------------------------------------------------------------------------

## 6. Information Architecture

Preserve the existing information architecture unless the source audit
identifies a genuine usability problem.

### 6.1 Homepage

Required logical sections: 1. Utility Bar. 2. Masthead. 3. Main
Navigation. 4. Lead Story. 5. Top Stories. 6. News Brief or Ticker. 7.
Mỗi cập nhật. 8. Sidebar modules. 9. Bản tin gốc. 10. Footer.

The exact visual composition may vary by theme, but the content
hierarchy and feature availability must remain consistent.

### 6.2 Category pages

Provide: - Clear category title and description. - Featured story where
supported. - Article list with appropriate variants. - Source and
publication metadata. - Pagination or load-more behavior consistent with
the existing application. - Empty and error states.

### 6.3 Article detail

Optimize the reading experience: - One clear H1. - A concise
summary/deck. - Source and publication information. - Hero image only
when relevant. - Readable article body. - Logical H2/H3 structure. -
Captions and image credits. - Original source link. - Related stories
separated from the main reading flow.

Target reading width: approximately 680--760px on desktop, adjusted for
actual typography.

### 6.4 Original News / News Wire

Preserve: - Original headline. - Original language. - Original source. -
Publication time. - Original URL. - Existing language filters. -
Existing source filters, if present.

Present this area as a professional News Wire rather than a dense
dashboard: - Prioritize headlines. - Make source and time easy to
scan. - Reduce unnecessary cards and badges. - Use lists and dividers
where appropriate. - Do not force thumbnails. - Make original-language
status clear. - Never imply that an original headline is a Vietnamese
editorial translation.

### 6.5 Edition archive

Preserve: - Date selection. - Daily edition navigation. - Historical
content access. - Existing URL behavior. - Empty states and unavailable
dates.

### 6.6 About and editorial information

Where these pages or sections exist, provide clear access to: - About
the publication. - Editorial and translation methodology. - Source
information. - Corrections/contact information. - Relevant policy
information.

Do not invent organizational claims, policies, or editorial guarantees.

------------------------------------------------------------------------

## 7. Homepage Editorial Composition

### 7.1 Lead Story

The Lead Story must have the strongest visual priority: - Prominent
headline. - Clear category. - Useful summary. - Source and publication
metadata. - Relevant image when available. - Strong but restrained
composition.

Do not give the Lead Story a generic SaaS-style container.

### 7.2 Top Stories

Use a compact, scannable editorial list: - Distinct ranking or hierarchy
where meaningful. - Readable headlines. - Small relevant thumbnails
where useful. - Source and time metadata. - Avoid excessive badges and
decorative numbering.

### 7.3 Mỗi cập nhật

Use three article presentation variants:

**Lead Story** - Large headline. - Strong visual priority. - Longer
summary. - Prominent image where relevant.

**Secondary Story** - Medium headline. - Compact summary. - Optional
thumbnail. - Source and time.

**Brief News** - Headline-led. - Minimal metadata. - No mandatory
image. - Compact editorial list presentation.

Select variants based on editorial importance and available content, not
arbitrary visual repetition.

### 7.4 Sidebar

Reduce visual competition with the main column: - Prefer editorial lists
and thin dividers. - Use compact section headings. - Keep metadata
concise. - Use containers only when they clarify grouping. - Avoid
placing every sidebar module inside an identical elevated card.

### 7.5 News ticker / News Brief

If the ticker is retained: - Keep it compact. - Avoid excessively fast
continuous movement. - Provide pause/stop controls when animated. -
Respect reduced-motion preferences. - Ensure keyboard accessibility. -
Do not let it compete with the Lead Story.

A static or manually navigable News Brief is preferable to distracting
motion.

### 7.6 Footer

The footer should reinforce publication identity and provide useful
navigation: - Publication name and concise description. - Important
links. - Source or category navigation where relevant. - Copyright or
edition information when already available.

Do not invent legal or organizational details.

------------------------------------------------------------------------

## 8. Shared Component Specification

All themes must share semantic structure, interaction behavior, and
state coverage.

  -----------------------------------------------------------------------
  Component                           Design requirement
  ----------------------------------- -----------------------------------
  Masthead                            Clear publication identity

  Utility Bar                         Publication utilities, date,
                                      edition, relevant controls

  Navigation                          Flat, legible, clear active state

  Lead Story                          Highest editorial priority

  Article Card                        Supports Lead, Secondary, and Brief
                                      variants

  News List                           Headline-led with useful dividers

  Sidebar                             Compact and visually subordinate

  Badge                               Only for meaningful classification
                                      or state

  Button                              Clear primary/secondary hierarchy

  Dropdown                            Predictable, accessible, compact

  Search                              Clear input and result states

  Language Filter                     Visible selected state

  Theme Switcher                      Preserves existing theme IDs and
                                      behavior

  Modal                               Restrained, accessible, correctly
                                      layered

  Footer                              Publication identity and useful
                                      links
  -----------------------------------------------------------------------

### 8.1 Component states

Every interactive component must support applicable states: - Default. -
Hover. - Focus-visible. - Active/selected. - Disabled. - Loading. -
Empty. - Error.

Do not create decorative states that do not correspond to real behavior.

### 8.2 Shared behavior

A theme switch must not change: - Article data. - Selected edition. -
Current route. - Language filter state, unless existing behavior
explicitly requires it. - User preferences unrelated to visual
presentation.

------------------------------------------------------------------------

## 9. Responsive Specification

All five themes must be tested independently at desktop, tablet, and
mobile sizes.

### 9.1 Desktop --- 1024px and above

-   Preserve editorial multi-column composition where content supports
    it.
-   Keep the Lead Story prominent.
-   Show the sidebar where appropriate.
-   Use flexible grids for article and original-news areas.
-   Prevent excessively long text lines.

### 9.2 Tablet --- 768px to 1023px

-   Reduce grid columns.
-   Narrow or reposition the sidebar.
-   Move sidebar modules below primary content where necessary.
-   Preserve readable typography.
-   Avoid compressed multi-column cards.

### 9.3 Mobile --- below 768px

-   Use a single-column content flow.
-   Make the Lead Story full width.
-   Convert sidebar modules into sections below primary content.
-   Convert News Wire to a readable list.
-   Use a controlled navigation menu or accessible horizontal
    navigation.
-   Maintain 16--20px page gutters where practical.
-   Avoid horizontal overflow.
-   Ensure controls are comfortable to tap.

Do not simply scale down the desktop layout. Each theme must have a
deliberate mobile composition.

### 9.4 Viewport test matrix

At minimum, verify: - 1440px desktop. - 1280px desktop. - 1024px compact
desktop/tablet boundary. - 768px tablet. - 390px mobile. - 360px narrow
mobile.

Test real content, including long Vietnamese and foreign-language
headlines.

------------------------------------------------------------------------

## 10. Interaction and Motion

  Interaction      Requirement
  ---------------- --------------------------------------------
  Link hover       Subtle color or underline
  Article hover    No unnecessary card lift
  Navigation       Clear active and focus states
  Theme switch     Smooth, no disruptive flash
  Dropdown         Short, restrained transition
  Modal            Approximately 150--220ms where appropriate
  Ticker           Pause/stop when animated
  Scroll effects   No distracting continuous effects

Rules: - Respect `prefers-reduced-motion`. - Do not animate every
component. - Avoid parallax and scroll effects unless they serve a clear
purpose. - Never hide essential content behind hover-only
interactions. - Ensure keyboard users can reach and operate all
controls.

------------------------------------------------------------------------

## 11. Accessibility, SEO, and Performance

These are mandatory quality requirements.

### Accessibility

-   Use semantic HTML.
-   Maintain logical heading hierarchy.
-   Provide meaningful alt text.
-   Support keyboard navigation.
-   Show visible focus indicators.
-   Target WCAG 2.2 AA contrast requirements where applicable.
-   Do not use color as the only status indicator.
-   Provide labels for form controls.
-   Respect reduced-motion preferences.
-   Ensure menus, dialogs, and filters are accessible.

### SEO and content semantics

-   Preserve canonical URLs.
-   Preserve relevant metadata and Open Graph behavior.
-   Keep one clear page H1.
-   Use semantic article and navigation structure where appropriate.
-   Preserve existing hash routing and deployment paths.
-   Do not create duplicate or misleading metadata.

### Performance

-   Lazy-load below-the-fold images.
-   Specify image dimensions or aspect ratios to reduce layout shift.
-   Avoid unnecessary font weights and font families.
-   Avoid unnecessary dependencies.
-   Avoid expensive animation and layout recalculation.
-   Preserve existing loading behavior.
-   Do not introduce large assets without justification.

------------------------------------------------------------------------

## 12. Technical Constraints --- Do Not Break Existing Functionality

This is a UI refinement and design-system task, not a rewrite.

Preserve and verify all existing: - JavaScript business logic. - Data
models and JSON schemas. - `manifest.json` integration. - `state.json`
integration. - Routing and hash navigation. - Article rendering. -
Original-news rendering. - Language filters. - Edition selection and
navigation. - Theme switching. - Light/dark behavior. - Existing API or
data contracts. - Asset path behavior. - GitHub Pages compatibility.

### 12.1 Forbidden changes without explicit approval

-   Do not rename or change existing theme IDs.
-   Do not delete or merge themes.
-   Do not replace dynamic content with static mock data.
-   Do not change JSON schemas just to simplify styling.
-   Do not rewrite business logic to make the UI easier to implement.
-   Do not introduce unnecessary frameworks or dependencies.
-   Do not break relative asset paths or GitHub Pages base paths.
-   Do not remove features because they are difficult to style.

### 12.2 Architecture requirements

Prefer: 1. Shared semantic design tokens. 2. Five explicit theme
definitions using the existing theme identifiers. 3. Shared structural
components. 4. Small, deliberate theme-specific variants. 5. Existing
application logic kept separate from presentation.

Avoid: - Five duplicated applications. - Five unrelated design
systems. - Global CSS overrides that accidentally leak between themes. -
Unscoped selectors that create cross-theme regressions. - Theme-specific
hacks that break shared components.

------------------------------------------------------------------------

## 13. Implementation Workflow

### Phase 0 --- Baseline and inventory

Before editing: - Inspect the entire relevant project structure. -
Identify all five actual themes and their IDs. - Inspect CSS, HTML,
JavaScript, components, and theme switching. - Identify all routes and
major page states. - Capture baseline screenshots for all five themes. -
Record existing functionality and known issues. - Create a
component/theme mapping.

Deliverable: `docs/UI_AUDIT.md` or an equivalent audit report.

### Phase 1 --- Design foundation

-   Define semantic design tokens.
-   Define typography scale.
-   Define spacing, border, radius, and shadow rules.
-   Define responsive breakpoints.
-   Define theme-specific values for all five existing themes.
-   Verify Vietnamese and supported multilingual typography.

Deliverables: - `docs/DESIGN_TOKENS.md` - `docs/THEME_GUIDELINES.md`

### Phase 2 --- Shared components

Refine: - Masthead. - Utility Bar. - Navigation. - Article variants. -
News lists. - Sidebar modules. - Filters and controls. - Footer.

Verify component states and theme isolation.

Deliverable: `docs/COMPONENT_GUIDELINES.md` where useful.

### Phase 3 --- Page implementation

Refine: - Homepage. - Category pages. - Article detail. - Original News
/ News Wire. - Archive. - About/editorial information where present.

Use actual application data and existing routes.

### Phase 4 --- Apply to all five themes

For each theme: - Apply its own token values. - Preserve its visual
identity. - Verify all shared components. - Verify page composition. -
Verify light/dark behavior where supported. - Verify responsive
layouts. - Check for CSS leakage from other themes.

Do not stop after the default theme passes.

### Phase 5 --- Verification and release

-   Run the application locally.
-   Test all five themes.
-   Capture before/after screenshots.
-   Run functional regression tests.
-   Run responsive checks.
-   Run accessibility checks.
-   Check browser console and network failures.
-   Verify GitHub Pages deployment behavior.

------------------------------------------------------------------------

## 14. Visual Regression Matrix

A complete verification matrix is required.

  -------------------------------------------------------------------------------
  Theme    Desktop   Tablet   Mobile   Light/Dark   Homepage   Article   News
                                                                         Wire
  -------- --------- -------- -------- ------------ ---------- --------- --------
  Theme 1  Test      Test     Test     Test         Test       Test      Test

  Theme 2  Test      Test     Test     Test         Test       Test      Test

  Theme 3  Test      Test     Test     Test         Test       Test      Test

  Theme 4  Test      Test     Test     Test         Test       Test      Test

  Theme 5  Test      Test     Test     Test         Test       Test      Test
  -------------------------------------------------------------------------------

For each theme: - Compare screenshots at matching viewport sizes. -
Check typography and line wrapping. - Check image crop and fallback. -
Check layout shifts. - Check active, hover, focus, and disabled
states. - Check long headlines and multilingual content. - Check empty,
loading, and error states. - Check that theme switching does not break
the current route or content.

Do not mark a cell as passed without actually testing it.

------------------------------------------------------------------------

## 15. Quality Gates and Acceptance Criteria

The project is complete only when all applicable gates pass.

### Gate A --- Theme integrity

-   All five original themes remain available.
-   Existing theme identifiers are unchanged.
-   Each theme retains a distinct identity.
-   No unintended CSS leakage between themes.

### Gate B --- Editorial quality

-   Clear hierarchy between Lead, Secondary, and Brief stories.
-   Headlines are readable and visually differentiated.
-   Metadata does not compete with article content.
-   Sidebar is visually subordinate.
-   Original News is readable as a News Wire.
-   Images are relevant and not mechanically repetitive.

### Gate C --- Responsive quality

-   All five themes work at the required viewport sizes.
-   No horizontal overflow.
-   No clipped text or controls.
-   No unusably compressed layouts.

### Gate D --- Accessibility

-   Keyboard navigation works.
-   Focus indicators are visible.
-   Contrast is appropriate.
-   Semantic structure is valid.
-   Reduced-motion preference is respected.

### Gate E --- Functional regression

-   Theme switching works.
-   Routing and hash navigation work.
-   Edition navigation works.
-   Category navigation works.
-   Article rendering works.
-   Original links work.
-   Language filters work.
-   Data loading and fallback states work.

### Gate F --- Deployment

-   GitHub Pages paths resolve correctly.
-   No broken assets.
-   No new console errors.
-   No new failed network requests caused by the changes.

### Required reporting

Report: - Tests actually run. - Tests passed and failed. - Known
limitations. - Screenshots captured. - Files changed. - Any behavior
intentionally left unchanged.

Never claim that all five themes pass if only one or a subset was
tested.

------------------------------------------------------------------------

## 16. Definition of Done

The refinement is done only when:

1.  The actual five themes have been identified from source code.
2.  All five themes have been refined.
3.  The shared design system is documented and implemented.
4.  Theme-specific visual identity is preserved.
5.  Shared components behave consistently.
6.  Homepage and secondary pages are covered.
7.  Desktop, tablet, and mobile are verified for every theme.
8.  Supported light/dark modes are verified.
9.  Existing application functionality is preserved.
10. Visual regression and functional verification results are
    documented.
11. GitHub Pages deployment compatibility is confirmed.
12. No critical unresolved issue is hidden by a completion claim.

------------------------------------------------------------------------

## 17. Required Documentation Structure

Use this documentation structure, adapting existing project conventions
where necessary:

``` text
docs/
├── DESIGN_SPECIFICATION.md
├── UI_AUDIT.md
├── DESIGN_TOKENS.md
├── THEME_GUIDELINES.md
├── COMPONENT_GUIDELINES.md
├── RESPONSIVE_GUIDELINES.md
└── VISUAL_REGRESSION.md
```

`DESIGN_SPECIFICATION.md` is the authoritative design baseline.

Supporting documents must not contradict it. If an implementation
constraint requires a deviation, document the reason and obtain approval
when it changes product behavior or the approved design direction.

------------------------------------------------------------------------

## 18. Final Design Statement

**AI THỜI ĐẠI --- Technology Journal**

The final experience should communicate: - The credibility of a
publication. - The curiosity and precision of technology journalism. -
The readability of a carefully edited magazine. - The visual restraint
of a mature digital product.

The objective is not to make the website look more sophisticated by
adding decoration.

It is to make it more sophisticated through: - Better editorial
hierarchy. - Better typography. - Better image selection. - Better
composition. - Better consistency. - Better reading experience.

**Less decoration. More information. Better hierarchy. Stronger
identity.**

**Final directive:** Refine all five existing themes under one coherent
Technology Journal design system. Preserve their identities and the
application's existing behavior. Audit first, implement incrementally,
and verify every theme before declaring completion.
