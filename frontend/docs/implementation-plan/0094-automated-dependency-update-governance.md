---
id: IMP-0094
title: "Automated dependency update governance"
repository: nexsignvault/frontend
area: "dependency-governance"
type: "governance"
status: IN_PROGRESS
created: 2026-12-27
updated: 2026-12-27
completed: null
related_implementations: ["IMP-0052", "IMP-0053"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0094 — Automated dependency update governance

## 1. Executive Summary

Introduce automated dependency maintenance for the frontend workspace without
weakening governance. The repository had no Dependabot configuration; adding
one with Default Dependabot metadata would fail the commit-range check because
`sentence-case` subjects and missing implementation trailers are rejected. The
new configuration emits Conventional `build(deps)` subjects, groups minor and
patch updates, and a narrow tested policy accepts only that subject shape over
frontend dependency metadata.

## 2. Background and Context

The root `quality` workflow runs Commitlint plus implementation traceability
for every commit in the incoming range, and pull request messages are validated
as the future squash commit. Dependabot cannot author records, changelog
entries, or trailers.

## 3. Problem Statement

Without a repository Dependabot configuration there is no automated dependency
maintenance; with default Dependabot metadata every pull request would fail
`quality` for subject case, missing trailers, and missing records.

## 4. Motivation

Automated updates must keep testing, security checks, and implementation
traceability while being usable for a bot that cannot write governance files.

## 5. Objectives

Add a Dependabot configuration for the frontend pnpm workspace and root GitHub
Actions, produce Conventional subjects, add a narrow file-restricted automated
dependency policy with tests, document the canonical acceptance workflow, and
record deferred upgrades.

## 6. Non-Objectives

Do not exempt bot pull requests from tests, security checks, or the `quality`
job; do not auto-merge; do not bulk-upgrade major versions.

## 7. Requirements

Automated dependency commits keep `build(deps)` or `build(deps-dev)` subjects
and change only `package.json`, `pnpm-lock.yaml`, or `pnpm-workspace.yaml`
(frontend-relative); root workflow updates change no frontend path; every other
commit keeps strict Commitlint and trailer rules.

## 8. Acceptance Criteria

Commitlint accepts `build(deps): Bump ...`; the validator accepts automated
dependency commits only over allowed files and rejects other shapes; unit tests
cover both; documentation and the skill describe the workflow; `pnpm quality`
passes.

## 9. Existing Implementation Analysis

`.github/dependabot.yml` did not exist. `frontend/commitlint.config.mjs`
required Conventional subjects and a body. `frontend/scripts/governance/validate-implementation-records.mjs`
validated every frontend-changing commit with Commitlint plus the
implementation trailer and changed-record rules.

## 10. Impact Analysis

`.github/dependabot.yml`, `frontend/commitlint.config.mjs`,
`frontend/scripts/governance/validate-implementation-records.mjs` and its tests,
`frontend/docs/engineering/DEPENDENCY_UPDATES.md`,
`frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md`,
`frontend/.github/skills/implementation-traceability/SKILL.md`,
`frontend/CHANGELOG.md`, and this record.

## 11. Architecture and Design

Dependabot emits Conventional subjects; Commitlint ignores exactly that
subject shape; the frontend range validator routes those commits through
`validateAutomatedDependencyCommit` instead of the implementation trailer
rules. Human commits and pull request messages keep the full contract.

## 12. Alternatives Considered

Disabling Commitlint for bot branches was rejected as too broad; hand-editing
every update was rejected because the generated metadata is the root cause.

## 13. Technical Decisions

Subject pattern `^build\(deps(?:-dev)?\): (?:Bump|bump) \S`; allowed frontend
paths `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`; weekly schedule
with grouped minor and patch updates; major updates stay individual.

## 14. Implementation Strategy

Add the Dependabot configuration, extend Commitlint and the validator with
tests, document the workflow, run the canonical pipeline, and record evidence.

## 15. Atomic Commit Plan

One commit: `build(deps): govern automated dependency updates`.

## 16. Detailed Implementation

`isAutomatedDependencyMessage` detects the subject and
`validateAutomatedDependencyCommit` rejects unrelated frontend paths, empty
changes, and other subjects; `validateCommitRange` delegates to it.

## 17. Affected Files and Modules

See section 10.

## 18. Public API and Contract Changes

Two exported validator helpers for the automated dependency policy.

## 19. Dependencies

None added.

## 20. Data and State Changes

Dependabot configuration added for the frontend workspace and root workflows.

## 21. Security Considerations

Required checks remain unchanged; no credential or permission is added.

## 22. Performance Considerations

None.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

Findings name the offending subject or path.

## 27. Edge Cases

Body-less bot commits, grouped updates, development and runtime dependencies,
root-only workflow updates, and human `build(deps)` commits.

## 28. Unit Testing Strategy

Vitest cases cover accepted and rejected automated dependency commits.

## 29. Actual Unit Test Results

`pnpm exec vitest run scripts/governance/validate-implementation-records.test.mjs` → 1 file,
62 tests passed (two new automated dependency cases).

## 30. Quality Gate Results

`pnpm quality` exited 0 with 105 web test files and 648 tests, web coverage
92.96% statements, 85.22% branches, 94.66% functions, and 93.51% lines, plus
contracts, validation, mock-backend, and eslint-plugin suites.

## 31. Migration and Compatibility

Existing human commits keep their rules.

## 32. Rollback Strategy

Revert the commit; Dependabot configuration is removed.

## 33. Risks and Mitigations

Risk: a human could imitate the subject — mitigated by the file allowlist and
review requirements.

## 34. Known Limitations

An accepted dependency pull request still needs a human record change and
trailer before merge.

## 35. Implementation Deviations

Record deviations.

## 36. Implementation Progress

2026-12-27: Dependabot configuration, Commitlint ignore, validator policy,
tests, and documentation implemented; canonical pipeline executed.

## 37. Related Resources

`.github/dependabot.yml`, `frontend/commitlint.config.mjs`,
`frontend/scripts/governance/validate-implementation-records.mjs`,
`frontend/docs/engineering/DEPENDENCY_UPDATES.md`, IMP-0052, IMP-0053.

## 38. Final Outcome

Automated dependency maintenance is configured and governed by a narrow tested
policy with documented acceptance and deferred upgrades.

## 39. Validation Plan

Run `pnpm exec vitest run scripts/governance/validate-implementation-records.test.mjs`,
`pnpm implementation:validate`, `pnpm lint`, and `pnpm quality` in `frontend/`;
confirm Commitlint accepts the automated subject and rejects other forms.

## 40. Mandatory Implementation Workflow

1. Read AGENTS and skills. 2. Dependency governance audited. 3. Record and
   changelog created. 4. Dependabot configuration added. 5. Commitlint and
   validator extended. 6. Tests written. 7. Canonical pipeline run. 8. Evidence
   recorded.
