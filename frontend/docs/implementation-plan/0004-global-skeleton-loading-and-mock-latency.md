---
id: IMP-0004
title: "Global skeleton loading and mock latency"
repository: nexsignvault/frontend
area: "loading-feedback"
type: "feature"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-24
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions:
  - "@nexsignvault/web@0.1.0"
  - "@gabrielalmeidaflores/nex-ui@0.4.0"
---

# IMP-0004 — Global skeleton loading and mock latency

## 1. Executive Summary

Adopted Nex UI's reusable skeleton compositions across predictable NexSignVault
loading surfaces and added configurable randomized delay at the mock HTTP
boundary. Mock mode defaults to inclusive 1,000–4,000 millisecond delays;
production HTTP behavior remains unchanged.

## 2. Background and Context

NexSignVault owns request state, localization, and business outcomes. Nex UI
provides generic accessible presentation primitives. Collection queries use
TanStack Query and preserve cached values while background refreshes are in
progress or fail.

## 3. Problem Statement

Several surfaces lacked predictable loading placeholders, while local mock
requests completed too quickly to make asynchronous states observable. Loading
feedback had to improve without replacing cached content or changing
production request behavior.

## 4. Motivation and Rationale

Structured placeholders reduce layout shifts and clarify pending content.
Configurable mock latency lets developers inspect asynchronous states without
changing production request behavior.

## 5. Objectives

Provide reusable skeleton compositions, use them on eligible pending surfaces,
preserve cached content during refresh, and add bounded, configurable delay to
mock list, search, and create requests.

## 6. Non-Objectives

This change does not add backend functionality, alter API response contracts,
introduce a new query for dashboard subsections, or add browser-automation
tests. Nex UI remains responsible only for generic presentation.

## 7. Requirements

Use Nex UI's public components and keep business copy in NexSignVault locales.
Show skeletons only when the current query has no data; retain cached data
during refresh and refresh failure. Restrict randomized latency to mock mode,
observe request cancellation, and disable delay in unit handlers.

## 8. Acceptance Criteria

Skeleton regions provide accessible pending feedback without making
placeholders focusable or selectable. Cached dashboard and envelope content
remains visible during refresh. Mock list, search, and create requests support
validated configurable latency, with deterministic unit tests and no delay in
production HTTP mode.

## 9. Existing Implementation Analysis

The application composes TanStack Query state and localized copy with Nex UI
primitives, as documented in
[ASYNC_FEEDBACK.md](../engineering/ASYNC_FEEDBACK.md). Dashboard metrics,
attention items, and recent envelopes share one envelope query. Global search
uses an independent query whose `AbortSignal` reaches the mock boundary.

## 10. Impact Analysis

The work affects Nex UI feedback and input/overlay components, NexSignVault
dashboard and envelope presentation, global search, mock-backend HTTP handlers,
mock configuration, unit tests, and the frontend's local Nex UI package
artifact. No server API or persisted data is changed.

## 11. Architecture and Design

Nex UI exports `SkeletonRegion`, `SkeletonText`, `SkeletonGrid`,
`SkeletonList`, and `SkeletonTable` as reusable presentation compositions.
NexSignVault selects layouts and supplies localized status text based on query
state. The mock request helper validates configuration and waits at the MSW
boundary before list, search, or create processing; its wait observes
cancellation.

## 12. Alternatives Considered

Application-owned copies of generic skeleton markup would duplicate UI
behavior, while placing business copy or request state in Nex UI would cross
the package boundary. Artificial latency in production HTTP mode would change
real request behavior, so delay is limited to mock handlers.

## 13. Technical Decisions

Use generic reusable skeleton compositions in Nex UI and keep request-state
decisions and localized labels in NexSignVault. Apply an inclusive randomized
1,000–4,000 millisecond default range only in mock mode. Unit handlers disable
the delay so tests remain deterministic.

## 14. Implementation Strategy

Add and export the Nex UI compositions, integrate them into pending
presentation states, add validated mock-only latency and cancellation
handling, add focused unit coverage, then pack the compatible Nex UI release
for the frontend and run both repositories' quality pipelines.

## 15. Atomic Commit Plan

The logical boundaries are reusable Nex UI skeletons, NexSignVault pending
surface integration, and mock-request latency. No commits were created for
this implementation; the worktree already contained broad untracked and mixed
changes, so staging or committing could have included unrelated work.

## 16. Detailed Implementation

Implemented and exported the five skeleton compositions. Select loading now
hides stale selectable options and places its status outside the listbox.
Global search, dashboard, and envelope views use structured placeholders.
Dashboard metrics, attention items, and recent rows remain visible when
cached, including during refresh failure. Mock list, search, and create
handlers use configurable randomized delay; cancellation is respected and
unit handlers explicitly disable the delay.

## 17. Affected Files and Modules

Nex UI's
[skeleton-composition.component.tsx](../../../../nex-ui/src/components/feedback/skeleton-composition.component.tsx)
and companion styles define reusable layouts; its public index exports them.
The select and command-search components consume the relevant feedback
behavior. NexSignVault dashboard, envelope, and global-search presentation
consume the public compositions. The mock-backend latency helper and envelope
HTTP handlers implement mock delay, while app configuration validates its
environment settings. Unit tests cover component behavior, cancellation,
configuration bounds, and disabled mode.

## 18. Public API and Contract Changes

