# Design (mini) — Gravitational Waves · Trạm LIGO

## Direction & grounding
- Retain the Cosmos dark observatory / compact instrument-panel system; reuse `.lab-card`, `.lab-head`, `.lab-body`, `.lab-demo`, `.lab-hint`, existing type/radius/color tokens. Local UI design search suggested Neumorphism/orange for a generic dashboard; rejected because it clashes with the scientific Cosmos language.
- Verified `.github/harness/scripts/entangle.mjs`: unique textual source-to-target edges; threshold `HUB_MIN = 10`; two-hop reverse BFS + `.spec./tests/` path-pattern testSet; explicitly no runtime impact or tests-run claim.

## Visual semantics & hierarchy
- Place one namespaced `.ligo-*` mini flow diagram inside the 13th existing lab card: **Pull request diff → ≥10 text refs (hub) → two-hop lens → GitHub `::warning`**. Nodes have visible text labels; cyan connects the causal sequence; amber identifies the warning; muted copy explains limitations.
- Headline/title and `LIGO · PR PREFLIGHT` chip → one-line explanatory paragraph → `<ol class="ligo-flow">` four responsive steps → compact fact/support strip with “≥10 distinct source files” and “2-hop pre-flight only; tests are not run” → code snippet for local mode → two visible links to the implemented CI workflow and implementation → final provenance sentence “static text references; not dynamic imports/runtime impact; heuristic test suggestions are not test results.”
- Use actual semantic `<ol>/<li>`, `<code>`, `<a>` links. Decorative star/ring SVG is `aria-hidden` and adds no information. Keep copy finite, avoid fake live metrics or animation-only meaning.

## Layout & states
- 375px: single-column flow; each node uses flexible width and can wrap path/code; arrows become vertical markers; links stack; never force a wide diagram. No new interactions/no focus traps.
- 768px: show 4 short nodes in two rows (two-column `minmax(0,1fr)` grid) if space allows.
- 1280px: one 4-step horizontal track within card; left-anchored copy aligned with other lab cards.
- This is an explanatory station plus a real independently-triggered PR workflow, not a fake interactive Graph browser. The CI annotation is created by the new workflow; manual local command prints the same JSON report. No page loading states are needed because the card doesn't fetch data.
- Reduced motion: none required for static diagram. Use existing page focus-visible styles and real anchors; source code link's visible name identifies the file/workflow. Maintain visible text next to semantic color; label that testSet is heuristic and no tests executed.

## Cut log
- No manual changed-file simulation, graph.json fetch/widget, invented current data, browser process execution, audio waveform, duplicate lens-view dashboard or new design dependency; action/provenance is live in the PR itself.
