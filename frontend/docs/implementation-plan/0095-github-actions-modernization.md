---
id: IMP-0095
title: "GitHub Actions modernization"
repository: nexsignvault/frontend
area: "ci-cd"
type: "governance"
status: IN_PROGRESS
created: 2026-12-27
updated: 2026-12-27
completed: null
related_implementations: ["IMP-0086"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0095 — GitHub Actions modernization

## 1. Executive Summary

Upgrade the repository root GitHub Actions workflows to current Node 24-ready
majors pinned to commit SHAs with version comments, standardize permissions,
timeouts, concurrency, and runner selection, and enforce the policy through the
existing quality-integrity suite.

## 2. Background and Context

`.github/workflows` holds the quality and CodeQL workflows. Actions were used
as floating `@v4` and `@v3` tags, without job timeouts or least-privilege job
permissions, and without concurrency cancellation.

## 3. Problem Statement

GitHub reported Node.js 20 deprecation warnings for these actions; floating
tags are mutable; superseded runs are not cancelled; the workflow policy was
not validated.

## 4. Motivation

CI must run on supported runtimes with immutable pins and least privilege, and
the policy must fail quality checks when violated.

## 5. Objectives

Upgrade checkout, setup-node, pnpm/action-setup, and CodeQL actions; pin all
actions with version comments; add timeouts, concurrency, job permissions; add
policy assertions to `pnpm quality`; document the policy.

## 6. Non-Objectives

Do not change workflow triggers or behaviour beyond the policy; do not add
self-hosted runners.

## 7. Requirements

Every `uses:` pins a 40-character SHA with a `# vN` comment; workflows declare
top-level permissions, concurrency for push triggers, job permissions,
timeouts, and ubuntu-latest.

## 8. Acceptance Criteria

actionlint reports no findings; quality-integrity tests assert the policy;
`pnpm quality` passes; remote workflows run on the upgraded actions.

## 9. Existing Implementation Analysis

Both workflows used floating action tags without timeouts, without job-level
permissions (quality) and without concurrency blocks.

## 10. Impact Analysis

`.github/workflows/quality.yml`, `.github/workflows/codeql.yml`,
`frontend/scripts/governance/validate-quality-integrity.test.mjs`,
`frontend/docs/engineering/QUALITY_GATES.md`, `AGENTS.md`,
`frontend/CHANGELOG.md`, and this record.

## 11. Architecture and Design

Workflows carry the modernized pins and policy; the quality-integrity test
suite parses them and asserts the policy so CI fails when it regresses.

## 12. Alternatives Considered

Floating major tags were rejected because they are mutable; a new standalone
workflow validator script was rejected to avoid duplicating the Rust-style
documentation rules already covered by the test file.

## 13. Technical Decisions

Pins: checkout `3d3c42e5…` v7, setup-node `8fccf151…` v7, pnpm/action-setup
`73e46992…` v6, codeql-action `536ab0cf…` v4; timeouts 15–20 minutes;
concurrency cancels superseded runs.

## 14. Implementation Strategy

Rewrite pins with comments, add timeouts, concurrency, permissions, assert the
policy in tests, run actionlint and `pnpm quality`, then verify remote runs.

## 15. Atomic Commit Plan

One commit: `ci(actions): modernize workflow action versions`.

## 16. Detailed Implementation

Both workflows keep their behaviour; only action refs, policy fields, and
policy assertions change.

## 17. Affected Files and Modules

See section 10.

## 18. Public API and Contract Changes

None.

## 19. Dependencies

None.

## 20. Data and State Changes

None.

## 21. Security Considerations

Immutable pins remove floating-tag supply-chain risk; least-privilege
permissions are explicit.

## 22. Performance Considerations

Concurrency cancellation removes obsolete queued runs.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

The test suite names the violated workflow property.

## 27. Edge Cases

Missing comments, missing job fields, and workflows without push triggers.

## 28. Unit Testing Strategy

The quality-integrity suite parses both workflows and asserts pins, comments,
permissions, timeouts, concurrency, and runner.

## 29. Actual Unit Test Results

`pnpm exec vitest run scripts/governance/validate-quality-integrity.test.mjs` → 1 file,
50 tests passed (two new workflow policy cases); `actionlint` 1.7.12 reported
no findings.

## 30. Quality Gate Results

`pnpm quality` exited 0 with 105 web test files and 650 tests, web coverage
92.96% statements, 85.22% branches, 94.66% functions, and 93.51% lines.

## 31. Migration and Compatibility

Workflow triggers and commands are unchanged.

## 32. Rollback Strategy

Revert the commit; previous action versions return.

## 33. Risks and Mitigations

Risk: a new major needs workflow changes — validated by actionlint and remote
runs before merge.

## 34. Known Limitations

actionlint is a local tool and is not vendored as a dependency.

## 35. Implementation Deviations

Record deviations.

## 36. Implementation Progress

2026-12-27: Action pins upgraded with version comments, timeouts, concurrency,
and job permissions added, policy assertions added to the integrity suite;
local validation executed.

## 37. Related Resources

`.github/workflows`, `frontend/scripts/governance/validate-quality-integrity.test.mjs`,
`frontend/docs/engineering/QUALITY_GATES.md`, IMP-0086.

## 38. Final Outcome

Workflows run on current supported actions with immutable pins and enforced
least-privilege policy.

## 39. Validation Plan

Run `actionlint`, `pnpm exec vitest run scripts/governance/validate-quality-integrity.test.mjs`,
`pnpm implementation:validate`, and `pnpm quality`; verify remote Quality and
CodeQL runs after merge.

## 40. Mandatory Implementation Workflow

1. Read AGENTS and skills. 2. Workflows audited. 3. Record and changelog
   created. 4. Actions upgraded and pinned. 5. Policy assertions added.
2. Local validation run. 7. Pull request opened and verified.