Nex UI adds the five public skeleton composition exports and is released as
`@gabrielalmeidaflores/nex-ui@0.4.0`. NexSignVault consumes the packed local
artifact. No NexSignVault HTTP request or response contract changes.

## 19. Dependencies

The Nex UI package version and local tarball reference were updated to 0.4.0
in the frontend manifest and lockfile. No new runtime or test dependency was
introduced for mock latency.

## 20. Data and State Changes

No persistence, schema, or migration changes were made. Query state continues
to distinguish initial pending work from background fetching, retry, paused
connectivity, and terminal failure. Existing cached values remain displayed
while a refresh is active or has failed.

## 21. Security Considerations

Latency configuration is validated only when mock mode is active, and delay
is applied inside the development/demo MSW boundary rather than production
HTTP adapters. No credentials or sensitive request data are introduced or
logged by the delay.

## 22. Performance Considerations

Mock mode intentionally waits a randomized inclusive 1,000–4,000 milliseconds
by default to make pending states observable; the wait is configurable or
disabled. The delay is not applied in production HTTP mode. Timer values are
bounded by the platform timer limit.

## 23. Accessibility Considerations

Skeleton placeholders are non-interactive and do not enter keyboard focus.
Select loading hides stale choices and exposes status outside the listbox, so
loading feedback is not presented as an option. Search and request status
remain available to assistive technology through the existing status
semantics.

## 24. Internationalization Considerations

Business-specific loading and request status copy stays in NexSignVault's
supported locale resources. Nex UI compositions remain language-neutral and
do not embed application messages.

## 25. Theme and UI/UX Considerations

Skeleton layouts follow the consuming components' established content
structure and Nex UI styling. The change preserves cached content and empty
states rather than replacing them during background work. Browser-based
visual verification was not performed; automated validation remains
unit-test-only.

## 26. Error Handling

Invalid mock latency settings fail app configuration validation in mock mode.
Cancellation stops the pending delay and remains cancellation rather than
being converted into a timeout or user-facing API failure. Existing request
timeout and error handling remain unchanged.

## 27. Edge Cases

The configured minimum and maximum are inclusive; disabling latency skips the
wait. Canceled requests do not proceed after the delay. Unit handlers disable
latency to avoid timer-dependent test behavior. Cached content remains visible
when a refresh fails, and an empty state is not substituted for pending or
failed data.

## 28. Unit Testing Strategy

Tests cover skeleton and select loading behavior, search pending feedback,
cached-content preservation, mock latency bounds and disabled mode, and
cancellation. Timing behavior is tested with controlled timing or fake
timers. The repository's unit-test-only policy is preserved.

## 29. Actual Unit Test Results

Nex UI `pnpm quality` passed with 29 test files and 123 tests. Coverage was
93.71% statements, 93.74% lines, 91.16% functions, and 86.01% branches.
NexSignVault frontend `pnpm quality` passed with 50 test files and 309 tests;
coverage was 92.17% statements, 92.17% lines, 94.44% functions, and 85.03%
branches. Mock-backend unit tests passed 6 files and 36 tests.

## 30. Quality Gate Results

The full `pnpm quality` pipeline passed in Nex UI and in the NexSignVault
frontend after the final package update. Package consumer verification passed
for the Nex UI release. No quality suppression or coverage-threshold change
was required.

## 31. Migration and Compatibility

Consumers of Nex UI receive additive public exports in version 0.4.0.
NexSignVault's frontend manifest and lockfile now resolve its local 0.4.0
tarball. No data migration or server contract migration is required.

## 32. Rollback Strategy

The frontend can restore its prior Nex UI package reference and lockfile
entry, using the retained 0.3.3 local archive if needed. The mock latency
settings can be disabled without reverting presentation changes. Reverting
the integration does not require database or API rollback.

## 33. Risks and Mitigations

An overly broad loading state could hide useful cached information; skeletons
are therefore shown only before data exists. Mock delay could make tests
flaky; unit handlers disable it and timing tests control the scheduler. The
dashboard sections share a query, so independent settlement was not implied.

## 34. Known Limitations

The dashboard metrics, attention panel, and recent-envelope table share one
query and cannot load independently without a separate API capability. A
real-browser visual review was not performed under the unit-test-only testing
policy; responsive and visual behavior has not been independently inspected
in a browser.

## 35. Implementation Deviations

The existing shared dashboard query was retained rather than introducing
independent request state for each panel. Browser automation and visual
regression checks were not added; the work was validated using the authorized
unit-only strategy and repository quality gates.

## 36. Implementation Progress

Complete: Nex UI compositions and exports; NexSignVault loading integrations;
mock-only configurable latency and cancellation; unit coverage; Nex UI 0.4.0
package consumption; documentation and changelog; both repository quality
pipelines; and Graphify refresh in both repositories.

## 37. Related Resources

See [asynchronous interaction feedback](../engineering/ASYNC_FEEDBACK.md),
[NexSignVault IMP-0003](./0003-enforce-unit-test-only-strategy.md), and
[Nex UI IMP-0003](../../../../nex-ui/docs/implementation-plan/0003-reusable-skeleton-loading-system.md).

## 38. Final Outcome

Reusable skeleton feedback is available in Nex UI and integrated into
NexSignVault's pending states without displacing cached content. Configurable
randomized delay applies only to mock list, search, and create requests, with
cancellation support and deterministic unit tests. Both full quality
pipelines passed. No backend functionality was added; a real-browser visual
review remains unperformed.
