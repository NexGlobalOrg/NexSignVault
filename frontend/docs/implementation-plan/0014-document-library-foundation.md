---
id: IMP-0014
title: "Document library foundation"
repository: nexsignvault/frontend
area: "documents"
type: "feature"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-26
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0014 — Document library foundation

## 1. Executive Summary

Introduce an initial workspace-scoped PDF upload, listing and download flow
through canonical HTTP contracts and persistent mock storage.

## 2. Background and Context

The current documents screen contains translated demonstration rows and a
simulation message; there is no document persistence or file API.

## 3. Problem Statement

Users cannot store or retrieve their actual documents in the mock environment.

## 4. Motivation

Persistent document content is a prerequisite for envelope attachments,
preparation, preview and simulated signing.

## 5. Objectives

Allow a user to select a supported file, upload it, list workspace documents
and download the original bytes after a reload.

## 6. Non-Objectives

This foundation does not claim complete document management, document
rendering, malware inspection, legal validity or production-grade security.

## 7. Requirements

Keep OpenAPI canonical, route requests through the configured HTTP port,
persist bytes in IndexedDB rather than localStorage, isolate workspace keys,
and report validation and persistence failures without success-shaped fallbacks.

## 8. Acceptance Criteria

Valid selected PDF bytes are persisted and downloaded unchanged; invalid and
oversized files are rejected; list and download respect workspace scope; unit
tests and applicable quality gates pass.

## 9. Existing Implementation Analysis

The secondary documents page has static rows. The envelope state store is
strictly versioned and contains envelope records, not document bytes.

## 10. Impact Analysis

Canonical OpenAPI, generated contracts, shared validation, mock backend,
application composition, document presentation, locales and tests are affected.

## 11. Architecture and Design

Define upload, listing and content retrieval operations. Keep document
metadata and binary content behind a mock-backend persistence port and use
the application HTTP adapter from the presentation state.

## 12. Alternatives Considered

Storing files in localStorage conflicts with the requested file policy.
Embedding binary data in envelope state would couple unrelated persistence and
require an envelope-state migration before document ownership is established.

## 13. Technical Decisions

The first supported format is PDF, with a reversible 10 MiB mock limit. Check
the MIME type, size and PDF header at the server boundary; this preliminary
check is not a full PDF parser or security inspection.

## 14. Implementation Strategy

Define the contract and validation, implement isolated storage and mock HTTP
operations, bind the frontend adapter, then add localized UI and unit tests.

## 15. Atomic Commit Plan

The unborn repository branch already contains staged and untracked work.
Do not include unrelated files or bypass commit hooks.

## 16. Detailed Implementation

The canonical contract defines list, multipart upload and binary download.
The mock controller validates requests before a separate IndexedDB store
persists metadata and original bytes. The web application uses a validated
HTTP adapter and workspace-scoped query, with upload, search, download,
localized feedback and cancellation. The file picker comes from the
independently built Nex UI 0.9.4 package.

## 17. Affected Files and Modules

The contracts package generates types; validation enforces boundary data; the
mock backend owns storage and transport; the web application owns presentation.

## 18. Public API and Contract Changes

The planned document operations extend the canonical API without changing
existing envelope operations.

## 19. Dependencies

The frontend consumes the locally packed, unpublished Nex UI 0.9.4 artifact;
no external package or production backend was introduced.

## 20. Data and State Changes

Document content requires separate workspace-scoped IndexedDB persistence.
Existing envelope records must not be reset or silently migrated.

## 21. Security Considerations

Workspace IDs partition mock data but do not implement authentication or real
authorization. A file header check does not establish that a PDF is safe.

## 22. Performance Considerations

The initial upload limit bounds individual mock files; browser quota may still
prevent persistence and must be surfaced as an error.

## 23. Accessibility Considerations

File selection and download actions need accessible names, keyboard access,
and localized loading and error feedback.

## 24. Internationalization Considerations

User-facing labels and errors must be available in both supported locales.

## 25. Theme and UI/UX Considerations

Reuse public Nex UI controls and existing semantic styling.

## 26. Error Handling

Validate request data at the backend boundary, return stable Problem Details,
and expose transport or storage failures with a recovery path.

## 27. Edge Cases

Cover empty, malformed and oversized files, cross-workspace access, missing
documents, storage errors, reload persistence and cancellation.

## 28. Unit Testing Strategy

Use isolated ports, deterministic fixtures and IndexedDB mocks; do not add
browser automation or integration suites.

## 29. Actual Unit Test Results

`VITEST_MAX_WORKERS=2 make quality` passed: 353 application unit tests, 52 mock
backend tests, 40 validation tests, 23 contract tests and 143 plugin tests.
The focused document tests cover file selection, upload retry, list retry,
search, cancellation, HTTP response validation, binary download, scoped
persistence and malformed input.

## 30. Quality Gate Results

`VITEST_MAX_WORKERS=2 make quality` passed all configured gates. Application
coverage was 92.53% statements, 92.52% lines, 95.16% functions and 85.51%
branches. Mock-backend coverage was 95.21% statements, 95.18% lines, 96.8%
functions and 89.42% branches. Contract generation and a frozen offline
dependency installation also passed. Existing multiple-TypeScript-project
and production bundle-size warnings remain.

## 31. Migration and Compatibility

Existing envelope persistence must remain untouched. The new store starts
empty and does not fabricate migrated documents.

## 32. Rollback Strategy

Revert reviewed files for this increment without disturbing the dirty worktree.

## 33. Risks and Mitigations

Browser quota and untrusted file content require explicit failure handling;
the mock store is not a production security boundary.

## 34. Known Limitations

The initial list is unpaginated. Drag-and-drop, preview, removal, replacement,
document relations, editing, versioning and the rest of the product remain
incomplete. The PDF header check is not complete format or security validation.
Mock storage is local to the browser and is not an authorization boundary.
Manual browser and assistive-technology validation have not been performed.

## 35. Implementation Deviations

The existing Nex UI package did not expose a file input, so its independent
repository gained a generic primitive and a local 0.9.4 package artifact.

## 36. Implementation Progress

2026-12-24: Inspected the canonical schema, generated contract workflow,
workspace-scoped mock storage, secondary page and applicable instructions.
Implemented the initial vertical slice and passed the full automated quality
gate. Manual accessibility and browser verification remain open.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0014 as COMPLETED. Reconciled as COMPLETED (IMP-0079): document validation, scoped persistence/download, upload and library tests verify the acceptance criteria; current complete quality gate passes.

## 37. Related Resources

[Product implementation progress](../audits/2026-12-24-consolidation-readiness/PRODUCT_IMPLEMENTATION_PROGRESS.md).

## 38. Final Outcome

Reconciled as COMPLETED (IMP-0079): document validation, scoped persistence/download, upload and library tests verify the acceptance criteria; current complete quality gate passes.
