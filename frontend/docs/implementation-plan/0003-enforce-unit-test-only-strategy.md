---
id: IMP-0003
title: "Enforce unit-test-only strategy"
repository: nexsignvault/frontend
area: "quality-governance"
type: "governance"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-24
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0003 — Enforce unit-test-only strategy

## 1. Executive Summary

Established unit testing as the only authorized automated test strategy across
Nex UI and NexSignVault. Removed browser-automation test infrastructure,
preserved isolated behavioral coverage, and connected structural strategy
checks to the existing lint and governance workflows.

## 2. Background and Context

Both repositories use unit-test tooling for focused behavior checks. NexSignVault
also contains a monorepo with frontend packages, mock services, custom ESLint
rules, repository scripts, Git hooks, CI workflows, and shared agent guidance.
Testing policy therefore has to be enforced across source, manifests, hooks,
CI, and repository instructions rather than by deleting one test directory.

## 3. Problem Statement

Browser automation and other non-unit test mechanisms could be introduced
through dependencies, scripts, test files, CI jobs, or agent instructions
without a centralized policy check. Existing browser-level behavioral checks
also needed their useful assertions retained at the unit boundary.

## 4. Motivation

An explicit and executable unit-only policy prevents unsupported test
infrastructure from returning while keeping business rules, UI states, adapters,
and governance behavior covered by isolated, deterministic tests.

## 5. Objectives

- Make the unit-only policy apply to Nex UI, NexSignVault, existing frontend
  packages, mock backend code, governance tooling, and future backend work.
- Remove browser-automation-only test infrastructure and obsolete commands.
- Preserve meaningful behavior coverage using unit tests.
- Fail the canonical lint/governance workflow when prohibited infrastructure
  is detected.
- Preserve existing coverage thresholds and quality gates.
- Update implementation traceability, changelog, and agent guidance.

## 6. Non-Objectives

- Do not add a Go backend or introduce a `backend/` directory.
- Do not remove Storybook, manual previews, or documentation imagery that is not
  an automated test fixture.
- Do not change runtime product behavior solely to improve test coverage.
- Do not weaken existing CI, hook, coverage, or validation requirements.
- Do not authorize integration, E2E, browser, visual-regression, screenshot, or
  acceptance suites.

## 7. Requirements

Unit tests are the only authorized automated testing strategy. Keep the
minimums at 90% statements, 90% lines, 90% functions, and 85% branches, while
preserving stricter package-level gates. Source-level objective violations are
enforced through ESLint; manifests, directories, hooks, and workflows are
validated by the centralized repository quality-integrity check. Tests remain
isolated and use controlled dependencies or DOM environments.

## 8. Acceptance Criteria

- Browser automation configurations and test-only resources are removed.
- Test dependencies, package scripts, hooks, and CI no longer run unauthorized
  test suites.
- Unit tests preserve useful behavioral assertions without launching a complete
  application in a real browser.
- The unit-only policy is documented at repository and frontend ownership
  boundaries and represented in relevant agent guidance.
- `pnpm lint` includes the structural testing-strategy governance check.
- TypeScript, coverage, package builds, and full quality validation pass.

## 9. Existing Implementation Analysis

NexSignVault keeps its JavaScript workspace under `frontend/`; repository-wide
hooks and orchestration are at the monorepo root. The frontend already owns
Vitest, Testing Library, ESLint, custom rules, and centralized scripts. The
existing quality-integrity validator was the appropriate owner for
cross-file/resource checks, while the custom ESLint plugin owns source-level
checks.

## 10. Impact Analysis

The change affects test configuration and behavior tests, frontend dependency
manifests and lockfile, custom ESLint rules, quality-integrity scripts, package
scripts, Git hooks, GitHub Actions, agent/skill instructions, and the frontend
implementation record and changelog. Production API contracts and runtime
interfaces are unchanged.

## 11. Architecture and Design

The policy has two enforcement layers. ESLint detects objectively identifiable
source-level violations through the existing centralized plugin. The
quality-integrity validator inspects repository paths, manifests, scripts,
workflows, and hooks, and is invoked by `lint:governance`, which is part of
`pnpm lint`. Unit tests exercise both enforcement layers.

## 12. Alternatives Considered

Removing only an `e2e/` directory was rejected because prohibited tooling can
also exist in manifests, scripts, hooks, CI, and test fixtures. A separate
validation command disconnected from lint was rejected because it could be
skipped by standard quality gates. Excluding generated or historical content
wholesale was rejected because it could hide active prohibited infrastructure.

## 13. Technical Decisions

- Keep Vitest and isolated DOM-based component tests for frontend units.
- Keep repository-level structural checks in the existing centralized
  quality-integrity script.
