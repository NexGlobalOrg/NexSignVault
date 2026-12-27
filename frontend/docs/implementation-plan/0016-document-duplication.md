---
id: IMP-0016
title: "Workspace document duplication"
repository: nexsignvault/frontend
area: "documents"
type: "feature"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-26
related_implementations: ["IMP-0014", "IMP-0015"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0016 — Workspace document duplication

## 1. Executive Summary

Create independent copies of workspace documents through the canonical API.

## 2. Background and Context

The document library can store, retrieve and rename PDF metadata and bytes.

## 3. Problem Statement

Users cannot duplicate a document without uploading its file again.

## 4. Motivation

Document duplication is a requested library capability.

## 5. Objectives

Persist a new workspace document with the original name and bytes.

## 6. Non-Objectives

Do not implement document versioning, relationships or production authorization.

## 7. Requirements

Assign a fresh identifier and timestamp, preserve bytes, validate workspace
scope, and report failures without displaying a fabricated copy.

## 8. Acceptance Criteria

A successful copy remains available after reopening storage; missing or
inaccessible source documents cannot be copied. Same-name records expose
their distinct identifiers in their accessible actions.

## 9. Existing Implementation Analysis

The existing store reads and inserts independent workspace-keyed records.

## 10. Impact Analysis

OpenAPI, generated contracts, the mock backend and document presentation
require changes.

## 11. Architecture and Design

Read the source through the application port and insert a new record before
returning its validated metadata.

## 12. Alternatives Considered

Duplicating only in the UI would not preserve a durable file.

## 13. Technical Decisions

The copy initially retains the source name and may subsequently be renamed.
Each successful request creates a distinct copy; the endpoint is not idempotent.

## 14. Implementation Strategy

Extend the canonical HTTP contract and mock operations, add a localized
action, and verify behavior with isolated unit tests and quality gates.

## 15. Atomic Commit Plan

Do not stage unrelated existing work or bypass hooks in the shared worktree.

## 16. Detailed Implementation

The copy operation reads a scoped source, generates new metadata and inserts a
separate record before returning success. The localized action invalidates the
workspace collection after a successful response and shows failure feedback.

## 17. Affected Files and Modules

Document contracts, mock storage operations and frontend presentation.

## 18. Public API and Contract Changes

`POST /api/v1/documents/{documentId}/copies` creates a copy and returns its
metadata. Each successful request is a separate, non-idempotent operation.

## 19. Dependencies

Reuse the existing workspace dependencies.

## 20. Data and State Changes

The copy has its own identifier and creation time, with identical source bytes.

## 21. Security Considerations

Mock workspace partitioning is not authentication or authorization.

## 22. Performance Considerations

Copying preserves the complete PDF content in browser-local storage.

## 23. Accessibility Considerations

Provide a localized named action and independent loading and error feedback.

## 24. Internationalization Considerations

Provide English and Brazilian Portuguese action and feedback text.

## 25. Theme and UI/UX Considerations

Use the public Nex UI button and existing feedback patterns.

## 26. Error Handling

Surface missing-document and persistence failures through Problem Details.

## 27. Edge Cases

Cover invalid identifiers, absent source records, workspace isolation and
failed writes. Repeated successful requests create separate copies.

## 28. Unit Testing Strategy

Test application operations, transport, persistence and component behavior
with isolated dependencies. Do not introduce other automated test strategies.

## 29. Actual Unit Test Results

Unit coverage runs passed: 23 contract, 41 validation, 57 mock backend,
143 custom lint plugin and 359 application tests. Focused cases cover scoped
copies, byte preservation, reopening, write and read failures, duplicate
identifiers, response validation, cache refresh and failed requests.

## 30. Quality Gate Results

An earlier complete `VITEST_MAX_WORKERS=1 make quality` run passed. After the
accessible-name adjustment, the full command reached a timeout in an existing
lint-rule test. A separate retry passed the plugin and application coverage
suites and production build; all earlier checks in the full command passed.
Application coverage: 92.75% statements, 85.68% branches, 95.33% functions
and 92.74% lines.

The structural graph was refreshed to 3,290 nodes and 6,174 edges, retaining
all 1,166 prior non-code node identifiers and the dated snapshot. Semantic
re-extraction and manual community relabeling were not performed.

## 31. Migration and Compatibility

Existing records remain unchanged and require no database migration.

## 32. Rollback Strategy

Revert reviewed files for this increment without changing unrelated work.

## 33. Risks and Mitigations

Copies consume additional local storage; report storage errors explicitly.

## 34. Known Limitations

Manual accessibility verification and document relationships remain pending.
Embedding a PDF in a sandboxed frame has browser compatibility limitations;
preview remains unimplemented rather than falsely reporting success.

## 35. Implementation Deviations

None established yet.

## 36. Implementation Progress

2026-12-24: Implemented the copy contract, mock persistence and localized
action after investigating preview compatibility limitations.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0016 as COMPLETED. Reconciled as COMPLETED (IMP-0079): duplicate persistence, identifier and failure-path tests verify the acceptance criteria; current quality passes.

## 37. Related Resources

[Document renaming](./0015-document-renaming.md).

## 38. Final Outcome

Reconciled as COMPLETED (IMP-0079): duplicate persistence, identifier and failure-path tests verify the acceptance criteria; current quality passes.
