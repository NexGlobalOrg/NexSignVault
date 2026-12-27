# Consolidation and readiness audit — 2026-12-24

## Status

**NOT_READY.** This is an in-progress audit, not a complete verification of
the requested requirements. The [requirements register](./REQUIREMENTS.md)
records reviewed areas and explicitly preserves unknowns. Do not start the
next product phase on the strength of this report.

## Scope and baseline

- Nex UI is an independent Git repository on
  `chore/codeql-on-pull-request` at `945393c`; its worktree already contained
  extensive changes before this audit.
- NexSignVault is on `main` with no commits or tracked files. Preserve its
  untracked workspace; no staging, commit, push, publication, or deployment
  was authorized or performed.
- Node.js `v24.18.0`, pnpm `12.18.0`, and Git `2.56.0` were observed.
- NexSignVault declares the unpublished `vendor/nex-ui-react-0.8.4.tgz`
  artifact through `@nex-ui/react`. The archive identifies itself as
  `@gabrielalmeidaflores/nex-ui@0.8.4`. Its built JavaScript and stylesheet
  matched the Nex UI build by SHA-256 immediately before this audit; that
  comparison does not establish runtime visual behavior.
- The prior [2026-12-23 audit](../2026-12-23-consolidation-readiness/README.md)
  is historical. Its claim that DataTable is absent is superseded by the
  current public export; other historical conclusions require revalidation.

## Requirements and governance

The current audit request and accessible session history identify unit-only
automated testing, zero suppression, meaningful English documentation,
independent package ownership, centralized repository tooling, and manual
visual verification as active constraints. Earlier attachments and
checkpoints exist, but their complete requirements have not been individually
reconstructed. In particular, historical browser-test requirements are
superseded by the later unit-only policy.

The runtime exposed no matching project-audit skill for activation. Project
skill files were discovered and selected audit, quality, package, Graphify,
and traceability procedures were consulted as repository documentation, not
claimed as runtime-activated skills. Complete skill and referenced-resource
review remains open.

Four independent agents reviewed architecture, UI, governance, and security;
a separate reviewer inspected the audit corrections. Findings were treated as
investigation leads, not proof. Some reviewers ran tests concurrently with
the initial baseline. The bounded security review covered representative mock
workspace separation, request validation, rendering, storage, and theme
configuration; it reported no high-confidence vulnerabilities, not an
exhaustive repository security assessment.

## Findings and corrections

| ID   | Severity | Initial finding                                                                                                                            | Current evidence and status                                                                                                                                                                                                                                                                                          |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-01 | HIGH     | Staged and range traceability ran Git from the workspace parent instead of the NexSignVault repository.                                    | Corrected the root in `scripts/governance/validate-implementation-records.mjs`; 49 focused tests passed. The staged command now reports the actual empty index instead of “not a git repository.” A real staged snapshot remains unverified because no files were staged.                                            |
| F-02 | HIGH     | The Nex UI release publish job ran on a separate runner without building its ignored `dist` output.                                        | The existing publish job now builds and verifies the package before publishing. A focused workflow test passed; no remote job or publication was run, and the two runners' artifacts are not claimed byte-identical.                                                                                                 |
| F-03 | MEDIUM   | Nex UI's unit-only infrastructure scan saw governance files rather than ordinary test paths, and its result was not part of standard lint. | Expanded the existing physical-path inventory and connected it to lint. Focused positive, negative, and generated-boundary tests passed. This does not establish that every prohibited convention or test-suppression form is detected.                                                                              |
| F-04 | HIGH     | Required visual and responsive evidence is incomplete.                                                                                     | Targeted composition defects were corrected, but the viewport, bounding-box, theme, motion, cross-browser, and assistive-technology matrices remain **NOT_VERIFIED**. The captures under `/tmp/nexsignvault-captures-20261225` predate final corrections; no browser client is connected for post-change inspection. |
| F-05 | MEDIUM   | Nex UI package metadata and the packed archive contain no declared license.                                                                | The existing release policy requires an owner choice before adding a license. Do not select or imply one without authorization.                                                                                                                                                                                      |
| F-06 | MEDIUM   | Graphify incremental refresh reduced the NexSignVault graph unexpectedly.                                                                  | The previous graph used frontend-relative source paths from the monorepo root. The final backed-up full rebuild produced 2,898 nodes and retained all 37 previously non-AST node IDs; semantic re-extraction remains outstanding.                                                                                    |
| F-07 | MEDIUM   | The initial simultaneous baseline runs failed.                                                                                             | Nex UI timed out in three unit tests; NexSignVault ESLint encountered a transient deleted test-fixture directory while other review tests were running. These failures are not passing evidence and require sequential revalidation.                                                                                 |
| F-08 | MEDIUM   | Nex UI's quality-command governance accepted substrings and could mistake `lint:styles` or `test:watch` for required gates.                | The validator now requires exact `pnpm` steps, including `test:coverage`; focused positive and negative tests passed.                                                                                                                                                                                                |
| F-09 | MEDIUM   | Nex UI skill validation accepted a skill outside the native `.github/skills` directory.                                                    | The validator now checks canonical locations, with a focused misplaced-skill test. Runtime activation of project skills remains unavailable.                                                                                                                                                                         |
| F-10 | LOW      | The successful frontend build and lint emitted tool warnings.                                                                              | The 585.34 kB production JavaScript exceeds Vite's 500 kB threshold; the TypeScript resolver reported multiple projects, and Rollup reported misplaced annotations in Zod. These warnings were not suppressed; performance impact is unmeasured.                                                                     |
| F-11 | MEDIUM   | Test-control enforcement missed literal computed calls and Nex UI lacked equivalent ESLint checks.                                         | NexSignVault checks literal element calls and recognized chains; Nex UI checks common forms through ESLint. Dynamic computed names and renamed imports remain unverified.                                                                                                                                            |
| F-12 | MEDIUM   | NexSignVault's documentation rule permitted redundant `{void}` return types in TypeScript.                                                 | Enabled `jsdoc/no-types` for TypeScript, applied 49 targeted upstream fixes, and replaced two placeholder descriptions. A focused effective-config test and lint passed; JavaScript retains its accurate void-annotation exception.                                                                                  |
| F-13 | LOW      | The current Nex UI component inventory incorrectly classified DataTable as unimplemented and omitted several public controls.              | Updated the inventory against current exports and source for SearchInput, DataTable, filter controls, Pagination, and FilterPopover. The full catalog audit remains open.                                                                                                                                            |
| F-14 | MEDIUM   | Bootstrap awaited translation initialization before rendering any loading feedback.                                                        | Bootstrap now displays canonical initial-locale messages before waiting and unmounts the React root after asynchronous initialization failure. Deferred initialization and failure paths have focused unit tests.                                                                                                    |

