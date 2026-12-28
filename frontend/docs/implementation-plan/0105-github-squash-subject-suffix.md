---
id: IMP-0105
title: "GitHub squash subject suffix allowance"
repository: nexsignvault/frontend
area: "quality-tooling"
type: "fix"
status: COMPLETED
created: 2026-12-27
updated: 2026-12-27
completed: 2026-12-27
related_implementations: ["IMP-0103", "IMP-0104"]
related_issues: []
related_pull_requests: ["19"]
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0105 — GitHub squash subject suffix allowance

## 1. Executive Summary

Allow the post-merge commitlint check to accept GitHub's generated ` (#N)`
squash subject suffix when the underlying Conventional header already fits the
72-character limit, restoring the main push Quality workflow after PR #19.

## 2. Background and Context

PR #19 (`refactor(github): centralize configuration and name agents and skills`,
69 characters) was squash-merged as `16951a2` with GitHub appending ` (#19)` to
the subject, producing a 75-character header. The post-merge push Quality run
failed at "Validate implementation records and commit range" because
`commitlint` reported `header-max-length` 75 > 72, matching the separate
failure observed earlier on squash commit `ec35c57`.

## 3. Problem Statement

The repository's commitlint configuration rejects valid GitHub squash
subjects whose original pull request title fits the 72-character limit once
GitHub adds its pull request number suffix.

## 4. Motivation

The repository is configured to squash-merge using the pull request title as
the subject; push-range validation must accept the resulting GitHub-generated
subject shape without weakening the header limit for authored commits.

## 5. Objectives

Add a narrow commitlint ignore pattern for GitHub squash subjects whose header
before ` (#N)` is at most 72 characters, matching the existing automated
dependency ignore, and verify the offending squash message passes commitlint.

## 6. Non-Objectives

Do not raise `header-max-length`, disable the rule, accept headers longer than
72 characters before the suffix, or change application code or other tests.

## 7. Requirements

Ignore only messages whose first line matches `^.{1,72} \(#\d+\)$` and keep the
existing Dependabot ignore; keep all other rules and thresholds unchanged; run
`pnpm quality` and verify the merged squash commit message passes commitlint.

## 8. Acceptance Criteria

The GitHub squash subject `refactor(github): centralize configuration and name
agents and skills (#19)` passes `pnpm exec commitlint`; authored headers over
72 characters still fail; `pnpm quality` passes; the record and changelog are
valid; the fix is delivered through the normal PR and merge lifecycle.

## 9. Existing Implementation Analysis

`frontend/commitlint.config.mjs` extends `@commitlint/config-conventional`,
ignores the Dependabot `build(deps): Bump ...` subject, and enforces
`header-max-length: 72`. GitHub appends ` (#N)` when squashing through a pull
request title, so a compliant 69-character title becomes 75 characters on
main.

## 10. Impact Analysis

`frontend/commitlint.config.mjs`, this record, and `frontend/CHANGELOG.md` only.

## 11. Architecture and Design

Add a `generatedSquashSubject` pattern mirroring the Nex UI solution and
include it in the existing `ignores` callback alongside the Dependabot
pattern.

## 12. Alternatives Considered

Raising `header-max-length` was rejected because it would weaken the authored
commit rule. Requiring shorter titles was rejected because the limit is
already enforced on PR titles and GitHub's suffix is not author-controlled.

## 13. Technical Decisions

The pattern checks only the first line and requires the base header (before the
suffix) to be 1–72 characters, preserving the existing limit for real headers.

## 14. Implementation Strategy

Update the commitlint ignores, validate the offending squash message, run
`pnpm quality`, and deliver through the workspace FlowGraph lifecycle.

## 15. Atomic Commit Plan

`fix(governance): accept GitHub squash subject suffix` with
`Implementation: IMP-0105`.

## 16. Detailed Implementation

`generatedSquashSubject = /^.{1,72} \(#\d+\)$/u` is added to the `ignores`
predicate with the existing automated-dependency pattern.

## 17. Affected Files and Modules

`frontend/commitlint.config.mjs`, `frontend/docs/implementation-plan/0105-github-squash-subject-suffix.md`,
`frontend/CHANGELOG.md`.

## 18. Public API and Contract Changes

None.

## 19. Dependencies

None.

## 20. Data and State Changes

None.

## 21. Security Considerations

No security change; the ignore only accepts the exact GitHub suffix shape.

## 22. Performance Considerations

Negligible.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

Invalid headers still fail commitlint with the existing diagnostics.

## 27. Edge Cases

Subjects without a numeric pull request suffix, and suffixes beyond the 72
character base limit, remain rejected.

## 28. Unit Testing Strategy

Verify with commitlint on the actual squash message and confirm `pnpm quality`
(including implementation-record and range validation) passes.

## 29. Actual Unit Test Results

`printf` of the PR #19 squash subject through `pnpm exec commitlint` exited 0.
Generated subjects whose base header measured 60, 69, 70, 71, or 72 characters
also exited 0, while bases of 73, 74, and 78 characters still failed
`header-max-length`, and an authored 82-character header failed with no suffix
present. `pnpm quality` passed 106 test files / 674 tests. Documentation and
implementation-governance suites remained green.

## 30. Quality Gate Results

`pnpm quality` exited 0 on 2026-12-27 with 106 test files / 674 tests and
coverage 92.98% statements / 85.24% branches / 94.66% functions / 93.55% lines
(thresholds unchanged). `pnpm implementation:validate` passed. The PR #19 squash
subject (`refactor(github): centralize configuration and name agents and skills
(#19)`) passes `pnpm exec commitlint`.

## 31. Migration and Compatibility

Configuration-only change; no authored commit rules change.

## 32. Rollback Strategy

Remove the generated squash ignore entry from the commitlint config.

## 33. Risks and Mitigations

Risk: overly broad ignore — mitigated by the anchored pattern bounded at 72
characters before the suffix.

## 34. Known Limitations

GitHub's generated squash body wrapping is unaffected; only the subject header
rule is adjusted.

## 35. Implementation Deviations

The fix is delivered as a corrective follow-up after PR #19's post-merge
failure, without rewriting merged history.

## 36. Implementation Progress

2026-12-27: Commitlint ignore added and validated locally; record finalized;
delivery through the normal PR lifecycle pending merge.

## 37. Related Resources

`frontend/commitlint.config.mjs`, IMP-0103, IMP-0104, Nex UI equivalent.

## 38. Final Outcome

The commitlint configuration now accepts GitHub squash subjects whose original
header fits 72 characters while rejecting overlong authored headers.

## 39. Validation Plan

1. `printf` the PR #19 squash subject through `pnpm exec commitlint` and confirm
   exit 0; confirm an overlong authored header still fails.
2. Run `pnpm implementation:validate` and `pnpm quality`.
3. Deliver through Conventional Commit, PR review, CI, human approval, squash
   merge, and verify the post-merge Quality push run succeeds.
4. Record actual results here and in the changelog.

## 40. Mandatory Implementation Workflow

1. Read AGENTS.md files and skills. 2. Create and validate this record and
   changelog entry. 3. Implement the commitlint ignore. 4. Verify with commitlint
   and existing tests. 5. Apply applicable skills. 6. Run lint. 7. Run tests and
   coverage. 8. Run typecheck. 9. Run quality gates. 10. Correct findings. 11.
   Record actual results. 12. Deliver through PR, CI, and squash merge.
