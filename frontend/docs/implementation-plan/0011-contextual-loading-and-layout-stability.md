---
id: IMP-0011
title: "Contextual loading and layout stability"
repository: nexsignvault/frontend
area: "frontend-experience"
type: "fix"
status: IN_PROGRESS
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

# IMP-0011 — Contextual loading and layout stability

## 1. Executive Summary

Replace redundant global collection-loading feedback with contextual states and
investigate layout stability across the frontend and its independent UI package.

## 2. Background and Context

The application uses a workspace-scoped TanStack Query and consumes Nex UI
through an unpublished local package. Structured skeletons already exist.

## 3. Problem Statement

The application renders a global `EnvelopeQueryStatus` for ordinary initial
and background collection fetches while affected content renders its own
loading UI. The banner changes page geometry. The attention count also renders
zero before the collection is known.

## 4. Motivation

Duplicate indicators add visual noise and insert an avoidable element above
the dashboard; unknown counts must not be presented as confirmed zeros.

## 5. Objectives

Review asynchronous states, remove duplicate feedback, preserve safe cached
content and accessibility, and validate layout, motion, and quality gates.

## 6. Non-Objectives

New product functionality, backend changes, publishing, committing, and
automated browser or visual-regression suites are excluded.

## 7. Requirements

Preserve workspace isolation, localized errors, unit-only tests, public Nex UI
boundaries, motion preferences, and all existing quality thresholds.

## 8. Acceptance Criteria

Contextual loading and errors, safe cached-data behavior, stable geometry,
accessible motion, complete review, applicable quality gates, and manual
visual evidence must meet the request. The complete matrix remains open.

## 9. Existing Implementation Analysis

`src/App.tsx` renders `EnvelopeQueryStatus` above every page; the component
emits a `LoadingState` for initial and background fetching.
`DashboardAttentionPanel` renders `urgent.length` even before data arrives.
The list query distinguishes pending, fetching, pause, failure, and data.

## 10. Impact Analysis

The app shell, dashboard, envelope collection, localized feedback, and
isolated component tests are affected. UI package changes require separate
traceability and package synchronization if proven necessary.

## 11. Architecture and Design

The app renders connectivity or error feedback only for sections using the
envelope collection. Individual regions own ordinary pending feedback.
Pagination reserves a decorative area until validated query data exists.

## 12. Alternatives Considered

CSS-hiding the global banner would retain an obsolete duplicate announcement.
Keeping previous-key rows risks presenting them under the wrong filter or page.

## 13. Technical Decisions

Paused queries use text rather than a spinner. Error retry retains its
accessible name and uses the existing busy button. A query with no data
receives placeholders, not invented totals or actionable pagination.

## 14. Implementation Strategy

Inventory state ownership, correct confirmed issues, add focused unit tests,
run quality gates, inspect real rendering, and document unverified cases.

## 15. Atomic Commit Plan

No commit is planned: the NexSignVault repository has no committed baseline
and contains preexisting untracked work.

## 16. Detailed Implementation

Removed ordinary global loading and refresh feedback, kept localized
connectivity/error handling, scoped exceptional feedback to affected pages,
rendered attention-count placeholders, and reserved an inert pagination area.
Matched metric, attention-list, and table placeholder heights to the current
loaded geometry using font-relative and control-token dimensions. Nex UI's
skeleton region now contains positioned accessible headings. The coordinated
unpublished 0.8.7 package preserves the real table headers during loading
and optionally reveals newly mounted table rows using shared motion tokens.
Unsettled listing searches hide old results, and subsequent requests reserve
the last known row count without retaining record data.
The pagination region remains mounted while its controls are replaced. If a
removed control held focus, focus moves to the labelled region; controls
outside pagination are not affected.
The create form also guards submission events synchronously: a disabled submit
button alone did not prevent repeated form-level submissions.
During listing searches, result-region loading suppresses the redundant
search-input status; background searches with cached rows retain the input
indicator.

## 17. Affected Files and Modules

`src/App.tsx` and `src/app/components/EnvelopeQueryStatus.tsx` own feedback
scope; the dashboard attention component owns its count; the envelope page
and `src/styles.css` own pagination placeholders. Related component tests,
the async policy, inventory, root instructions, and motion skill were updated.

## 18. Public API and Contract Changes

No public API contract changed. The local Nex UI package version changed.

## 19. Dependencies

The local Nex UI artifact and lockfile advanced to 0.9.3. No package was
published.

## 20. Data and State Changes

No persistence or migration changed. Query keys and cached-data ownership are
unchanged; only presentation of their state changed.

## 21. Security Considerations

The changes do not introduce new network or storage boundaries. Error codes
remain localized without displaying server diagnostics.