- Keep source checks in the existing custom ESLint plugin.
- Detect active configuration and commands rather than rejecting historical
  prose or legitimate non-testing browser functionality by substring alone.
- Preserve the configured coverage thresholds; add tests for behavior, not
  assertions that merely manipulate coverage numbers.

## 14. Implementation Strategy

Audited repository test resources and testing references, removed prohibited
automation resources and test-only dependencies, moved relevant assertions to
isolated unit tests, extended governance and ESLint enforcement, updated
manifests/hooks/CI/guidance, then ran targeted and aggregate validation.

## 15. Atomic Commit Plan

The coherent change boundaries are: removing browser-automation infrastructure;
adding governance enforcement and unit tests; preserving behavioral coverage;
updating agent guidance and the implementation record. No commits were created:
the NexSignVault Git repository has zero tracked files and no commit baseline,
so staging or creating traceability commits would not produce a valid
repository-relative change set.

## 16. Detailed Implementation

- Removed Playwright configurations/specifications and associated
  browser-automation-only infrastructure and obsolete testing commands.
- Preserved manual previews and documentation assets that are not automated
  test inputs.
- Added structural checks for prohibited test directories and file
  conventions, automation configurations/dependencies/commands, and CI or hook
  invocations.
- Updated lockfile parsing to accept pnpm's multi-document YAML format and
  extended physical inventory to include empty and hidden directories while
  excluding dependencies and generated output.
- Connected the testing-strategy check to `lint:governance`, and therefore to
  the standard `pnpm lint` command.
- Added or expanded ESLint rules and RuleTester coverage for source-level
  testing-strategy violations.
- Expanded unit coverage around application startup/configuration, shell
  navigation and overlays, envelope list/search states and filter mapping,
  translation preferences, and governance validators.
- Updated root and frontend engineering guidance to make the unit-only policy
  permanent unless the user explicitly authorizes a policy change.
- Refreshed the NexSignVault monorepo and frontend Graphify code graphs.

## 17. Affected Files and Modules

Changes are grouped across `frontend/scripts/` governance validators and their
unit tests; `frontend/packages/eslint-plugin-nexsignvault/` custom rules and
RuleTester tests; frontend unit tests under `src/` and `packages/`; workspace
manifests and lockfile; root and frontend `.husky/` and `.github/` workflows;
root/frontend `AGENTS.md` and applicable skills; and `frontend/CHANGELOG.md`
plus this implementation record. Generated Graphify outputs were refreshed at
the monorepo root and under `frontend/`.

## 18. Public API and Contract Changes

No product-facing API, OpenAPI schema, generated contract, package export, or
runtime behavior changed. The supported automated test policy and repository
quality validation behavior are intentionally stricter.

## 19. Dependencies

Browser-automation dependencies used exclusively for testing were removed from
the frontend workspace and its lockfile. Vitest, Testing Library, jsdom, and
ESLint RuleTester remain the authorized unit-testing tools. No root
`package.json`, root lockfile, or root `node_modules` was introduced.

## 20. Data and State Changes

No application persistence or runtime data model changed. Test fixtures cover
existing configuration, locale preference, list query, and UI state behavior;
they do not introduce new persistent test state.

## 21. Security Considerations

The governance check rejects unauthorized automation dependencies and
execution paths instead of relying on instructions alone. No credentials,
production data, or external browser service were added to test execution.

## 22. Performance Considerations

Unit tests run with the existing Vitest/jsdom setup and do not install or launch
real browsers. Coverage includes governance scripts, which adds local
validation work but requires no runtime dependency or external service.

## 23. Accessibility Considerations

Component unit tests retain isolated checks for accessible component behavior,
including semantic controls, labels, and overlay interactions where applicable.
No accessibility behavior was intentionally removed.

## 24. Internationalization Considerations

Locale preference migration, language changes, translation resources, and
interpolation behavior remain covered by unit tests. No user-visible copy or
locale contract was changed by the testing-policy work.

## 25. Theme and UI/UX Considerations

No visual theme or product UI was changed. Component behavior is exercised in
an isolated DOM; visual-regression comparison and automated screenshot capture
are not part of the authorized strategy.

## 26. Error Handling

Governance failures produce actionable diagnostics and a nonzero lint result.
Test failures remain visible through Vitest and package commands; the policy
does not convert failures into successful fallbacks.

## 27. Edge Cases

The validator distinguishes active automation configuration from historical
documentation and legitimate browser-related runtime code. Manual visual
previews and documentation images remain allowed. Future backend source is
covered by repository-level policy checks even though no backend exists yet.

## 28. Unit Testing Strategy