The initial test instruction requiring screenshot baselines was corrected to
describe manual inspection, consistent with the unit-only policy.

## Quality and compatibility evidence

Initial commands and their actual results:

| Working directory     | Command                                                                                    | Result                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nex UI root           | `pnpm quality`                                                                             | **FAILED**, exit 1: three 5-second test timeouts during concurrent reviews; earlier lint, TypeScript, Stylelint, theme, and architecture steps passed. |
| NexSignVault root     | `make quality`                                                                             | **FAILED**, exit 2: ESLint encountered a concurrently removed `.skill-check-fixture` directory; earlier integrity tests passed.                        |
| NexSignVault frontend | `pnpm exec vitest run scripts/governance/validate-implementation-records.test.mjs`         | **PASSED**, 49 tests.                                                                                                                                  |
| NexSignVault frontend | `pnpm exec vitest run scripts/governance/validate-quality-integrity.test.mjs`              | **PASSED**, 41 tests after the scanner correction.                                                                                                     |
| Nex UI root           | `pnpm exec vitest run scripts/check-governance.test.mjs scripts/release-workflow.test.mjs` | **PASSED**, 16 tests after independent-review fixes.                                                                                                   |
| Nex UI root           | `pnpm docs:check`                                                                          | **PASSED** after the path-inventory change.                                                                                                            |
| Nex UI root           | `pnpm quality`                                                                             | **PASSED**, exit 0 after governance corrections; 163 tests.                                                                                            |
| NexSignVault root     | `make quality`                                                                             | **PASSED**, exit 0 after startup and documentation corrections; an earlier retry had one 10-second test timeout while other work was active.           |
| Nex UI root           | `pnpm quality`                                                                             | **PASSED**, exit 0; 205 tests across 45 files, including build, package verification, and isolated consumer verification.                              |
| NexSignVault root     | `make quality`                                                                             | **PASSED**, exit 0; 496 frontend tests across 83 files plus contract, validation, mock-backend, and ESLint-plugin coverage suites.                     |
| NexSignVault root     | `make contracts-check`                                                                     | **PASSED**, exit 0; generation check, build, and 23 contract tests passed.                                                                             |
| NexSignVault frontend | `pnpm --filter @nexsignvault/contracts generate:check`                                     | **PASSED**, exit 0 after regeneration.                                                                                                                 |

Nex UI coverage was 93.90% statements, 94.00% lines, 91.25% functions, and
86.98% branches. Its quality run also passed build, package verification,
and isolated packed-consumer validation.

