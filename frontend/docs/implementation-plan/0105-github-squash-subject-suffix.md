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
related_pull_requests: ["19", "20"]
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0105 — GitHub squash subject suffix allowance

## 1. Executive Summary

Allow the post-merge commitlint check to accept GitHub's generated ` (#N)`
squash subject suffix when the underlying Conventional header already fits the
72-character limit, restoring the main push Quality workflow after PR #19. A
local commitlint plugin rule measures the header without that suffix while
every other commitlint rule continues to run on the complete message.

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
subject shape without weakening the header limit or any other rule for
authored commits.

## 5. Objectives

Replace the built-in commitlint `header-max-length` rule with a local plugin
rule that excludes only GitHub's trailing ` (#N)` suffix from the measured
header, so a squash subject whose base header fits 72 characters passes while
the type, scope, subject, body, and footer rules still run. Verify the
offending squash message passes commitlint and suffixed invalid messages still
fail.

## 6. Non-Objectives

Do not raise `header-max-length`, disable the rule, accept headers longer than
72 characters before the suffix, skip commitlint rules through `ignores` for
squash subjects, or change application code or other tests.

## 7. Requirements

Measure the header without a trailing ` (#N)` suffix and enforce the unchanged
72-character limit on the remaining base header; keep every other commitlint
rule and the existing Dependabot subject ignore unchanged; run `pnpm quality`
and verify the merged squash commit message passes commitlint while suffixed
invalid messages and overlong headers still fail.

## 8. Acceptance Criteria

The GitHub squash commit message of PR #19 passes `pnpm exec commitlint`;
generated subjects whose base header is 72 characters pass; suffixed subjects
whose base header is 73 characters fail `header-max-length`; authored headers
over 72 characters still fail; suffixed non-Conventional subjects fail
`type-empty`, `type-enum`, and `scope-case`; a suffixed subject with an empty
body fails `body-empty`; a suffixed subject with a 110-character body line
fails `body-max-line-length`; `pnpm quality` passes; the record and changelog
are valid; the fix is delivered through the normal PR and merge lifecycle.

## 9. Existing Implementation Analysis

`frontend/commitlint.config.mjs` extends `@commitlint/config-conventional`,
ignores the Dependabot `build(deps): Bump ...` subject, and enforces
`header-max-length: 72`. GitHub appends ` (#N)` when squashing through a pull
request title, so a compliant 69-character title becomes 75 characters on
main.

## 10. Impact Analysis

`frontend/commitlint.config.mjs`, this record, `frontend/CHANGELOG.md`, and
`frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md` only.

## 11. Architecture and Design

Add a local commitlint plugin that overrides the built-in `header-max-length`
rule. Its rule function removes a trailing ` (#NN)` before measuring header
length and applies the configured 72-character limit to the remaining base
header. The Dependabot `ignores` callback remains unchanged; squash subjects
are no longer ignored, so commitlint parses and validates the complete
message with every configured rule.

## 12. Alternatives Considered

Raising `header-max-length` was rejected because it would weaken the authored
commit rule. Requiring shorter titles was rejected because the limit is
already enforced on PR titles and GitHub's suffix is not author-controlled.
Adding a commitlint `ignores` predicate was rejected after independent review
because `ignores` skips linting of the whole message, so suffixed invalid
subjects bypassed `type-enum`, `scope-empty`, `subject-full-stop`,
`body-empty`, and body length rules. Normalizing the suffix only inside the
range validator was rejected because commit-msg and pull request validation
would then enforce different commitlint behavior; one local rule keeps every
enforcement path consistent.

## 13. Technical Decisions

The local plugin replaces only `header-max-length`; its function strips a
single trailing ` (#NN)` from the first line for length measurement and leaves
the parsed message otherwise untouched. `header-max-length` stays configured
at 72, every other commitlint rule still runs on the full message, and pull
request titles are still validated without any suffix before merge.

## 14. Implementation Strategy

Update the commitlint configuration with the local header-length rule,
validate the positive and negative commitlint boundaries, run `pnpm quality`,
and deliver the correction as a follow-up commit on the existing branch.

## 15. Atomic Commit Plan

`fix(governance): constrain squash suffix rule to header length` with
`Implementation: IMP-0105`.

## 16. Detailed Implementation

`githubSquashSuffix = / \(#\d+\)$/u` matches only a trailing pull request
number. The `headerMaxLength` rule function returns `measured.length <= value`
using the header length after removing that match, and reports the existing
commitlint diagnostic shape. `plugins: [{ rules: { "header-max-length":
headerMaxLength } }]` registers the rule, `ignores` retains only the
`automatedDependencySubject` predicate, and the remaining rule entries are
unchanged.

## 17. Affected Files and Modules

`frontend/commitlint.config.mjs`, `frontend/docs/implementation-plan/0105-github-squash-subject-suffix.md`,
`frontend/CHANGELOG.md`, `frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md`.

## 18. Public API and Contract Changes

None.

## 19. Dependencies

None.

## 20. Data and State Changes

None.

## 21. Security Considerations

