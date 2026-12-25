---
id: IMP-0001
title: Implementation traceability and commit governance
repository: nexsignvault/frontend
area: governance
type: governance
status: BLOCKED
created: 2026-12-23
updated: 2026-12-23
completed: null
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions:
  - "@nexsignvault/web@0.1.0"
---

# IMP-0001 — Implementation traceability and commit governance

## 1. Executive Summary

Establish an independently owned frontend record-and-changelog workflow and
validate new commit references through existing frontend tooling, Husky, and
GitHub Actions. Keep all frontend dependencies, documentation, scripts, and
configuration under `frontend/`; repository-wide hooks and Actions remain at
their technically required root locations.

## 2. Background and Context

`frontend/` is the only JavaScript workspace and owns application governance.
The frontend already has unit-test quality gates, Husky hooks, and a quality
workflow. Its commit-msg hook checks only the Conventional Commit subject.
There is no frontend changelog or implementation-plan directory. The working
tree has no Git commits and no tracked files; the remote has no branches,
default branch, or rulesets. Existing workspace files predate this task and
must not be swept into an initial commit.

## 3. Problem Statement

New changes have no canonical record, changelog reference, or implementation
trailer requirement. Existing commit-message validation does not check body
content, record ownership, staged documentation, or changelog linkage.

## 4. Motivation

A frontend-owned, validated history will let contributors understand the
purpose, decisions, impact, tests, and limitations of each meaningful change
without moving frontend tooling into the monorepo root.

## 5. Objectives

- Add sequential `IMP-####` records and a complete implementation template.
- Add `frontend/CHANGELOG.md` with Keep a Changelog categories and record links.
- Validate records and changelog references in lint and quality.
- Enforce commit messages, staged snapshot documentation, and commit-range
  traceability in hooks and CI.
- Update frontend agent/skill guidance and refresh shared Graphify artifacts.

## 6. Non-Objectives

- Do not create a backend, move frontend files, publish packages, or modify
  remote branch protection.
- Do not fabricate historical commits or include the preexisting untracked
  workspace in task commits.
- Do not add E2E, browser, or integration test suites.

## 7. Requirements

Use YAML metadata, required lifecycle statuses and sections, descriptive
kebab-case filenames, repository-local identifiers, a concise changelog, and
Conventional Commit messages with implementation trailers. Keep package
dependencies and scripts in `frontend/`. Integrate static checks with
`pnpm lint` and `pnpm quality`; use Git-aware validation in hooks and CI.

## 8. Acceptance Criteria

- A documented record schema, lifecycle, template, and allocator are available
  from the frontend workspace.
- Unit tests exercise metadata, sections, changelog references, commit
  parsing, and staged-index behavior.
- Standard lint and quality commands run governance validation.
- Husky validates staged traceability and commit messages; CI validates the
  relevant commit range and quality pipeline.
- Agent and skill instructions require records, changelog maintenance,
  validation, and incremental commits.
- No remote branch or protection changes are made.
- No preexisting untracked project files are committed without a safe,
  attributable baseline.

## 9. Existing Implementation Analysis

`frontend/package.json` defines lint, Vitest, quality, and Husky preparation.
`frontend/.husky/commit-msg` enforces a Conventional Commit subject only;
pre-commit and pre-push run suppression and documentation checks. Root
`.github/workflows/quality.yml` runs the frontend quality pipeline. No
changelog or implementation-plan/ADR directory exists in the frontend.
The remote repository has no branch/default branch/ruleset, so hosted
protection cannot currently require checks.

## 10. Impact Analysis

Expected changes: `frontend/docs/implementation-plan/`,
`frontend/CHANGELOG.md`, frontend scripts, package manifest/lockfile, hooks,
skills, AGENTS instructions, tests, and root GitHub Actions workflow. No
backend, root pnpm workspace, API runtime, public contract, or product data
change is intended. All repository files are currently untracked, so commits
must be limited to newly authored task files or deferred where a complete
baseline would otherwise be included.

## 11. Architecture and Design

Keep record ownership and validators in `frontend/`. Use the Git index for
staged snapshot checks, while GitHub Actions validates only the incoming PR
or push range. Integrate static validation into the existing frontend lint
and quality commands. Keep root Makefile delegation unchanged unless a
repository-level command is strictly necessary.

## 12. Alternatives Considered

- **Place frontend docs at repository root:** rejected because the root is a
  governance boundary and frontend docs belong under `frontend/`.
- **Validate only commit subjects:** rejected because it cannot prove the
  staged record and changelog exist.
- **Create a shared backend or root package:** rejected because no backend is
  requested and frontend is the only JavaScript workspace.

## 13. Technical Decisions

Use local implementation identifiers, Keep a Changelog categories,
Conventional Commits 1.0.0, semantic trailers, existing pnpm/Vitest/Husky
infrastructure, and the existing quality workflow. Do not configure remote
branch protection; the repository currently has no remote default branch.

## 14. Implementation Strategy

Register this plan first. Add schema/template and static validator tests,
follow with the creation command, commit validation and hook changes, then CI
and agent/skill guidance. Refresh Graphify after ownership relationships
change. Update actual progress and validation results as each step completes.

## 15. Atomic Commit Plan

1. Establish record schema, template, and frontend changelog.
2. Add/test governance validation and record creation.
3. Integrate Commitlint and Husky checks.
4. Integrate CI commit-range enforcement and permanent instructions.
5. Validate quality and Graphify.