## 22. Performance Considerations

No performance benchmark has been performed. No artificial request delay was
added; manual preview used the existing mock-only latency configuration.

## 23. Accessibility Considerations

Pagination placeholders are hidden from assistive technology and contain no
controls. Contextual skeleton regions retain their busy announcements; retry
retains its accessible name and disabled state while fetching.

## 24. Internationalization Considerations

Existing localized connectivity, error, and retry strings remain in use.

## 25. Theme and UI/UX Considerations

Placeholders use existing semantic tokens and Nex UI skeletons. Real geometry,
all themes, responsive breakpoints, and motion preferences are not fully verified.

## 26. Error Handling

Paused and failed collection requests remain visible on relevant sections.
The retry action stays in the error surface during a fetch.

## 27. Edge Cases

Unknown attention counts display skeletons while pending and an unavailable
marker after failure. The true count, including zero, is shown with data.

## 28. Unit Testing Strategy

Isolated component tests cover ordinary fetching, pause, error and retry,
unknown counts, search debounce, out-of-order search responses, row estimates,
retained sort focus, non-interactive pending pagination, and focus transfer
from page and page-size controls. Form tests cover repeated submit events
during validation and pending requests, followed by a retry. No browser suite
added.

## 29. Actual Unit Test Results

`pnpm exec vitest run src/app/components/EnvelopeQueryStatus.test.tsx
src/modules/dashboard/presentation/pages/Dashboard.test.tsx
src/modules/envelopes/presentation/pages/EnvelopePage.test.tsx
src/App.test.tsx` passed 16 tests. The final complete frontend gate passed
321 application tests before the latest changes, plus package and governance
suites. After the geometry
change, the focused suite including `DashboardIntro.test.tsx` passed 22 tests.
The later complete run passed 323 application tests and the package suites.
After the out-of-order response test was added, the complete gate passed
324 application tests and all package suites with test concurrency bounded.
After the pagination focus changes, the same complete gate passed 327
application tests and all package suites. It passed again after adoption of
Nex UI 0.8.7 and the form submission guard. The latest run passed 328
application tests after the duplicate search announcement fix.

## 30. Quality Gate Results

`make quality` passed after the 0.8.6 package and listing changes. Two later
default-concurrency runs timed out in the ESLint configuration unit test;
that test passed in isolation. `VITEST_MAX_WORKERS=2 make quality` then
passed with exit code 0, including the out-of-order response test and all
coverage thresholds. Lower concurrency is a validation environment choice,
not a committed change or proof of the timeout's root cause. The run included ESLint,
Stylelint, TypeScript, formatting, architecture, Knip, coverage, and build.
Application coverage: 92.43% statements, 92.43% lines, 94.67% functions,
85.50% branches after the search announcement fix. Existing multiple-project resolver
and production chunk-size warnings remain. Nex UI `VITEST_MAX_WORKERS=2 pnpm
quality` passed for 0.8.7, including 166 unit tests, package verification, and
isolated consumer validation; coverage was 93.56% statements, 93.66% lines,
90.65% functions, and 87.02% branches.

## 31. Migration and Compatibility

The previous Nex UI archives remain unchanged. Nex UI 0.9.3 was built,
verified in its isolated consumer, packed locally, and installed through the
existing alias; no public package was published.

## 32. Rollback Strategy

Revert only changes attributable to this record after review; preserve the
preexisting untracked workspace and prior audit work.

## 33. Risks and Mitigations

Initial loading uses four estimated rows, and subsequent loading uses the
latest known nonempty row count capped by the requested page size. Counts can
legitimately change between queries, so pagination can still move when results
arrive; do not treat an estimate as a guaranteed total.

## 34. Known Limitations

The visual and accessibility matrix, complete operation/race review,
non-table loading-to-content transitions, and full layout fidelity remain
unverified.
Pending pagination replaces its controls with inert placeholders; focus moves
to the pagination group rather than retaining the original control. The ESLint
configuration test's intermittent default-concurrency timeout remains unexplained.
Runtime workspace switching was not found in the inspected implementation.

## 35. Implementation Deviations

The requested global refactor is not complete. The current record remains
in progress rather than claiming that unit tests establish layout stability.

## 36. Implementation Progress

