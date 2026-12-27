---
id: IMP-0075
title: "Unit test quality and coverage audit"
repository: nexsignvault/frontend
area: "unit-test-quality-and-coverage-audit"
type: "governance"
status: IN_PROGRESS
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0075 — Unit test quality and coverage audit

## 1. Executive Summary

Execute unit-testing and product-quality skills across NexSignVault: audit the complete unit suite for missing meaningful tests, weak assertions, coverage-only tests, excessive mocking, duplication, flakiness, missing edge/error/regression cases, untested custom lint rules and repository validators; improve coverage and quality for business rules, validation, async states, mock backend and architectural boundaries; preserve thresholds; fix discovered defects; improve testing governance; run full unit suite, coverage validation, lint and production build; record actual results.

## 2. Background and Context

NexSignVault is a pnpm workspace with Vitest suites for the web app, contracts, validation, mock backend, ESLint plugin, scripts and validators, plus coverage thresholds. Prior audits recorded application branch coverage below the 85% threshold and other pre-existing blockers; the baseline must be re-measured and resolved where scope allows.

## 3. Problem Statement

The repository may contain weak assertions, coverage-driven tests, duplicated cases, over-mocking, flaky timers/requests, untested validator/custom-rule branches and missing error/edge scenarios, while application coverage gaps remain below threshold.

## 4. Motivation

NexSignVault's confidence rests on meaningful unit tests for business rules, HTTP contracts, validation, mock persistence, async states and boundary enforcement. High-quality tests protect refactoring and keep quality gates credible.

## 5. Objectives

Create and validate this record and changelog; load testing/product skills; inventory tests and coverage; run baseline unit/coverage/lint/build; identify quality gaps and uncovered branches; strengthen tests for business rules, validation, async states, mock backend, custom lint rules and repository validators; fix defects discovered; improve skills/governance; rerun complete validations.

## 6. Non-Objectives

No E2E or integration suites; no lowering thresholds or suppressing coverage; no deleting valid tests or weakening assertions; no Git mutation; do not fake coverage with assertion-free tests.

## 7. Requirements

Follow the numbered plan and validation plan; preserve coverage thresholds and deterministic isolation; audit every relevant package and script; add edge/error/regression tests; cover untested custom lint rules and validators; record actual command outputs and remaining gaps; fix discovered defects.

## 8. Acceptance Criteria

Test inventory and baseline results recorded; weak/duplicate/over-mocked/flaky tests identified and improved; missing tests for business rules, validation, async states, error/edge cases, mock backend and architectural boundaries added; custom lint rules and validators covered; complete unit suite, coverage validation, lint, typecheck and production build pass (or remaining blockers precisely documented); records/changelog finalized.

## 9. Existing Implementation Analysis

NexSignVault frontend has Vitest tests alongside modules, packages/contracts, packages/validation, packages/mock-backend, packages/eslint-plugin-nexsignvault and scripts; coverage thresholds and quality scripts exist. Earlier runs reported application branch coverage 83.97% vs 85% and a duplicate-literal lint issue in a test file; current state must be verified before edits.

## 10. Impact Analysis

Affected areas include all test files, test utilities/fixtures, vitest configs/thresholds only if justified, custom ESLint plugin tests, mock backend/validation tests, validators, testing skills/docs and any source defects uncovered.

## 11. Architecture and Design

Keep unit tests aligned to package/module boundaries: pure validators/use cases via direct unit tests, adapters via HTTP/MSW unit boundaries, React behavior via Testing Library, custom rules via RuleTester, validators via script tests. Avoid E2E and prefer deterministic fakes.

## 12. Alternatives Considered

Adding E2E suites was rejected by the objective. Raising thresholds artificially or adding execution-only tests was rejected. Suppressing coverage was rejected.

## 13. Technical Decisions

Use Vitest, Testing Library, MSW/mock-backend test entry, RuleTester and existing script test patterns; use fake timers/controlled deferreds for asynchronous cases; remove redundant tests; fix source defects uncovered by tests.

## 14. Implementation Strategy