Each commit must include only task-owned content, this record, a synchronized
changelog entry, relevant tests, and `Implementation: IMP-0001`. The
repository's untracked baseline makes safe commits a separate acceptance
constraint.

## 16. Detailed Implementation

Added the frontend-owned record index and 38-section template; YAML,
cross-record, lifecycle, section, changelog, and link validation; a record
allocator; staged Git-index, commit-message, push-range, and commit-range
validation; Commitlint and Husky hooks; and CI range validation in the existing
quality workflow. Updated the frontend policy, quality gates, agent profiles,
skill catalog, activation matrix, and Graphify. No backend directory or remote
settings were added.

## 17. Affected Files and Modules

Planned: `frontend/docs/implementation-plan/`,
`frontend/CHANGELOG.md`, `frontend/scripts/`, `frontend/package.json`,
`frontend/pnpm-lock.yaml`, `frontend/.husky/`, frontend agent/skill files,
unit tests, and root `.github/workflows/`.

## 18. Public API and Contract Changes

Not applicable: no API, generated contract, or package export change is
planned.

## 19. Dependencies

Reuse frontend pnpm, Vitest, Husky, ESLint, and YAML tooling. Add Commitlint
only because the current repository has no compatible commit-message
framework. Do not add root-level frontend dependencies.

## 20. Data and State Changes

Add implementation metadata and validation only. No application persistence,
API data, or end-user state changes are planned.

## 21. Security Considerations

Do not transmit source or credentials to external services. Treat metadata
and Git paths as untrusted input; prevent path traversal and propagate
validation failures.

## 22. Performance Considerations

Bound validation to frontend implementation files, changelog content, and the
incoming commit range; avoid scanning all Git history on every commit.

## 23. Accessibility Considerations

Not applicable: no frontend UI or assistive-technology behavior changes are
planned.

## 24. Internationalization Considerations

Governance documentation and tooling messages remain English. Application
locale resources are unaffected.

## 25. Theme and UI/UX Considerations

Not applicable: no visual or interaction behavior changes are planned.

## 26. Error Handling

Report invalid paths, metadata fields, commit references, and changelog links
explicitly. Hook and CI failures must propagate without fallback or
suppression.

## 27. Edge Cases

Cover empty Git history, no default branch, bootstrap records, partial staging,
renames/deletions, multiple records, malformed links, shallow CI clones, and
the untracked repository baseline.

## 28. Unit Testing Strategy

Add focused Vitest unit tests with temporary fixtures and mocked Git
interfaces. Preserve the unit-test-only quality strategy and existing
coverage thresholds; do not add E2E or integration tests.

## 29. Actual Unit Test Results

`pnpm quality` passed: 20 Vitest files and 116 tests across the frontend and
workspace packages. The focused traceability suite passed 8 tests, and
quality-integrity, agent, skill, and semantic-color tests passed 58 tests.

## 30. Quality Gate Results

`pnpm quality` passed, including governance and ESLint, agent/skill checks,
Prettier, typechecks, architecture checks, duplicate-code and dead-code
analysis, unit tests, and the production build. Commitlint accepted a valid
message and rejected an incomplete one. Graphify was refreshed and its
freshness check passed. The Git range command cannot be exercised against
local history because this repository has no commits.

## 31. Migration and Compatibility

Do not rewrite historical commit messages or claim that commits before
enforcement satisfy the new policy. The remote has no branch history to
migrate. Preserve the existing frontend/monorepo boundary.

## 32. Rollback Strategy

Revert only safely attributable task commits. Preserve the record and explain
the rollback; do not remove or rewrite the preexisting untracked workspace.

## 33. Risks and Mitigations

- Committing from an empty local history could accidentally include the whole
  unrelated workspace; restrict commits to task-authored files or report the
  blocker.
- The remote has no branch-protection rules; integrate checks in Actions but
  do not claim they are required before merge.
- A shallow checkout can hide commit-range ancestry; configure full history
  and fail explicitly when the range cannot be resolved.

## 34. Known Limitations

No hosted CI or branch protection can be required until the repository has a
default branch and branch rules. No historical commit evidence exists locally
or remotely. Existing untracked files cannot be safely treated as part of this
task's baseline. The implementation is not committed: creating an initial
commit would sweep unrelated preexisting workspace files into history.

## 35. Implementation Deviations

No functional scope deviation. Local atomic commits were deferred because the
empty Git history and preexisting untracked workspace do not provide a safe,
attributable commit baseline.

## 36. Implementation Progress

- A — Repository discovery: complete. Verified frontend scope, hooks, quality
  workflow, existing unit-only pipeline, and empty Git/remote baseline.
- B — Traceability policy and templates: complete.
- C — Validator, allocator, Commitlint, and hooks: complete and unit-tested.
- D — CI range enforcement and quality integration: complete; no remote
  settings changed.
- E — Agent/skill guidance and Graphify refresh: complete.
- F — Quality validation: complete; the Git range could not run without a
  commit history.
- G — Atomic commits: blocked until a clean, attributable Git baseline exists.

## 37. Related Resources

- [Repository instructions](../../../AGENTS.md)
- [Frontend instructions](../../AGENTS.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Repository hygiene](../engineering/REPOSITORY_HYGIENE.md)
- [Agent ecosystem](../engineering/AGENT_ECOSYSTEM.md)

## 38. Final Outcome

Blocked after implementation and validation. All local quality checks passed,
but no commit was created because the local Git history is empty and the
preexisting untracked workspace cannot safely be included in an attributable
atomic commit. The record remains `BLOCKED` until a safe baseline is available.