The final NexSignVault run passed application tests (319), contracts
(23), validation (31), mock backend (42), and custom ESLint plugin (143).
Final application coverage was 92.28% statements, 92.27% lines, 94.60% functions,
and 85.11% branches. Earlier failed commands ran while other work was active;
concurrency is a plausible contributor but does not independently prove the
root cause of every timeout.

After the UI corrections, the latest NexSignVault quality run passed 496
frontend tests with 93.31% statements, 93.43% lines, 95.08% functions, and
86.77% branches; contracts (23), validation (45), mock backend (77), and the
custom ESLint plugin (143) also passed. The latest Nex UI quality run passed
205 tests with 93.45% statements, 93.50% lines, 90.35% functions, and 87.27%
branches, followed by package and isolated-consumer verification. The
NexSignVault build still reports a large-chunk warning; TypeScript reports
multiple projects and Rollup removes a misplaced dependency annotation. These
warnings are not treated as visual evidence.

The declared alias, lockfile resolution, and installed package identify
Nex UI 0.8.4. The production output had no occurrences of the selected
`mockServiceWorker`, `DexieEnvelopeStateStore`, or `startMockBackend` markers;
this limited string inspection does not prove complete mock-code exclusion.
An intermediate startup implementation emitted a mock-backend production chunk;
the initialization was refactored and the final build no longer contained these
selected markers. The marker check is not a comprehensive bundle audit.
An isolated fresh frontend installation and remote CI execution were not
performed during this audit.

## Visual, accessibility, asynchronous, and security limits

Existing public exports and isolated unit tests provide partial evidence, not
an exhaustive component, asynchronous operation, or accessibility audit.
[The partial asynchronous inventory](./ASYNC_OPERATION_INVENTORY.md)
records revalidated flows and distinguishes open cancellation and retry cases.
Prior desktop observations in
[Nex UI IMP-0008](../../../../../nex-ui/docs/implementation-plan/0008-visual-consistency-and-dimension-stability.md)
and [NexSignVault IMP-0009](../../implementation-plan/0009-adopt-visual-stability-fixes-from-nex-ui.md)
are narrow observations, not the requested quantitative matrix. No browser
automation test infrastructure was added. Existing screens and Storybook
captures in `/tmp/nexsignvault-captures-20261225` predate the final corrections
and cannot serve as post-change review evidence. No browser client is connected
to perform the required final rendered inspection.

One additional manual gallery inspection observed:

- At 771 × 670 CSS pixels in system/dark mode, the empty SearchInput measured
  303.5 × 44 pixels before typing, while filled and focused, and after clearing.
  Clearing emptied the value and returned focus to the input.
- At 320 × 640 CSS pixels in light mode, the same control measured
  230 × 44 pixels in those three states and again retained focus after clearing.
- At 320 × 640, the narrow Select trigger and its outer dropdown surface were
  both 192 pixels wide; the MultiSelect trigger and dialog were both 230
  pixels wide. Both measured surfaces were within the viewport in the observed
  positions. The document scroll width was 320 pixels with MultiSelect open.

These are individual observations in one browser session, not evidence for
other viewports, every state, assistive technology, or cross-browser behavior.
No automated browser test was created. The temporary gallery server was stopped.

| #   | Severity | File | Lines | Vulnerability                                                                                     | Confidence |
| --- | -------- | ---- | ----- | ------------------------------------------------------------------------------------------------- | ---------- |
| —   | —        | —    | —     | No vulnerability reported by the bounded source review; a full security audit remains unverified. | —          |

No dependency-advisory service or secret-scanning service was contacted.
Mock authentication and local persistence are not production security.

## Graphify

Graphify 0.9.131 refreshed the Nex UI code graph to 1,589 nodes and 2,455
edges. The NexSignVault incremental refresh produced only 298 nodes, so it
was restored from a backup. A subsequent backed-up full rebuild from the
monorepo root produced 2,898 nodes and 5,403 edges, preserving all 37
pre-existing non-AST node IDs. The older graph had 2,667 nodes whose source
paths did not exist relative to that root; the rebuild had 12, including
external module and test-fixture names. These counts do not establish semantic
quality. Both code graphs passed `graphify check-update .`; semantic
extraction and community relabeling were not run.

## Next steps

Finish independent source and historical-requirement review, validate all
requested visual and accessibility cases manually, resolve or explicitly
block unverified security and dependency checks, complete Graphify semantic
review, re-run affected gates, and complete the requirement-by-requirement
matrix. Address verified findings at their owning boundaries. Do not begin a
new product phase without explicit authorization.
