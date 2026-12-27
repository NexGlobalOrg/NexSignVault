---
id: IMP-0021
title: "Directory name migration"
repository: nexsignvault/frontend
area: "repository-structure"
type: "tooling"
status: BLOCKED
created: 2026-12-24
updated: 2026-12-24
completed: null
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0021 — Directory name migration

## 1. Executive Summary

Rename the NexSignVault checkout directory from `nexsignvault` to
`NexSignVault` while preserving repository state and lowercase package
identifiers.

## 2. Background and Context

The workspace uses the official mixed-case project name for repository
directories. NexSignVault is currently the only checkout whose directory name
does not match that convention.

## 3. Problem Statement

Filesystem references and workspace documentation may still use the old
directory name.

## 4. Motivation

Directory consistency prevents broken relative paths and aligns NexSignVault
with the Nex UI and NexLightChain workspace conventions.

## 5. Objectives

Use an intermediate name for the macOS case-only rename, update affected
filesystem references and validate the repository after the move.

## 6. Non-Objectives

Do not rename Nex UI or NexLightChain, change package names or alter product
logic.

## 7. Requirements

Preserve uncommitted files and configuration. Preserve lowercase npm package
names, repository URLs and implementation qualifiers.

## 8. Acceptance Criteria

The directory is renamed to `NexSignVault`, no filesystem-style reference to
the old path remains and quality gates pass.

## 9. Existing Implementation Analysis

The NexSignVault repository is on an unborn `main` baseline with uncommitted
and staged files. Cross-repository Nex UI documentation contains a sibling
checkout path that must change.

## 10. Impact Analysis

This affects the directory path, workspace references and implementation
documentation rather than application behavior.

## 11. Architecture and Design

Move only the repository directory. Update exact filesystem links and leave
stable lowercase identifiers unchanged.

## 12. Alternatives Considered

Blind global replacement was rejected because it would damage package names,
URLs and implementation qualifiers.

## 13. Technical Decisions

Rename through an intermediate temporary directory because macOS uses
case-insensitive names for this operation.

## 14. Implementation Strategy

Create a branch, inventory references, move the directory, update exact paths,
run quality checks and verify the new root.

## 15. Atomic Commit Plan

No commit or push is planned while the repository baseline and shared
worktree remain unsuitable for atomic history.

## 16. Detailed Implementation

In progress.

## 17. Affected Files and Modules

Repository directory name and Nex UI cross-repository path documentation.

## 18. Public API and Contract Changes

No package or application API changes.

## 19. Dependencies

No dependency changes.

## 20. Data and State Changes

No data or state changes.

## 21. Security Considerations

No trust-boundary changes.

## 22. Performance Considerations

None.

## 23. Accessibility Considerations

None.

## 24. Internationalization Considerations

No locale or translation changes.

## 25. Theme and UI/UX Considerations

No theme or interface changes.

## 26. Error Handling

No application error handling changes.

## 27. Edge Cases

Case-only filesystem rename, staged files and untracked generated files.

## 28. Unit Testing Strategy

Run existing unit-only repository tests; no new browser test strategy.

## 29. Actual Unit Test Results

Frozen installation passed, 371 application unit tests and all package/unit
coverage suites passed through `make quality`.

## 30. Quality Gate Results

`pnpm install --frozen-lockfile --offline` passed in the renamed directory.
`pnpm docs:check`, formatting, lint, typecheck, architecture, duplicates,
dead-code, unit coverage and frontend build passed in
`VITEST_MAX_WORKERS=2 make quality`.
Graphify rebuilt NexSignVault to 3,526 nodes and 6,495 edges with no missing
non-code IDs; Nex UI Graphify remained stable at 1,775 nodes and 2,686 edges.

## 31. Migration and Compatibility

Preserve lowercase npm package identifiers and repository URLs.

## 32. Rollback Strategy

Rename `NexSignVault` back through a temporary name if validation fails.

## 33. Risks and Mitigations

The repository has no commits, staged files and many untracked files. The move
uses a directory rename and never rewrites or restores worktree state.

## 34. Known Limitations

The current Git baseline contains no commits, so Git history and atomic
committing are unavailable.

## 35. Implementation Deviations

No implementation deviation. Lowercase package names, npm aliases and
repository URLs were preserved.

## 36. Implementation Progress

2026-12-24: Created a dedicated branch and began reference inventory.
2026-12-24: Renamed the directory through an intermediate name, updated exact
sibling path references, verified frozen installation and passed make quality.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0021 as BLOCKED. Reconciled as BLOCKED (IMP-0079): the repository checkout path is still lowercase frontend workspace directory nex-sign-vault; the acceptance criterion that the checkout directory is NexSignVault cannot be completed from inside repository content without an authorized external workspace move.

## 37. Related Resources

[NexSignVault repository instructions](../../../AGENTS.md).

## 38. Final Outcome

Reconciled as BLOCKED (IMP-0079): the repository checkout path is still lowercase frontend workspace directory nex-sign-vault; the acceptance criterion that the checkout directory is NexSignVault cannot be completed from inside repository content without an authorized external workspace move.
