---
id: IMP-0015
title: "Workspace document renaming"
repository: nexsignvault/frontend
area: "documents"
type: "feature"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-26
related_implementations: ["IMP-0014"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0015 — Workspace document renaming

## 1. Executive Summary

Allow a workspace document's name to be changed through the canonical API.

## 2. Background and Context

The initial document library persists metadata and PDF bytes separately from
envelopes, but does not support renaming.

## 3. Problem Statement

An uploaded document cannot be renamed without replacing its content.

## 4. Motivation

Renaming is an explicitly requested document-management capability.

## 5. Objectives

Persist a validated name change and refresh the workspace document list.

## 6. Non-Objectives

Do not implement deletion, versioning, document editing, or envelope relations.

## 7. Requirements

Retain the original bytes and identifier; validate scope and name on the
backend; expose errors without inventing success.

## 8. Acceptance Criteria

A successful rename survives reopening, preserves bytes and stays scoped to
one workspace. Missing documents and invalid names fail explicitly.

## 9. Existing Implementation Analysis

The document store owns a compound workspace and identifier key; the
collection is fetched through an application port and HTTP adapter.

## 10. Impact Analysis

OpenAPI, generated contracts, shared validation, mock persistence and HTTP,
document presentation, translations and tests are affected.

## 11. Architecture and Design

Use an atomic IndexedDB transaction for the metadata change and expose a
workspace-scoped PATCH operation through the existing transport boundary.

## 12. Alternatives Considered

Replacing a document would change its identifier and unnecessarily rewrite
the file; changing only local presentation would not persist.

## 13. Technical Decisions

Require one to 255 UTF-16 code units with at least one non-whitespace
character. Preserve the provided name without silently modifying it.

## 14. Implementation Strategy

Extend the canonical contract and validation, implement scoped storage and
controller behavior, connect the HTTP port and accessible presentation,
then execute focused unit tests and quality gates.

## 15. Atomic Commit Plan

Do not stage unrelated existing work or bypass hooks in the shared worktree.

## 16. Detailed Implementation

The PATCH contract validates the replacement name before a scoped IndexedDB
transaction updates metadata. The HTTP adapter validates the returned ID and
name. The editor reports invalid input and request failures, and moves focus
into the editor and back to the action after cancellation or a successful save
when the row remains visible.

The existing content-read operation also now retains the Dexie store receiver;
otherwise the real adapter's read method could not access its database.

## 17. Affected Files and Modules

Document contracts, validation, mock backend, frontend presentation and
English and Brazilian Portuguese translations.

## 18. Public API and Contract Changes

`PATCH /api/v1/documents/{documentId}` accepts `{"name": "..."}` and returns
validated metadata after the update commits.

## 19. Dependencies

Reuse existing workspace dependencies.

## 20. Data and State Changes

Only the stored name changes; existing document bytes and keys remain intact.

## 21. Security Considerations

Workspace scoping in the mock is not authentication or authorization.
Render names as text and do not expose raw server errors.

## 22. Performance Considerations

Update a single indexed record in one transaction.

## 23. Accessibility Considerations

Provide a localized, labelled edit control, visible errors and keyboard actions.

## 24. Internationalization Considerations

Supply English and Brazilian Portuguese labels and feedback.

## 25. Theme and UI/UX Considerations

Compose public Nex UI controls and preserve existing semantic styling.

## 26. Error Handling

Return stable validation, missing-document and persistence failures.

## 27. Edge Cases

Cover empty or whitespace-only names, length boundaries, missing records,
workspace isolation and repeated saves.

## 28. Unit Testing Strategy

Use isolated persistence, controller, transport, adapter and component tests.
No browser automation or integration suites are authorized.

## 29. Actual Unit Test Results

Unit coverage runs passed: 23 contract, 41 validation, 54 mock backend,
143 custom lint plugin and 356 application tests. Isolated cases exercise
validation boundaries, scope, byte preservation, persistence errors, HTTP
serialization, cache refresh, failure recovery and keyboard focus.

## 30. Quality Gate Results

`VITEST_MAX_WORKERS=1 make quality` passed all gates. Two earlier attempts with
two workers stopped on different pre-existing test timeouts. Application
coverage: 92.66% statements, 85.64% branches, 95.25% functions and 92.65%
lines. Contract regeneration check passed.

The structural graph was refreshed to 3,242 nodes and 6,097 edges, preserving
all 1,126 existing non-code node identifiers and the dated snapshot. Semantic
re-extraction and manual community relabeling were not performed.

## 31. Migration and Compatibility

Existing records remain valid and require no schema migration.

## 32. Rollback Strategy

Revert reviewed files for this increment without changing unrelated work.

## 33. Risks and Mitigations

An atomic transaction avoids losing unrelated record data during a rename.

## 34. Known Limitations

Version history and relationships with envelopes or templates do not exist yet.
The name limit uses UTF-16 code units rather than Unicode grapheme clusters.
Manual browser and screen-reader verification has not been performed.

## 35. Implementation Deviations

None established yet.

## 36. Implementation Progress

2026-12-24: Added and unit-tested the contract, scoped persistence, HTTP and
localized editing flow. Manual accessibility verification remains pending.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0015 as COMPLETED. Reconciled as COMPLETED (IMP-0079): rename validation, scoped persistence, cache refresh and failure-path tests verify the acceptance criteria; current quality passes.

## 37. Related Resources

[Document library foundation](./0014-document-library-foundation.md).

## 38. Final Outcome

Reconciled as COMPLETED (IMP-0079): rename validation, scoped persistence, cache refresh and failure-path tests verify the acceptance criteria; current quality passes.
