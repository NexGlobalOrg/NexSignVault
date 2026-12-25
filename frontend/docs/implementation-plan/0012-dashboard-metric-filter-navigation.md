---
id: IMP-0012
title: "Dashboard metric filter navigation"
repository: nexsignvault/frontend
area: "dashboard"
type: "fix"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-24
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0012 — Dashboard metric filter navigation

## 1. Executive Summary

Connect dashboard metric actions to their matching envelope list filters.

## 2. Background and Context

The dashboard displays workspace-wide summary counts returned by the envelope
list API. Existing list controls serialize their filters into API queries.

## 3. Problem Statement

All three metric cards currently open the same unfiltered envelope list.

## 4. Motivation

Users should be able to inspect the records represented by a selected metric.

## 5. Objectives

Route pending, completed and draft metrics to their respective list filters.

## 6. Non-Objectives

This increment does not implement other product modules or change contracts.

## 7. Requirements

Use existing server-side filters, preserve navigation, localization and unit-only
testing, and do not touch unrelated staged or untracked work.

## 8. Acceptance Criteria

Each metric navigates to the envelope list and applies its corresponding filter;
unit tests and applicable quality checks pass.

## 9. Existing Implementation Analysis

`DashboardIntro.tsx` sends all metric clicks to one callback. The envelope
state hook already maps in-progress, completed and draft filters to the API.

## 10. Impact Analysis

Dashboard presentation, app page composition and focused unit tests are
affected. The existing list API and package dependencies remain unchanged.

## 11. Architecture and Design

The page composition navigates first, then applies the selected existing
filter. The list state updates the server query rather than filtering locally.

## 12. Alternatives Considered

Client-side slicing would misrepresent a paginated collection; adding a new
endpoint would duplicate the existing list contract.

## 13. Technical Decisions

Reuse the current aggregate in-progress filter, which includes all lifecycle
statuses represented by the pending summary.

## 14. Implementation Strategy

Update callbacks and focused unit tests, then run lint and the quality pipeline.

## 15. Atomic Commit Plan

An atomic commit is blocked by the repository's unborn branch and preexisting
staged and untracked work; do not stage other people's files or bypass hooks.

## 16. Detailed Implementation

The three metric cards now select their matching in-progress, completed or
draft filters. The page composition navigates before applying the selection
so the navigation reset cannot overwrite it.

## 17. Affected Files and Modules

The dashboard owns metric actions; the application page owns navigation and
list-filter coordination.

## 18. Public API and Contract Changes

No API or contract change is planned for this increment.

## 19. Dependencies

No dependency changes are planned.

## 20. Data and State Changes

The existing transient filter state changes; persistence is unaffected.

## 21. Security Considerations

Queries retain the existing API and workspace boundaries.

## 22. Performance Considerations

Filtering remains server-driven. No performance benchmark is claimed.

## 23. Accessibility Considerations

Existing metric buttons and accessible labels remain unchanged.

## 24. Internationalization Considerations

Existing localized metric labels and list filters remain unchanged.

## 25. Theme and UI/UX Considerations

No visual redesign is planned; the destination now reflects the selected metric.

## 26. Error Handling

The existing list loading, error and retry behavior remains authoritative.

## 27. Edge Cases

Empty results remain valid server responses; navigation resets previous search.

## 28. Unit Testing Strategy

Test each metric's requested filter and the application coordination callback.

## 29. Actual Unit Test Results

`VITEST_MAX_WORKERS=2 pnpm exec vitest run
src/modules/dashboard/presentation/components/DashboardIntro.test.tsx
src/modules/dashboard/presentation/pages/Dashboard.test.tsx
src/app/components/AppPage.test.tsx src/app/hooks/use-app-state.test.tsx`
passed 23 tests across four files. The focused hook test verifies that the
draft selection becomes a server query after navigation resets the list.

## 30. Quality Gate Results

`VITEST_MAX_WORKERS=2 make quality` passed, including governance, lint,
formatting, type checking, architecture, duplication and dead-code checks,
contract generation, coverage and the production build. Application tests:
340 passed; coverage: 92.61% statements, 92.61% lines, 94.93% functions and
85.8% branches. Package coverage gates also passed. The build reported an
existing large-chunk warning.

## 31. Migration and Compatibility

No data migration or external package change is planned.

## 32. Rollback Strategy

Revert only this increment's changes after review, preserving the dirty workspace.

## 33. Risks and Mitigations

Navigation resets filters, so ordering of navigation and selection must be tested.

## 34. Known Limitations

The wider product implementation remains incomplete. At this increment's
delivery, dashboard attention was based on the current page; this limitation
was subsequently addressed in [IMP-0013](./0013-dashboard-workspace-attention.md).
Activity entries remain static.

## 35. Implementation Deviations

None established yet.

## 36. Implementation Progress

2026-12-24: Inspected the existing navigation and server-side list behavior.
Project skill documents were consulted; their skills were not available for
runtime activation. A general-purpose agent completed a bounded read-only
capability inventory. Focused metric, page-composition and app-state tests
passed, as did ESLint on changed source and test files.
The complete frontend quality gate passed with the results above. No manual
browser verification was performed for this increment.

## 37. Related Resources

[Contextual loading](./0011-contextual-loading-and-layout-stability.md) and
[product implementation progress](../audits/2026-12-24-consolidation-readiness/PRODUCT_IMPLEMENTATION_PROGRESS.md).

## 38. Final Outcome

The three metric actions select their existing server-side filters after
navigation. Unit and quality checks passed; the broader product remains
incomplete.
