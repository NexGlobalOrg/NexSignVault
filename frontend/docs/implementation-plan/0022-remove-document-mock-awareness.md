---
id: IMP-0022
title: "Remove document mock awareness"
repository: nexsignvault/frontend
area: "documents"
type: "fix"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-26
related_implementations: ["nexsignvault/frontend:IMP-0021"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0022 — Remove document mock awareness

## 1. Executive Summary

Remove mock-backend knowledge from document presentation and make the frontend
consume the document port without mode-specific UI copy.

## 2. Background and Context

The document page receives `isMock` from `App` and conditionally renders a
localized storage warning that names the mock backend.

## 3. Problem Statement

Presentation code is coupled to infrastructure mode and exposes implementation
details through a mock-specific prop and translation key.

## 4. Motivation

Mock and production backends must satisfy the same public document port, with
identical frontend behavior.

## 5. Objectives

Remove `isMock`, `mockNotice`, mock-specific test fixtures and app-level imports
used only to pass mode awareness.

## 6. Non-Objectives

Do not remove the mock backend or its development infrastructure.

## 7. Requirements

Preserve unit-only tests and public document behavior. Keep mock setup confined
to bootstrap, composition and infrastructure boundaries.

## 8. Acceptance Criteria

Document presentation and tests contain no mock-mode prop or mock notice, and
document operations behave identically across configured backends.

## 9. Existing Implementation Analysis

`App.tsx` reads API mode, `DocumentsPageProps` owns `isMock`, and
`DocumentHeader` renders `mockNotice`.

## 10. Impact Analysis

App composition, document presentation, fixture helpers, tests and locale
resources are affected.

## 11. Architecture and Design

Keep mock selection outside document presentation. The page depends only on
`DocumentPort`, search state and workspace identity.

## 12. Alternatives Considered

Renaming the copy was rejected because it would retain mode-specific coupling.
Replacing it with a generic storage notice was also rejected because storage
security is an infrastructure concern and is not known through the port.

## 13. Technical Decisions

Delete the prop, copy and test fixture value rather than mask the mode through
generic copy.

## 14. Implementation Strategy

Create the record, patch presentation and composition, remove locale keys,
update tests and run all applicable gates.

## 15. Atomic Commit Plan

No commit is planned until repository history and shared worktree are suitable.

## 16. Detailed Implementation

In progress.

## 17. Affected Files and Modules

App composition, DocumentsPage presentation, test support and locale resources.

## 18. Public API and Contract Changes

Internal presentation props lose `isMock`; no external package API changes.

## 19. Dependencies

No dependency changes.

## 20. Data and State Changes

No data or persistence changes.

## 21. Security Considerations

No security mechanism changes; mock storage remains infrastructure-only.

## 22. Performance Considerations

None.

## 23. Accessibility Considerations

No document control semantics change.

## 24. Internationalization Considerations

Remove one English and Portuguese mock-specific key.

## 25. Theme and UI/UX Considerations

Remove the mock warning from document UI.

## 26. Error Handling

No error-state behavior changes.

## 27. Edge Cases

Mock and production document ports must pass the same empty/loading/error tests.

## 28. Unit Testing Strategy

Update focused document tests to assert mock warning removal.

## 29. Actual Unit Test Results

Five focused document presentation files passed: 22 unit tests. The full
`VITEST_MAX_WORKERS=2 make quality` pipeline passed.

## 30. Quality Gate Results

`make quality` passed with no mock-awareness references in document presentation,
tests or locale resources.

## 31. Migration and Compatibility

No migration; presentation prop is internal.

## 32. Rollback Strategy

Revert touched document presentation and locale files only.

## 33. Risks and Mitigations

Tests may encode the warning. Remove those assertions while retaining document
behavior coverage.

## 34. Known Limitations

Mock backend initialization may still exist in infrastructure bootstrap and
configuration, as intended. It is no longer part of document presentation.

## 35. Implementation Deviations

Pending.

## 36. Implementation Progress

2026-12-24: Audited and identified direct mock-awareness in document UI.
2026-12-24: Removed the `isMock` prop, `mockNotice` locales and test assertions;
22 focused document tests and the complete quality pipeline passed.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0022 as COMPLETED. Reconciled as COMPLETED (IMP-0079): grep confirms no isMock/mockNotice/simulated-API references in document module or locales; focused tests and current quality pass.

## 37. Related Resources

[DocumentsPage.tsx](../../src/modules/documents/presentation/DocumentsPage.tsx),
[App.tsx](../../src/App.tsx).

## 38. Final Outcome

Reconciled as COMPLETED (IMP-0079): grep confirms no isMock/mockNotice/simulated-API references in document module or locales; focused tests and current quality pass.