Create/validate records; load skills; run baseline across all packages/scripts; inspect coverage and test quality; prioritize threshold gaps, weak/duplicate/over-mocked tests, untested rules/validators and missing edge/error cases; implement tests/fixes; update governance; rerun complete suite/coverage/lint/build; finalize.

## 15. Atomic Commit Plan

Human commits required (runtime prohibits Git mutation): records, test improvements, source defect fixes, governance updates.

## 16. Detailed Implementation

Pending implementation.

## 17. Affected Files and Modules

frontend/src/**/_.test._, frontend/tests/**, frontend/scripts/**/_.test._, frontend/packages/{contracts,validation,mock-backend,eslint-plugin-nexsignvault}/**/_.test._, test utilities/fixtures, vitest configs, .github/skills/visual-quality or testing docs, CHANGELOG.md, docs/implementation-plan/0075*.

## 18. Public API and Contract Changes

No API contract changes planned; tests validate existing documented contracts.

## 19. Dependencies

Use existing test dependencies; no new dependency planned.

## 20. Data and State Changes

None.

## 21. Security Considerations

Use fictional fixtures only; avoid real secrets/data and unsafe network access in unit tests.

## 22. Performance Considerations

Keep suites deterministic and avoid real timers where avoidable; respect existing test timeouts and workspace limits.

## 23. Accessibility Considerations

Preserve existing component accessibility/focus assertions and add coverage where missing.

## 24. Internationalization Considerations

Test localized/error-copy behavior through existing locale resources without hardcoding unrelated product strings.

## 25. Theme and UI/UX Considerations

Test theme/provider behavior deterministically; leave visual verification to the established visual audit workflow.

## 26. Error Handling

Add missing error/rejected/retry paths and assert stable error codes and accessible feedback.

## 27. Edge Cases

Coverage branch gaps, boundary validation, empty/loading/error states, cancelled/aborted requests, concurrent/duplicate submission guards, persistence failures, rule/validator edge conditions and deterministic timers.

## 28. Unit Testing Strategy

Subject of this plan. Add/refactor focused unit tests across packages/scripts; preserve thresholds; prioritize meaningful behavior/error/edge assertions; no E2E/integration suites.

## 29. Actual Unit Test Results

Pending execution.

## 30. Quality Gate Results

Pending execution.

## 31. Migration and Compatibility

Preserve existing routes, contracts and test commands; no consumer-facing change expected.

## 32. Rollback Strategy

Revert individual test/source/governance changes independently.

## 33. Risks and Mitigations

Risk of fragile async tests: use fake timers/deferreds. Risk of over-mocking: assert real logic and contract behavior. Risk of chasing percentages: verify assertion quality. Risk of unrelated pre-existing blockers: report and address only in scope.

## 34. Known Limitations

Coverage percentages do not prove assertion quality; some behavior requires runtime/browser verification outside unit-only scope. Mock backend/contract tests may need careful isolation.

## 35. Implementation Deviations

Pending implementation.

## 36. Implementation Progress

2026-12-26: Created implementation plan and changelog entry; pending baseline suite/coverage audit and improvements.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0075 as IN_PROGRESS. Reconciled as IN_PROGRESS (IMP-0079): branch coverage now passes and new meaningful tests/validators were added, but the complete test-quality audit matrix is not finalized.

## 37. Related Resources

.github/skills/frontend-development/SKILL.md, .github/skills/frontend-quality-validation/SKILL.md, testing docs/AGENTS, package.json scripts, vitest configs, coverage reports.

## 38. Final Outcome

Reconciled as IN_PROGRESS (IMP-0079): branch coverage now passes and new meaningful tests/validators were added, but the complete test-quality audit matrix is not finalized.

## 39. Validation Plan

Validate record/changelog before edits. Execute applicable testing/quality skills; run baseline `pnpm test`, package-level tests, `pnpm test:coverage`, `pnpm lint`, `pnpm typecheck`, `pnpm --filter @nexsignvault/web build` and applicable `pnpm quality`; inspect coverage and test files for weak/duplicate/over-mocked/missing tests; add/refactor focused tests and fix defects; rerun complete unit suite, coverage validation, lint, typecheck and production build; record exact outputs and remaining blockers in sections 29-30 before completion.
