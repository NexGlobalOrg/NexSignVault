---
id: IMP-0018
title: "Document size filter"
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

# IMP-0018 — Document size filter

## 1. Executive Summary

Allow users to filter loaded workspace documents by their exact stored size.

## 2. Background and Context

The collection already provides validated byte counts for all loaded files.

## 3. Problem Statement

The library has name search but no independent metadata filter.

## 4. Motivation

Size ranges help narrow a workspace library without changing stored files.

## 5. Objectives

Provide localized, accessible size ranges that combine with name search.

## 6. Non-Objectives

Do not introduce server pagination, additional document formats or API fields.

## 7. Requirements

Filter the complete loaded collection by byte count and preserve search.

## 8. Acceptance Criteria

Ranges have unambiguous boundaries, can be cleared, and show a matching empty
state. Changing workspaces does not apply the previous workspace's selection.

## 9. Existing Implementation Analysis

The document API returns unpaginated validated metadata with exact byte counts.

## 10. Impact Analysis

Presentation, translations and isolated component tests change.

## 11. Architecture and Design

Apply the selected size range locally after receiving the collection.

## 12. Alternatives Considered

Adding a remote filter would require a contract change without improving the
current unpaginated collection.

## 13. Technical Decisions

Use inclusive ranges through 1 MiB and 5 MiB, with a final range above 5 MiB.

## 14. Implementation Strategy

Reuse the public Nex UI select and the existing search-aware collection.

## 15. Atomic Commit Plan

Do not stage unrelated existing work in the shared repository.

## 16. Detailed Implementation

The library combines name search with a localized select for three disjoint
size ranges. Clearing the selection restores all sizes; changing workspace
remounts the collection controls with the filter cleared.

## 17. Affected Files and Modules

Document presentation, translations and unit tests.

## 18. Public API and Contract Changes

No API changes are expected.

## 19. Dependencies

Reuse the existing Nex UI package.

## 20. Data and State Changes

The selected range is transient and scoped to the current workspace.

## 21. Security Considerations

The filter consumes validated metadata and does not change file content or
provide an authorization boundary.

## 22. Performance Considerations

Filtering is linear in the already-loaded collection.

## 23. Accessibility Considerations

Use a localized select label and announce the existing empty state.

## 24. Internationalization Considerations

Localize all range labels in the supported languages.

## 25. Theme and UI/UX Considerations

Reuse the shared select and existing responsive toolbar.

## 26. Error Handling

Existing collection errors remain visible and retryable.

## 27. Edge Cases

Exercise exact boundaries, combined search and filter, and workspace changes.

## 28. Unit Testing Strategy

Test isolated collection behavior using controlled metadata and port mocks.

## 29. Actual Unit Test Results

The complete quality run passed 364 application tests, 57 mock-backend tests,
41 validation tests, 23 contract tests and 143 ESLint plugin tests.

## 30. Quality Gate Results

`VITEST_MAX_WORKERS=1 make quality` and the contract `generate:check` passed.
Application coverage was 92.79% statements, 85.77% branches, 95.35% functions
and 92.77% lines. The build retained its existing large-chunk warning.

## 31. Migration and Compatibility

Existing API responses and saved documents remain unchanged.

## 32. Rollback Strategy

Revert reviewed presentation and locale changes without modifying stored data.

## 33. Risks and Mitigations

The local filter is complete only while the API returns the full collection.

## 34. Known Limitations

Manual accessibility and responsive verification remains pending. Other
requested document filters and lifecycle actions remain unimplemented.

## 35. Implementation Deviations

None established yet.

## 36. Implementation Progress

2026-12-24: Implemented local filtering and focused unit tests.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0018 as COMPLETED. Reconciled as COMPLETED (IMP-0079): size-range validation, clearing, empty-state and workspace-reset tests verify the acceptance criteria.

## 37. Related Resources

[Document metadata](./0017-document-metadata.md).

## 38. Final Outcome

Reconciled as COMPLETED (IMP-0079): size-range validation, clearing, empty-state and workspace-reset tests verify the acceptance criteria.
