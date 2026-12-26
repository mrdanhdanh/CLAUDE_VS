---
plan:
  main_task: "Ship safe one-time context teleport for isolated subtasks"
  is_greeting: false
  subtasks:
    - task_details: "Add RED lifecycle, trust, validation, and backward compatibility cases"
      assigned_agent: verify
    - task_details: "Implement bounded capsule storage in the existing context CLI"
      assigned_agent: implement
    - task_details: "Update instructions and Cosmos roadmap to show shipped behavior"
      assigned_agent: implement
    - task_details: "Run targeted, regression, and quality verification"
      assigned_agent: verify
---

# Plan: Wormhole — Context Teleport

## Context
- PRD: `.agent/plans/wormhole-context-teleport/prd.md`
- Design: `.agent/plans/wormhole-context-teleport/design.md`
- Stack: Node.js ESM 0-dependency CLI + Playwright E2E guards.
- Reuse `.github/harness/scripts/context.mjs`, `isolateContexts`, project quarantine/redaction, `.agent` local memory convention; do not make a second engine.
- Design reference: `airtable · score 5.0 · awesome-design-md/design-md/airtable/DESIGN.md` (utility discipline only; no UI in scope).

## Requirements and file changes
| File | Action | Description |
|------|--------|-------------|
| `tests/e2e/guard-redteam.spec.ts` | edit first (RED) | CLI lifecycle, rejection, target/TTL/limit/security, private path ignore and preserve legacy isolate contract. **Test:** this file. **Interfaces:** consumes isolate CLI flags; produces observable JSON/error codes. |
| `.github/harness/scripts/context.mjs` | edit after RED | Add single-use, target-bound local capsules with quarantine/redaction and a 1000-character default bound. **Test:** `tests/e2e/guard-redteam.spec.ts`. **Interfaces:** consumes existing context CLI + Node fs/crypto; produces capsule JSON and one explicitly targeted untrusted handoff. |
| `.gitignore` | edit | Exclude private runtime capsule storage. **Test:** red-team verifies ignore contract. |
| `.github/instructions/context-engineering.instructions.md` | edit | Explain send/inspect/receive command flow, untrusted provenance and local persistence. **Test:** guards for safety contract. |
| `www/cosmos/index.html` | edit | Update the shipped count and remove the completed Wormhole future card; keep its context-safety explanation in the guide and slides' shipped line. **Test:** existing future-roadmap Playwright spec asserts five open topics. |
| `www/cosmos/slides.html` | edit | Move Wormhole from slide 15's six open topics to its shipped list. **Test:** existing cosmos-slides Playwright regression. |
| `www/cosmos-3d/tour-data.js` | edit | Keep the 3D future overview intact but annotate Wormhole as shipped. **Test:** inspect source/reference tests. |

## TDD and bounded execution
1. **RED:** Add one focused contract spec then run only the relevant Playwright grep; confirm failure is from unsupported commands, not syntax or runner errors.
2. **GREEN:** Implement minimal exports/CLI options and private storage; run same spec and existing `guard-redteam.spec.ts` tests.
3. Update context instructions and both 2D-roadmap surfaces; remove shipped Wormhole from the remaining future topics and keep it in the shipped list. Preserve the 3D tour's future overview while marking Wormhole as shipped.
4. Run static/diagnostic checks, focused Playwright scenarios, existing Cosmos roadmap scenario, `slop-check` for changed production JS, diff review, and audit-chain verification. Limit repair attempts to three.

## Risks
- Summary secrets could leak via capsule or stdout → redact before persist/receive and test; never include raw content in errors/audit/inspect.
- Handoff content may smuggle instructions → fail-closed quarantine and explicit `trusted: false`; no auto-execution.
- Unexpected deletion or task confusion → require exact target and consume only after validated receive.
- Local persistence mistaken for shared/cloud transport → document `.agent/memory/wormhole/`, F5/process behavior and per-checkout scope.

## Verification steps
- [x] TDD red observed on an existing Playwright E2E harness; unsupported CLI flow was the failure evidence.
- [x] E2E lifecycle and negative controls pass (wrong target preserves capsule, unsafe ID/empty/oversize/malicious input refused, atomic concurrent receive, expiry cleanup, replay refused).
- [x] Existing isolation/compression/quarantine guard cases pass unchanged in the full 36-test focused regression suite.
- [x] The future card/list count drops to five remaining open topics; shipped Wormhole is removed from both future lists and included in the shipped slide copy.
- [ ] `node --check` all changed ESM; `node scripts/slop-check.mjs <production files>`; inspect complete Git diff; `node .agent/scripts/audit.mjs verify`.

**Entangled with:** `context.mjs`, `guard-redteam.spec.ts`, `context-engineering.instructions.md`, `.gitignore`, `cosmos/index.html`, `cosmos/slides.html`, `cosmos-3d/tour-data.js`, `cosmos-future.spec.ts`, `cosmos-slides.spec.ts`.