Initial Graphify and source inspection identified the duplicated global
loading state and premature attention count. Project skill documents for
architecture, source documentation, motion, audit, and traceability were
consulted; none were exposed by the runtime skill catalog for activation.
Manual local preview observed initial skeletons followed by loaded dashboard
content, and page two returned its expected range. Before geometry correction
at 771×670, the recent and attention panels grew and the activity panel moved
74px. After the initial geometry correction, their bounding rectangles matched
between pending and populated states at 771×670 and 1024×768 with the demo
data. At 320×640, the same sampled rectangles also matched after the final
attention-row adjustment. A visually hidden table heading initially escaped
the scrolling region, increasing the 320px document width to 395px during
loading. With the Nex UI 0.8.5 fix, the document width measured 320px in both
states while the table retained its own horizontal scroll. Graphify structural
refresh was run in both repositories;
semantic re-extraction and community relabeling were not performed.
At 1024px, a sort change with 25 rows preserved the table height (1,760px),
pagination top (2,049.24px), and focus on the same sort button while old row
actions were replaced by 25 inert rows. This is one sampled data configuration,
not proof for every viewport, empty result, filter, or pagination transition.
In a manual keyboard check with 30 mock records and five seconds of mock
latency, requesting page two moved focus to the pagination group during
loading and retained it after the five-row result appeared. No stale range or
controls were exposed during the request.
With Nex UI 0.8.7 at 320×640, document width remained 320px and the sampled
recent and attention panel rectangles matched during and after loading.
Computed table reveal duration was 180ms in standard mode and its animation
was absent with system reduced motion. That earlier check did not establish
that normal-motion keyframes existed. A later Nex UI review found and fixed
the missing keyframes; the original observation is not proof of an active fade.
A direct disabled-motion CSS-scope simulation is not an end-to-end
verification of a product setting.
At 320px, the listing document measured 320px while its table retained
horizontal scrolling in both pending and loaded states. One mobile search
inspection exposed duplicate input and table statuses. After correction, the
mobile accessibility tree showed one loading status, retained input focus,
and no old rows; the empty result retained focus and had no busy region.
Actual screen-reader announcement timing remains unverified.
Nex UI 0.8.9 moves table, skeleton and multi-select status nodes outside their
respective busy regions, and removes busy state from standalone status
messages. Unit tests verify the structure without claiming real screen-reader
behavior. The package was built locally and was not published.
The create dialog prevents dismissal by its controls, Escape, or backdrop
while validation or creation is in flight, avoiding lost failure feedback.
After a failure it can be dismissed or retried; unit tests cover both paths.
At 320×640 with Nex UI 0.8.9, a manual dashboard sample measured a 320px
document during and after loading. Both displayed loading statuses were outside
busy ancestors; this does not verify screen-reader announcement timing.
In a 320px global-search sample, the input retained focus, the loading status
was outside the busy region, and changing a populated search to an unmatched
term removed old options immediately before showing the empty result.
With `VITEST_MAX_WORKERS=2`, the NexSignVault quality gate passed with 329 app
tests and coverage of 92.51% statements, 92.51% lines, 94.83% functions and
85.58% branches. The Nex UI gate passed on the same source with 167 tests and
coverage of 93.56% statements, 93.66% lines, 90.65% functions and 87.14%
branches; its final 0.8.9 package and isolated consumer were also verified.
Both Graphify code graphs were refreshed locally; non-code node identities and
the pre-existing dated NexSignVault backup were preserved. Semantic extraction
and assistive-technology testing were not performed.
Nex UI 0.9.0 adds explicit pending search retry feedback. The application
retains collection and search errors for their original query key during
explicit retry; changing the search or workspace does not inherit that error.
Focused unit tests cover pending feedback, success, and a late prior response.
A manual search against a browser-blocked local port retained its alert and
disabled retry action with a localized status. This does not establish HTTP
error handling or actual recovery.
In a separate manual inspection, a temporary loopback HTTP fixture returned
contract-shaped 403 errors and then valid empty 200 responses. Both the
collection and global-search retry recovered to their empty states. A later
visibility-triggered collection refresh kept the empty state visible during
the delayed request; fixture logs confirmed the 200 response. Because the
integrated browser reported the page as hidden, its visibility state was
overridden for this inspection; it is not evidence of real tab-focus behavior.
Another delayed loopback refresh at 1024×768 preserved one populated row and
the current pagination. The table remained 104px high at top 287.15px, and
the pagination remained 47px high at top 391.15px before, during, and after
the request. Its query was marked busy only while the fixture request was
pending; visibility was again simulated.
In the same unavailable-endpoint setup, submitting a draft left the dialog
open with its entered values and a localized connection error. The browser
blocked the request before reaching a server; no draft was created.
In an isolated mock workspace, a delayed successful submission retained its
values and showed a localized status while submit, cancel, and close were
disabled. On success the dialog closed, focus returned to the new-envelope
button, and the new row and success toast appeared. The isolated workspace
record was removed afterwards. This does not verify a real HTTP server.
Opening the creation dialog in the development preview initially triggered a
required-field alert before user interaction. React Strict Mode replayed the
focus effect, and its cleanup restored the trigger, blurring the input.
Focus management now retains the original trigger through effect
reinitialization and restores it on dismissal or deactivation. Unit tests cover
Strict Mode, real blur validation, dismissal, and a mounted dialog being
disabled. A manual preview confirmed an initially focused field without an
alert and focus restoration after cancellation. Pointer dismissal now avoids
an unnecessary blur and validation alert during the exit transition; keyboard
focus and validation on an actual field blur remain unchanged. Unit tests cover
both dismissal buttons and backdrop behavior, and a manual cancel sample showed
no alert during exit. Actual screen-reader announcement behavior is unverified.
After the retry changes, `VITEST_MAX_WORKERS=2 make quality` passed with 333
application tests and 92.56% statements, 92.56% lines, 94.88% functions,
and 85.69% branches. The package coverage suites also passed. The same
command passed again after adopting Nex UI 0.9.1 with the same application
test and coverage results.
After the initial dialog-focus correction, `VITEST_MAX_WORKERS=2 make quality`
passed again: 336 application tests, with 92.59% statements and lines,
94.90% functions, and 85.80% branches. All package coverage suites, lint,
type checking, governance, architecture, formatting, and build gates passed.
After pointer-dismissal fixes and adoption of Nex UI 0.9.2, the same command
passed with 338 application tests and coverage of 92.60% statements and
lines, 94.91% functions, and 85.80% branches. All package coverage and other
quality gates passed. The existing multiple-project resolver and production
chunk-size warnings remain.
The latest local structural Graphify updates produced 2,959 nodes and 5,512
edges for NexSignVault and 1,592 nodes and 2,472 edges for Nex UI; all 995
and 864 previously existing non-code node IDs were preserved, respectively.
The preexisting dated NexSignVault snapshot was restored and compared.
The Nex UI 0.9.1 update adds visible, decorative trigger spinners for Select
and MultiSelect during option loading. Its full quality gate passed 169 unit
tests with coverage of 93.57% statements, 93.67% lines, 90.68% functions, and
87.22% branches. The package and isolated consumer were validated, then the
artifact was installed locally with a frozen offline lockfile; it was not
published.
Nex UI 0.9.2 corrects the table reveal's keyframe scope and explicitly
disables that animation for the system reduced-motion preference. The
gallery showed a running 180ms animation in normal motion and no animation
in sampled reduced and disabled modes. Its full quality gate passed 171 unit
tests with 93.57% statements, 93.67% lines, 90.68% functions, and 87.22%
branches. The verified unpublished artifact was installed offline using a
frozen lockfile.
Nex UI 0.9.3 shares that reveal with dashboard metrics, attention content,
and the dashboard and envelope listing empty states.
A manual sample observed a running 180ms metric animation in normal motion
and no animation under emulated system-reduced motion.
An empty response moved the activity panel by 82px at 1024px. The recent
panel now reserves space for its four placeholder rows and table heading; the
attention panel reserves space for three rows and empty-state copy. These
minimums grow with content and must be maintained alongside the dashboard
display limits and row dimensions. At 320px, 768px and 1024px, sampled
empty-response panel rectangles and the activity panel position matched
before and after loading. The metric card also retained its rectangle, although
the intrinsic width of the value changed from 40px to approximately 32px.
After the empty-state and geometry changes, `VITEST_MAX_WORKERS=2 make quality`
passed with exit code 0: 338 application tests and coverage of 92.60%
statements, 92.60% lines, 94.91% functions, and 85.80% branches. The contract,
validation, mock backend, and ESLint plugin coverage suites passed with 23,
31, 42, and 143 tests respectively. ESLint, Stylelint, TypeScript, formatting,
governance, architecture, Knip, and production build also passed. The
multiple-project resolver and production chunk-size warnings remain.
The final local structural Graphify refresh preserved all 995 and 864 prior
non-code node IDs in NexSignVault and Nex UI, respectively; the dated
NexSignVault snapshot was restored and compared. Semantic re-extraction was
not performed.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0011 as IN_PROGRESS. Reconciled as IN_PROGRESS (IMP-0079): contextual loading fixes and tests exist, but the original complete layout/motion/manual visual acceptance matrix remains open.

## 37. Related Resources

[Async feedback](../engineering/ASYNC_FEEDBACK.md) and
[loading inventory](../audits/2026-12-24-consolidation-readiness/LOADING_EXPERIENCE_INVENTORY.md)
record the policy and reviewed flows.

## 38. Final Outcome

Reconciled as IN_PROGRESS (IMP-0079): contextual loading fixes and tests exist, but the original complete layout/motion/manual visual acceptance matrix remains open.