Use unit tests with controlled fixtures, mocks, and jsdom where a component
requires a DOM. ESLint rule tests use RuleTester; repository governance tests
use temporary or in-memory inputs as appropriate. Do not relabel or retain
tests that launch a complete application or external browser.

## 29. Actual Unit Test Results

The final NexSignVault coverage run passed 50 frontend test files and 304
tests, plus 23 contracts, 30 validation, 31 mock-backend, and 143 custom ESLint
plugin tests. Frontend coverage was 92.10% statements, 92.09% lines, 94.39%
functions, and 85.05% branches. Package coverage also passed its thresholds:
contracts 100% statements/lines, 100% functions, 97.77% branches; validation
98.63% statements/lines, 100% functions, 86.66% branches; mock backend 95.36%
statements/lines, 97.53% functions, 89.47% branches; and ESLint plugin 92.47%
statements, 92.45% lines, 99.26% functions, and 85.16% branches.

## 30. Quality Gate Results

The final `pnpm quality` command passed all governance, lint, formatting,
typecheck, architecture, duplicate-code, dead-code, unit coverage, and web
build gates. OpenAPI contracts regenerated deterministically; the unit-only
policy validator inspected 572 physical paths and found no prohibited
infrastructure. The independent Nex UI `pnpm quality` command also passed,
including package and consumer verification.

The contracts runtime tests now resolve their public package imports to the
package source during Vitest runs, so coverage measures the implementation
under test rather than only the already-built distribution. No coverage
thresholds or exclusions were changed.

The NexSignVault repository has no tracked Git baseline, so staged snapshot and
commit-range checks cannot be evaluated against a real commit.

## 31. Migration and Compatibility

Existing product consumers and generated contracts are unaffected. Contributors
must use the retained unit-test commands; former browser-automation commands
and infrastructure are intentionally unavailable. Agents and scripts receive
the same policy so new work remains compatible with current governance.

## 32. Rollback Strategy

Do not restore removed test infrastructure as a local workaround. A future
policy change requires explicit user authorization and a coordinated update to
the governance validator, ESLint rules, quality gates, agent guidance, and
implementation documentation.

## 33. Risks and Mitigations

Removing browser-level tests can reduce confidence in full-browser workflows;
the mitigation is to preserve meaningful behavior at isolated unit boundaries
and clearly document the coverage limitation. Governance checks reduce
regression risk by inspecting multiple resource types in the standard lint
workflow. Coverage is close to the branch minimum, so subsequent changes must
continue to exercise meaningful behavior.

## 34. Known Limitations

Unit tests do not validate complete browser workflows, cross-service
integration, or screenshot fidelity; those strategies remain intentionally
unauthorized. Future Go backend code has no tests yet, but repository-level
policy applies when that code is introduced. Git history-based staged and
range validation is blocked by the repository's zero-tracked-file baseline.
Graphify's structural graph refresh completed without LLM processing; generated
community labels may need a privacy-reviewed semantic refresh.

## 35. Implementation Deviations

The requested atomic Conventional Commits could not be created because the
repository has no tracked files or prior commit. Graphify code graphs were
updated locally, but external LLM-based community labeling was not run; the
refresh reported changed community groupings and stale labels. Nex UI's
independent implementation was not changed during this continuation; its
complete quality pipeline was rerun and passed with 119 tests and coverage of
93.75% statements, 93.79% lines, 90.9% functions, and 87.1% branches.

## 36. Implementation Progress

- [x] Audit and remove browser-automation testing infrastructure.
- [x] Enforce unit-only strategy through lint and repository governance.
- [x] Preserve behavior with focused unit tests.
- [x] Update root/frontend policy and implementation documentation.
- [x] Refresh NexSignVault Graphify code graphs.
- [x] Add support for the actual multi-document pnpm lockfile and ensure
      hidden/empty paths remain visible to the policy inventory.
- [x] Clear the zero-duplicate gate by sharing ESLint module traversal and
      consolidating repeated Vitest configuration and hook-test setup.
- [x] Verify source-level module-policy tests, package coverage, full quality,
      and production build in NexSignVault and Nex UI.

## 37. Related Resources

- [Root engineering instructions](../../../AGENTS.md)
- [Frontend engineering instructions](../../AGENTS.md)
- [Source code documentation policy](../engineering/SOURCE_CODE_DOCUMENTATION.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Testing strategy governance](../../scripts/governance/validate-quality-integrity.mjs)

## 38. Final Outcome

The unit-only policy is implemented and enforced in NexSignVault, and the
final frontend and package coverage results meet all configured minimums. The
full quality pipelines pass in both NexSignVault and Nex UI. Browser automation
remains removed, unit-only governance is part of lint, and no coverage
thresholds or exclusions were changed.
