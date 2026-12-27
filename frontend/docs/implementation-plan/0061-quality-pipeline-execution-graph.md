---
id: IMP-0061
title: "Quality pipeline execution graph consolidation"
repository: nexsignvault/frontend
area: "engineering-tooling"
type: "tooling"
status: COMPLETED
created: 2026-12-26
updated: 2026-12-26
completed: 2026-12-26
related_implementations: ["IMP-0060"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0061 — Quality pipeline execution graph consolidation

## 1. Executive Summary

Remove duplicated script test execution from the NexSignVault frontend quality pipeline while retaining the canonical coverage suite as the single full test pass.

## 2. Background and Context

The `quality` script runs `test:semantic-colors` and `test:quality-integrity` before `test:coverage`. The root Vitest configuration includes `scripts/**/*.test.mjs`, so `test:coverage` executes those same tests again.

## 3. Problem Statement

Quality executes the semantic-color and quality-integrity tests twice in one run.

## 4. Motivation

Reduce repeated test execution without reducing enforcement.

## 5. Objectives

Keep standalone test scripts, keep full `test:coverage` enforcement, remove only the duplicate pre-run from `quality`.

## 6. Non-Objectives

Do not remove tests, coverage thresholds, governance checks, or package build gates.

## 7. Requirements

All previously executed tests remain part of `test:coverage`; standalone commands remain available; quality script syntax remains valid.

## 8. Acceptance Criteria

`quality` no longer pre-runs duplicated tests; `test:coverage` passes; implementation governance passes.

## 9. Existing Implementation Analysis

`vitest.config.ts` includes `scripts/**/*.test.mjs`; `test:coverage` runs root Vitest with coverage after package coverage suites; `quality` separately invokes two script test commands.

## 10. Impact Analysis

Affects `frontend/package.json`, implementation record, and changelog only.

## 11. Architecture and Design

The coverage suite is the single full test entry point; standalone test scripts remain targeted developer commands.

## 12. Alternatives Considered

Removing script tests from coverage include was rejected because it would reduce measured and enforced coverage.

## 13. Technical Decisions

Remove duplicate pre-runs from `quality` only.

## 14. Implementation Strategy

Record plan/changelog, update `quality` script, validate governance and focused coverage behavior.

## 15. Atomic Commit Plan

No staging or commits in runtime; leave changes unstaged.

## 16. Detailed Implementation

Remove `pnpm test:semantic-colors && pnpm test:quality-integrity &&` from the `quality` script.

## 17. Affected Files and Modules

`frontend/package.json`, implementation record, `../../CHANGELOG.md`.

## 18. Public API and Contract Changes

None.

## 19. Dependencies

No dependency changes.

## 20. Data and State Changes

None.

## 21. Security Considerations

No security checks removed.

## 22. Performance Considerations

Avoids two repeated Vitest invocations per quality run.

## 23. Accessibility Considerations

No UI changes.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

Semantic-color tests remain enforced through `test:coverage`.

## 26. Error Handling

Failures still fail `test:coverage`.

## 27. Edge Cases

Standalone `pnpm test:semantic-colors` and `pnpm test:quality-integrity` remain available.

## 28. Unit Testing Strategy

Run focused script tests and root coverage suite where the repository build state permits.

## 29. Actual Unit Test Results

Focused rerun of the previously duplicated script tests passed: 5 files, 106 tests in 1.92s. Those tests remain included in the root `test:coverage` suite through `scripts/**/*.test.mjs`.

## 30. Quality Gate Results

Implementation governance validation and focused script tests passed. Full `pnpm quality` remains blocked by pre-existing mock-backend TypeScript build errors unrelated to this script graph change; no gate was removed or weakened.

## 31. Migration and Compatibility

Existing standalone scripts remain compatible.

## 32. Rollback Strategy

Restore the two pre-run commands.

## 33. Risks and Mitigations

Risk of skipping a test: verify scripts tests are included in `test:coverage`; focused run provides evidence.

## 34. Known Limitations

Full quality may remain blocked by unrelated pre-existing mock-backend TypeScript errors; report them honestly.

## 35. Implementation Deviations

None.

## 36. Implementation Progress

- 2026-12-26: Audited quality, coverage, and Vitest discovery graph.
- 2026-12-26: Removed duplicate pre-runs of semantic-color and quality-integrity tests from `quality`; confirmed focused tests remain green and included in coverage discovery.

## 37. Related Resources

[Quality gates](../engineering/QUALITY_GATES.md), [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Completed for the quality execution graph. Full repository quality remains blocked by the existing unrelated mock-backend build issues.

## 39. Validation Plan

Run `pnpm implementation:validate`, focused `vitest run` for the previously pre-run scripts, and the available quality gates; record any unrelated build blocker.
