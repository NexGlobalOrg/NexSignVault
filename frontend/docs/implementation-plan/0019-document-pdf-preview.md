---
id: IMP-0019
title: "Document PDF preview"
repository: nexsignvault/frontend
area: "documents"
type: "feature"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-26
related_implementations: ["IMP-0014", "IMP-0017"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0019 — Document PDF preview

## 1. Executive Summary

Render stored PDF content in a local document preview.

## 2. Background and Context

The document API returns original PDF bytes but the library only downloads them.

## 3. Problem Statement

Users cannot inspect a stored document before downloading it.

## 4. Motivation

Preview supports identifying the intended document without modifying it.

## 5. Objectives

Render actual PDF pages with navigation and explicit loading and failure states.

## 6. Non-Objectives

Do not implement PDF editing, signing, external links, or content extraction.

## 7. Requirements

Use the document API through its existing port and never substitute fake pages.

## 8. Acceptance Criteria

Preview the selected bytes, navigate pages, close the preview, and report
unreadable files without representing failure as success.

## 9. Existing Implementation Analysis

Document content retrieval already validates the API response media type.

## 10. Impact Analysis

Document presentation, translations, tests and frontend dependencies change.

## 11. Architecture and Design

Use a maintained PDF renderer locally; keep HTTP and storage outside the view.

## 12. Alternatives Considered

An embedded browser PDF viewer has inconsistent sandbox behavior.

## 13. Technical Decisions

Render pages to bounded canvases without enabling PDF scripting or embedding
untrusted documents as active same-origin HTML.

## 14. Implementation Strategy

ReUse the document port and an inline expandable preview that retains its toggle.

## 15. Atomic Commit Plan

Do not stage unrelated existing work in the shared repository.

## 16. Detailed Implementation

Opening a document preview retrieves its original bytes through the document
port, checks the byte count against validated metadata, and loads PDF.js on
demand. A dedicated worker renders one bounded canvas at a time; page
navigation replaces the canvas and cancellation releases pending work. The
build copies PDF.js character maps, standard fonts and WebAssembly resources.

## 17. Affected Files and Modules

Document presentation, localized copy, package manifest and unit tests.

## 18. Public API and Contract Changes

No API changes are expected.

## 19. Dependencies

Use PDF.js for PDF parsing and rendering, with a Vite plugin to serve its
support assets during development and copy them into production builds.

## 20. Data and State Changes

The preview reads stored bytes without changing the document.

## 21. Security Considerations

PDF prefix checks are preliminary and do not establish file safety. Browser
mock persistence is not secure document storage or authorization.

## 22. Performance Considerations

Render only the selected page and bound canvas dimensions.

## 23. Accessibility Considerations

Expose labelled navigation, loading and error feedback. A canvas preview alone
does not provide an accessible text representation of the document.

## 24. Internationalization Considerations

Localize preview controls and feedback in both supported languages.

## 25. Theme and UI/UX Considerations

Use shared controls and maintain a usable preview at narrow viewport widths.

## 26. Error Handling

Report transport, parsing, unsupported-password and rendering failures.

## 27. Edge Cases

Consider invalid PDFs, cancellation, rapid navigation and oversized pages.

## 28. Unit Testing Strategy

Use isolated renderer and port mocks without browser automation.

## 29. Actual Unit Test Results

Seven isolated preview tests passed, including page navigation, canvas bounds,
content mismatch, parser and rendering errors, request cancellation and
render cancellation. The complete quality run passed 371 application tests,
57 mock-backend tests, 41 validation tests, 23 contract tests and 143 ESLint
plugin tests.

## 30. Quality Gate Results

`VITEST_MAX_WORKERS=1 make quality` passed. Application coverage was 92.90%
statements, 85.80% branches, 95.33% functions and 92.94% lines. A temporary
production preview server served the application and representative CMap,
font and WebAssembly resources; it was stopped after verification.

## 31. Migration and Compatibility

Stored documents and existing API contracts remain unchanged.

## 32. Rollback Strategy

Revert reviewed preview changes and the dependency without changing stored data.

## 33. Risks and Mitigations

Untrusted PDF processing remains a risk; limit resources and keep the renderer
dependency maintained. Do not claim a complete PDF security inspection.

## 34. Known Limitations

Manual rendering, accessibility and responsive verification remain pending.
The canvas does not expose document text, and password-protected PDFs cannot
be unlocked in this preview. Rendering does not inspect PDFs for safety.

## 35. Implementation Deviations

None established yet.

## 36. Implementation Progress

2026-12-24: Implemented the preview and verified isolated behavior and the
production asset bundle.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0019 as COMPLETED. Reconciled as COMPLETED (IMP-0079): PDF preview navigation, bounds, error, cancellation and asset-bundle tests verify the acceptance criteria.

## 37. Related Resources

[Document library foundation](./0014-document-library-foundation.md).

## 38. Final Outcome

Reconciled as COMPLETED (IMP-0079): PDF preview navigation, bounds, error, cancellation and asset-bundle tests verify the acceptance criteria.
