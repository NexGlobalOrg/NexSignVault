---
id: IMP-0013
title: "Workspace-wide dashboard attention"
repository: nexsignvault/frontend
area: "dashboard"
type: "fix"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-24
related_implementations: ["IMP-0012"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0013 — Workspace-wide dashboard attention

## 1. Executive Summary

Use the existing collection API to load attention records and their total
independently of the currently displayed envelope-list page.

## 2. Background and Context

The list endpoint returns a filtered page and a filtered total for a workspace.

## 3. Problem Statement

The attention panel currently filters one page locally, so its count and empty
state can omit matching records elsewhere in the workspace.

## 4. Motivation

The dashboard must not represent a partial page as a workspace-wide result.

## 5. Objectives

Request the existing attention statuses independently and show the server's
total along with a bounded page of matching entries.

## 6. Non-Objectives

This increment does not implement activity history or new attention semantics.

## 7. Requirements

Use the canonical HTTP port, workspace cache scope, existing error recovery,
localized UI, and unit-only tests. Preserve cached content during refresh.

## 8. Acceptance Criteria

The count includes matches beyond the returned page; list controls do not
change the attention query; loading, failure, retry and empty states are honest.

## 9. Existing Implementation Analysis

The dashboard selects awaiting-signature and expiring-soon statuses from the
list page. The collection endpoint already supports repeated status filters
and returns the number of matching workspace records.

## 10. Impact Analysis

Application query composition, dashboard presentation, and their unit tests
are affected; OpenAPI, persistence and package dependencies are unchanged.

## 11. Architecture and Design

Compose a dashboard-specific filtered list query through the existing port.
Map its bounded items at the application boundary and pass its total and query
state to the attention panel.

## 12. Alternatives Considered

Filtering the current page locally cannot produce an accurate workspace total.
A new aggregate endpoint is unnecessary for the existing status semantics.

## 13. Technical Decisions

Keep attention's existing status definition and order the first page by the
same updated-at ordering used by the current list default.

## 14. Implementation Strategy

Update the query composition and panel, add focused isolated unit tests, then
run the applicable full frontend quality pipeline.

## 15. Atomic Commit Plan

The repository has no commits and contains preexisting staged and untracked
work. Do not stage unrelated files or bypass hooks.

## 16. Detailed Implementation

The overview now requests a bounded page using the existing awaiting-signature
and expiring-soon status filters. The panel displays the filtered server total,
not the number of loaded entries. Its request has independent loading, error,
retry and workspace-scoped cache state.

## 17. Affected Files and Modules

The application composes queries; the dashboard owns the attention display.

## 18. Public API and Contract Changes

No HTTP contract changes are planned.

## 19. Dependencies

No dependency changes are planned.

## 20. Data and State Changes

An independent cache entry holds the attention query; persistence is unchanged.

## 21. Security Considerations

The query uses the existing workspace-scoped HTTP adapter and cache key.

## 22. Performance Considerations

The overview makes one additional bounded collection request; no benchmark
is claimed.

## 23. Accessibility Considerations

Preserve the localized loading region and retry feedback.

## 24. Internationalization Considerations

Reuse existing localized statuses and error messages.

## 25. Theme and UI/UX Considerations

Retain the existing attention panel presentation and interaction.

## 26. Error Handling

An attention-query failure must be surfaced with the existing retry control.

## 27. Edge Cases

Cover empty results, totals larger than one page, failed requests, cached
refreshes, workspace changes, and independent list filtering.

## 28. Unit Testing Strategy

Test query criteria and enablement, presentation of a total larger than the
returned items, and loading/error behavior without browser automation.

## 29. Actual Unit Test Results

The focused Vitest command covering application composition, the dashboard,
and both query hooks passed 20 tests across five files. It includes a filtered
total larger than one page, inactive-query enablement, workspace cache changes,
and attention-query failure and retry.

## 30. Quality Gate Results

`VITEST_MAX_WORKERS=2 make quality` passed from the monorepo root, including
governance, lint, formatting, type checking, architecture, duplication,
dead-code checks, generated contracts, package coverage, and the web build.
The application passed 344 unit tests with 92.63% statements, 92.63% lines,
94.94% functions, and 85.79% branches. Existing multiple-TypeScript-project
and large-bundle warnings remain.

## 31. Migration and Compatibility

No data migration or external API change is planned.

## 32. Rollback Strategy

Revert only this increment's reviewed changes, preserving preexisting work.

## 33. Risks and Mitigations

Two concurrent requests can fail independently, so each needs its own
observable failure and retry state.

## 34. Known Limitations

Activity is still demonstration data and other requested product modules are
not implemented.

## 35. Implementation Deviations

The attention query uses the existing filtered list operation rather than a new
aggregate endpoint; its existing total already covers all matching records.

## 36. Implementation Progress

2026-12-24: Inspected list-query, cache-invalidation, dashboard and error
feedback behavior before implementation. Focused tests and the complete
frontend quality pipeline passed. No manual browser review was performed.

## 37. Related Resources

[Dashboard metric navigation](./0012-dashboard-metric-filter-navigation.md).

## 38. Final Outcome

The dashboard attention count and rows now come from an independent
workspace-scoped query, with separate error and retry handling. The larger
product remains incomplete and its overall readiness is NOT_READY.
