---
plan:
  main_task: "Build Cosmos LIGO automatic refactor hub warnings"
  is_greeting: false
  subtasks:
    - task_details: "Add RED CLI and Cosmos station contracts including an isolated Git PR fixture"
      assigned_agent: implement
    - task_details: "Implement entangle changed-file lens, safe PR annotations, and read-only workflow"
      assigned_agent: implement
    - task_details: "Add LIGO station and refresh graph mirror during Pages deployment"
      assigned_agent: implement
    - task_details: "Polish responsive station and verify coupled Cosmos contracts"
      assigned_agent: verify
---

# Plan — Cosmos · Trạm LIGO

## Context & interfaces
- PRD `.agent/plans/cosmos-ligo/prd.md`; Design `.agent/plans/cosmos-ligo/design.md`.
- Stack: `.mjs` CLI, GitHub Actions, static HTML/CSS/Cosmos, Playwright; no dependency.
- Contract: `entangle.mjs --changed --base <SHA> --head <SHA> [--json] [--github-actions]` obtains actual `git diff --name-only -z base...head`, scans current checkout refs, maps changed existing files to ≥10-reference hubs, and includes text-reachability `blastRadius`, `testSet` hint, and `verificationRequired: true`. Optional `--path <repo-relative-file>` supports local one-or-more-path preview. Workflow emits warnings, does not run tests and does not fail the PR.

## File changes & interfaces
| File | Action | Description |
|------|--------|-------------|
| `tests/e2e/cosmos-ligo.spec.ts` | RED before code (verify actor / authorized governance) | Real temporary Git repo fixture with a ≥10-reference changed hub → changed paths, warning, exact hub refs, lens/testSet, no test results; unrelated change no hub; malformed SHA/error tests. Browser asserts Lab #13 and roadmap. |
| `.github/harness/scripts/entangle.mjs` | Edit after RED | Add bounded, validated `--changed` CLI; Git argv safe, NUL-delimited paths, exact per-file graph calculation, display/testSet advisory, GitHub workflow annotations. |
| `.github/workflows/cosmos-ligo.yml` | Create | `pull_request` opened/synchronize/reopened/ready_for_review; `contents: read`; full history; invoke CLI with event base/head SHA, no secrets/no write permission, warning-only. |
| `.github/workflows/pages.yml` | Edit | Refresh `www/cosmos/graph.json` on Pages deployment before artifact upload. |
| `www/cosmos/index.html` | Edit | Add Lab #13 diagram/copy/local CLI links; update count; remove LIGO and already-shipped Wormhole from 6-card roadmap; replace both with fresh candidate topics and set shipped count to 12. |
| `tests/e2e/cosmos-future.spec.ts`, `cosmos-lab12-qec.spec.ts`, `cosmos-rework.spec.ts` | Coupled verify-actor assertions only | Align topic names, total future count, shipped count and lab counts; preserve all unrelated checks. |

## Tasks
1. Write e2e tests that create a temporary git fixture with one high-reference hub, a test-set edge, a two-hop edge, and a non-hub file; observe RED on missing CLI/UI. Test path SHA inputs without modifying workspace Git state. Also cover graph scan output and recovery boundary.
2. Implement minimal CLI output. Compute hubs from full raw `edges` (not `runGraph`'s display-capped top 20). Changed deleted/nonexistent files appear in `unscannedPaths`, never a green no-hub state. Validate hex commit IDs and repo-relative paths; use `execFileSync('git',[...])`, no shell. GitHub annotation values are escaped. No test execution.
3. Add PR warning workflow with no write scopes. Add static visual explainer that quotes exact CLI/workflow contract and disclaimer. Refresh graph mirror on Pages deploy using Node 18.
4. Synchronize only expectations invalidated by the two newly shipped stations; run targeted specs, entire related Cosmos regressions if required, visual at 375/768/1280, workflow syntax/E2E negative case, slop, audit.

## Risks & guardrails
- Merge CI check overhead → warning-only and skip test execution; PR still owns test policy.
- Malicious/unusual filenames or commit refs → argv, full-hex SHA validation, NUL paths, explicit same-boundary repo-relative path normalization and annotation escaping.
- Changed path missing in PR head (delete) → explicit human review warning and `unscannedPaths`, never “no ripple.”
- Heuristic reference list can omit dynamic imports → every warning states text-reference scan != runtime graph.
- `testSet` is path-pattern heuristic, not test coverage/pass → label “suggested; not executed” in output and page.
- Page artifact uses current branch snapshot; PR warnings scan the PR checkout directly and never use stale/truncated `graph.json`.
- Cosmos lab count 12→13 plus already shipped Wormhole/LIGO → sync only test assertions coupled to that state; keep six actual unshipped proposals and 6 ETAs.

## Evals rubric — before implementation
- C1: temp repo with 10 distinct `*.md` / test reference sources and one changed hub; base/head diff includes exactly the hub, output ref count=10 and unique path, testSet includes the actual test reference and two-hop includes its caller.
- C2: unrelated-only changed file → no hub alert and explicit “no hub in text scan,” not safe/passed; deleted path → unresolved warning; no execution result.
- C3: GitHub actions mode prints escaped warning for every hub, status 0; `pull_request` workflow only read-permission and no test runner/secrets.
- C4: browser static page marks #13, flow labels/official GitHub source link resolve; 13 cards, future 6 topics/ETAs, count 12; 375/768/1280 no overflow and no console/pageerror.
- E2E: fresh temporary PR fixture triggers actionable text-only warning with hub/testSet and no tests running; actual CI action gets base/head from event and scans its PR checkout.
- Dissent: a website cannot observe local diff; keep graph diffs in CLI/Actions, not a pretend live dashboard or client-side `process.env`.