No security change. The local rule only excludes GitHub's trailing ` (#N)`
from header length measurement; it does not ignore messages, skip rules, or
accept non-Conventional subjects. Suffixed invalid subjects still fail
`type-empty`, `type-enum`, `subject-empty`, and `body-empty` checks.

## 22. Performance Considerations

Negligible.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

Invalid headers still fail commitlint with the existing diagnostics; an
overlong base header reports `header-max-length` with its measured length.

## 27. Edge Cases

Subjects without a numeric pull request suffix are measured unchanged.
Suffixes whose base exceeds 72 characters fail `header-max-length`, suffixes
without a space or digits are not stripped, and a suffix appearing only in the
body does not affect header measurement.

## 28. Unit Testing Strategy

Verify with `pnpm exec commitlint` the PR #19 squash message, base 69 and 72
subjects with the generated suffix, base 73 and 74 subjects with and without
the suffix, authored overlong headers, suffixed non-Conventional and invalid
subjects, suffixed empty-body messages, and suffixed messages with an
overlong body line. Confirm `pnpm quality` (including implementation-record
and range validation) passes.

## 29. Actual Unit Test Results

Commitlint boundary checks in `frontend/` exited 0 for the complete PR #19
squash message, for suffixed subjects whose base header is 69 or 72
characters, and for the same bases without a suffix. Exit 1 with
`header-max-length` was observed for suffixed and unsuffixed bases of 73 and
74 characters and for an authored 80-character header. Suffixed messages also
exited 1 for `update stuff (#20)` (`subject-empty`, `type-empty`),
`Feat(Bad): x (#20)` (`type-case`, `type-enum`, `scope-case`),
`feat(ci): x (#20)` with no body (`body-empty`), and a 110-character body line
(`body-max-line-length`).

## 30. Quality Gate Results

`pnpm quality` exited 0 on 2026-12-27 after the corrective run with 106 test
files / 674 tests and coverage 92.98% statements / 85.24% branches / 94.66%
functions / 93.55% lines (thresholds unchanged). `pnpm quality:no-suppressions`
reported no prohibited comments, validation suppressions, testing strategies,
or root ownership violations across 617 source and configuration files, and
`pnpm implementation:validate` passed. The PR #19 squash commit message passes
`pnpm exec commitlint`.

## 31. Migration and Compatibility

Configuration-only change; no authored commit rules change.

## 32. Rollback Strategy

Remove the local `plugins` entry and rule; commitlint returns to the built-in
`header-max-length` rule configured at 72 characters.

## 33. Risks and Mitigations

Risk: a broad `ignores` predicate waives every rule for suffixed messages.
Mitigation: the squash suffix is excluded only from header length
measurement, and negative commitlint checks confirm every other rule still
rejects suffixed invalid messages.

## 34. Known Limitations

GitHub's generated squash body wrapping is unaffected; only the subject header
length measurement is adjusted. Subject-level checks see the suffix text, so
the trailing period of `fix(ci): x.` is detected on the pull request title
before merge rather than after GitHub appends ` (#N)`.

## 35. Implementation Deviations

The initial commit used a commitlint `ignores` predicate for the squash
subject. Independent architecture review found that `ignores` skipped every
rule for any 1–72 character first line ending in ` (#N)`; this follow-up
replaces it with the local `header-max-length` plugin rule described above.

## 36. Implementation Progress

2026-12-27: Initial branch commit `f097a3e` added the broad ignore; review
requested a narrower mechanism. The local rule is implemented, commitlint
boundary and negative checks pass, and `pnpm quality` exited 0; pull request
#20 remains open pending review, required checks, human approval, and squash
merge.

## 37. Related Resources

`frontend/commitlint.config.mjs`,
`frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md`, IMP-0103, IMP-0104.

## 38. Final Outcome

The commitlint configuration accepts GitHub squash subjects whose original
header fits 72 characters while keeping every other commitlint rule active and
rejecting overlong authored headers and suffixed invalid messages.

## 39. Validation Plan

1. Verify the PR #19 squash commit message passes `pnpm exec commitlint`.
2. Verify suffixed base 69 and 72 pass, and suffixed and unsuffixed base 73,
   74, and authored overlong headers fail `header-max-length`.
3. Verify suffixed non-Conventional, invalid type or scope, empty body, and
   overlong body line messages fail the corresponding rules.
4. Run `pnpm implementation:validate` and `pnpm quality`.
5. Deliver through Conventional Commit, PR review, CI, human approval, squash
   merge, and verify the post-merge Quality push run succeeds.
6. Record actual results here and in the changelog.

## 40. Mandatory Implementation Workflow

1. Read AGENTS.md files and skills. 2. Create and validate this record and
   changelog entry. 3. Implement the commitlint local rule. 4. Verify with
   commitlint and existing tests. 5. Apply applicable skills. 6. Run lint. 7. Run tests and coverage. 8. Run typecheck. 9. Run quality gates. 10. Correct findings. 11. Record actual results. 12. Deliver through PR,
   CI, and squash merge.
