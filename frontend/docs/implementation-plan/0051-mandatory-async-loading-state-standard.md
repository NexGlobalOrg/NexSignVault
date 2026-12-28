---
id: IMP-0051
title: "Mandatory asynchronous loading-state standard"
repository: nexsignvault/frontend
area: "loading-feedback"
type: "feature"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["IMP-0004", "IMP-0011", "IMP-0049", "IMP-0050"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0051 — Mandatory asynchronous loading-state standard

## 1. Executive Summary

Establish one mandatory asynchronous loading-state standard across the
NexSignVault frontend and close the remaining gaps found by a full-operation
audit. Every asynchronous API read and mutation must expose feedback derived
from actual pending request state, reuse public Nex UI feedback primitives,
preserve cached rows and user controls during background revalidation, prevent
duplicate submissions, and distinguish loading, success, empty, and error
states. Document the rule in canonical engineering guidance, AGENTS files, and
skills; add enforceable source validation against simulated delay patterns; and
cover the corrected behaviors with focused unit tests.

## 2. Background and Context

Loading behavior is composed from TanStack Query state, application request
state, and public `@nex-ui/react` skeletons, buttons, spinners, dialogs,
`AsyncSelect`, `CommandSearch`, and table loading primitives. Existing guidance
in `docs/engineering/ASYNC_FEEDBACK.md`, the visual-quality skill, and AGENTS
files describes many behaviors, but it is distributed across documents and
several concrete surfaces still omit or misreport loading state.

## 3. Problem Statement

The audit found inconsistent loading coverage: the document table does not
receive `isFetching` during background revalidation; document, contact, and
template search inputs always report `isPending={false}`; the document list
error retry action does not show pending state or guard duplicate retries; the
dashboard activity panel can display a loading skeleton after an error because
it treats missing data as loading, and dashboard background refresh state is
not propagated to the recent table or attention panel; the profile session
retry action has no pending state. Guidance also lacks a single mandatory
checklist and no automated check rejects timer-based simulated request delays.

## 4. Motivation

Loading feedback must prove that the interface is waiting on the real request,
never fabricate progress or hide failures behind skeletons. Consistent
skeletons, button indicators, duplicate guards, and cached-content preservation
reduce confusion, layout shifts, flicker, and duplicate mutations across
collections, forms, dialogs, dashboards, cards, tables, and selects.

## 5. Objectives

- Define a mandatory loading-state standard covering initial reads, collection
  revalidation, mutations, buttons, duplicate prevention, dialogs, forms,
  dashboards, cards, tables, searchable selects, and dropdowns.
- Require all loading indicators to derive from actual pending API/query state
  and prohibit artificial frontend delays.
- Preserve existing filters, search, sorting, pagination, cached rows, counts,
  and interaction context during background revalidation.
- Require Nex UI skeletons, buttons, spinners, table loading, `AsyncSelect`, and
  `CommandSearch` feedback instead of isolated custom indicators.
- Correct every audit finding in documents, contacts, templates, dashboard, and
  profile session retry surfaces.
- Add automated source validation that rejects timer-based Promise delay
  fabrication in frontend source, plus focused unit tests for corrected states.
- Document the standard in canonical engineering docs, root/frontend/module
  AGENTS files, and relevant skills, and record validation evidence.

## 6. Non-Objectives

- No HTTP contract, mock backend protocol, persistence, or production adapter
  behavior change.
- No new visual language, component library, theme token, or page layout.
- No browser/E2E/visual-regression automation.
- Do not replace cached content with skeletons during background refresh.
- Do not add artificial delay or progress simulation to any frontend path.

## 7. Requirements

- Every asynchronous API operation exposes feedback throughout its actual
  pending lifecycle using actual query/mutation/form/component state.
- Initial reads and new query keys show contextual skeletons matching loaded
  geometry; background revalidation preserves cached rows and exposes busy
  state and progress where technically available.
- Async buttons show loading indicators and prevent duplicate activation;
  forms/actions keep synchronous guards and release them after settlement.
- Dropdowns, searchable selects, dialogs, forms, dashboards, cards, tables,
  alerts, and retry actions use appropriate Nex UI loading feedback.
- Background revalidation must not reset filters, search, sort, page size, or
  other user controls, and must not shift layout or flicker.
- All loading colors/motion use semantic tokens, work in light/dark/system
  themes, respect reduced motion, and remain accessible via busy/status/alert
  semantics.
- No fabricated loading state or frontend timer may simulate request
  completion; real API promises drive transitions.
- Automated validation and focused unit tests prove corrected behavior.

## 8. Acceptance Criteria

1. Canonical async feedback guidance contains a single mandatory loading-state
   standard and AGENTS/skills reference it consistently.
2. Document table exposes background revalidation `isFetching`/`aria-busy`
   while retaining cached rows; document list retry shows pending state and
   blocks duplicates with localized copy.
3. Document, contact, and template search controls show pending feedback from
   actual collection fetching while preserving current search and controls.
4. Dashboard metrics, recent table, and attention panel receive background
   fetch state without replacing cached values; the activity panel never shows
   a loading skeleton for a failed or settled unavailable request.
5. Profile session retry shows actual pending loading state and prevents
   duplicate retries; existing language preference pending behavior remains.
6. Automated ESLint rule rejects timer-in-Promise simulated async delay in
   frontend source with RuleTester coverage and zero-warning integration.
7. Focused unit tests cover initial skeleton, background busy, search pending,
   error retry loading, dashboard loading/error separation, profile retry
   pending, and no duplicate activation.
8. Focused tests, typecheck, lint, docs checks, architecture checks,
   implementation validation, and applicable quality commands are executed and
   exact results/blockers recorded in the record and changelog.

## 9. Existing Implementation Analysis

- Envelope, contact, template, and document collections use `DataTable` loading
  skeletons for initial requests and `isFetching` for background refresh, but
  `DocumentTable` does not receive `isFetching`.
- `ContactFilters`, `TemplateCollection`, and `DocumentCollectionToolbar` hardcode
  `SearchInput isPending={false}`.
- `DocumentFeedback` renders an unguarded retry `Button` without loading state.
- Dashboard `ActivityPanel` computes `shouldShowLoading = isEnvelopeDataLoading
|| !hasEnvelopeData`, which shows a skeleton for error/no-data states;
  dashboard refresh state is not passed to recent table, metrics, or attention.
- `ProfilePopover` renders a session retry button without pending/disabled state
  even though `useCurrentSessionQuery` exposes `isSessionPending`.
- Create/edit dialogs, row actions, upload, rename, delete confirmation, PDF
  preview, global search, recipient `AsyncSelect`, envelope query status, and
  profile language actions already use Nex UI loading/guard primitives.
- Production source timers are limited to search debounce, toast dismissal,
  download URL cleanup, and initialization timeout; no request-completion fake
  delays were found.

## 10. Impact Analysis

- Loading presentation and prop wiring in documents, contacts, templates,
  dashboard, app page/overlay/shell composition, and profile menu.
- Unit tests and test support for affected components/pages.
- Canonical docs, AGENTS files, skills, custom ESLint rule/config/tests, and
  traceability record/changelog.
- No API, data, dependency, or routing contract changes.

## 11. Architecture and Design

Retain application and feature ownership. Query state stays in hooks and is
passed through explicit props to presentation components. Presentation uses
public Nex UI components; `DataTable` receives `loading` for initial skeleton
and `isFetching` for cached-row busy state. Search controls receive a derived
search-pending boolean from actual collection query fetch state and nonempty
search text. Dashboard receives both initial-loading and background-fetching
flags; panels keep cached content and set busy semantics while refreshing; the
activity panel shows skeletons only when loading without data. Profile session
retry receives `isSessionPending` through existing composition props and uses
Button loading. A new custom ESLint rule detects timer-based Promise delay
fabrication in frontend source and is covered by RuleTester.

## 12. Alternatives Considered

- Add loading flags ad hoc inside each page without a documented rule: rejected
  because inconsistencies already recur and future features would drift.
- Show skeletons in place of cached rows during every refetch: rejected because
  it breaks context, causes flicker, and violates background-refresh policy.
- Fake progress with timers: rejected by requirement and existing mock
  latency boundary.
- Modify Nex UI vendor package for extra refresh indicators: rejected because
  existing public primitives and `aria-busy`/loading props are sufficient and
  no Nex UI change is required.

## 13. Technical Decisions

- Initial/new-key unavailable data uses structured Nex UI skeletons; cached
  data during revalidation remains visible with busy state/aria-busy.
- Search pending state requires nonempty search text and active fetching after
  initial loading so unrelated filter loads do not imply search work.
- Dashboard activity panel skeleton requires first-load pending and missing
  data; error states rely on explicit page-level error status rather than a
  false skeleton or empty state.
- Profile session retry uses Button loading from `isSessionPending`.
- Automated validation is a project-owned ESLint rule for timer-in-Promise
  simulated delays, scoped to frontend source and excluding tests; existing
  legitimate debounce/toast/URL-cleanup/timeout timers remain allowed.

## 14. Implementation Strategy

1. Create and validate this record and planned changelog entry.
2. Update canonical async-feedback guidance, AGENTS files, and skills with the
   mandatory loading-state standard.
3. Correct document, contact, template, dashboard, app composition, profile,
   and retry loading states with focused props and derivations.
4. Add the custom ESLint rule, RuleTester coverage, plugin export, and lint
   configuration integration.
5. Add/update focused unit tests for all corrected states and guards.
6. Run focused tests, typecheck, lint/docs/implementation validation, and
   quality where feasible; record exact evidence and finalize the record.
7. Perform visual inspection if browser tooling is available; otherwise record
   the mandated visual-gate limitation honestly.

## 15. Atomic Commit Plan

- Canonical loading-state standard and AGENTS/skills updates.
- Document/contact/template search and document revalidation/retry fixes.
- Dashboard and profile pending-state fixes.
- ESLint rule/config/tests plus behavioral unit tests.
- Record/changelog finalization.

Runtime prohibits Git staging/commits; leave all changes unstaged.

## 16. Detailed Implementation

Implementation has not started. Verified behavior, exact defects corrected, and
validation results will be recorded after execution.

## 17. Affected Files and Modules

- `frontend/docs/engineering/ASYNC_FEEDBACK.md`, `frontend/AGENTS.md`, root
  `AGENTS.md`, `frontend/docs/AGENTS.md`, module `AGENTS.md` files.
- Skills: `frontend-architecture`, `visual-quality`, `product-completeness`,
  `motion-system`, `mock-backend`, `quality-gate-integrity` as applicable.
- Documents: `DocumentsPage.tsx`, `DocumentResults.tsx`, `DocumentTable.tsx`,
  `DocumentCollectionToolbar.tsx` and tests.
- Contacts: `ContactsPage.tsx` and tests/support.
- Templates: `template-page-parts.tsx` and tests/support.
- Dashboard/App: `Dashboard.tsx`, `DashboardIntro.tsx`,
  `DashboardAttentionPanel.tsx`, `use-dashboard-attention.ts`, `App.tsx`,
  `AppPage.tsx` and tests.
- Profile: `ProfilePopover.tsx`, `AppMenuPopovers.tsx`,
  `AppOverlayLayers.tsx`, `AppShellRegions.tsx` and tests.
- ESLint plugin: `rules/no-simulated-async-delay.ts`, index export, test, and
  shared application config.
- Implementation record and CHANGELOG.

## 18. Public API and Contract Changes

No HTTP/API contract changes. Internal React component prop additions expose
existing query fetch/pending state to presentation (`isFetching`,
`isSearchPending`, `isEnvelopeDataFetching`, `isSessionPending`). Custom ESLint
plugin gains one rule export.

## 19. Dependencies

No new runtime dependency. Existing ESLint plugin infrastructure and
`@typescript-eslint/utils` are reused.

## 20. Data and State Changes

No persistence or server-state shape changes. Presentation props carry actual
query/mutation/request state; existing cached rows and controls remain intact.

## 21. Security Considerations

No new trust boundary or sensitive data. Loading/error states continue to use
localized stable messages without exposing server diagnostics. ESLint rule
prevents one class of fabricated async behavior in production source.

## 22. Performance Considerations

Loading changes add no timers, polling, or extra requests. Skeletons already
exist; busy state uses existing `aria-busy`/props. Search pending derivation is
constant-time. ESLint rule is static analysis only.

## 23. Accessibility Considerations

Initial skeletons keep localized accessible names and inert placeholders;
background refresh retains focusable content while marking busy regions; async
buttons expose loading labels/status without changing their accessible names;
error retries disable while pending; reduced-motion and theme behavior remain
owned by Nex UI primitives.

## 24. Internationalization Considerations

New document retry pending copy is added to both supported locales. Existing
localized loading/error/search labels are reused; no raw user-facing strings
are introduced.

## 25. Theme and UI/UX Considerations

No new visual language. Loading states reuse Nex UI components and existing
layout slots; skeletons preserve loaded geometry; cached content stays visible
during refresh; transitions rely on existing motion/token behavior. Visual
inspections are recorded if browser tooling is available; otherwise the record
states the mandated visual-gate limitation.

## 26. Error Handling

Loading ends when real promises settle (success or failure). Errors remain
visible with their retry actions; retries derive loading from the query's
actual fetching/pending state and reject duplicate activation. Error states do
not render loading skeletons or empty-state copy without validated data.

## 27. Edge Cases

- New query keys with no cached data show skeletons; cached-key refresh keeps
  rows and exposes busy state.
- Search pending is false when search is blank or initial load is already
  covered by the table skeleton.
- Dashboard error without cached data shows no activity skeleton or empty
  message; cached data remains visible during refresh/failure.
- Profile retry button stays disabled/loading until the session request
  settles, then returns to normal or error state.
- Reduced motion/theme tokens remain honored by Nex UI components.

## 28. Unit Testing Strategy

Add focused tests for: document background refresh busy state and cached row
preservation; document retry loading and duplicate prevention; document,
contact, and template search pending indicators; dashboard background fetch
state propagation and activity error/loading separation; profile session retry
pending/disable behavior; RuleTester valid/invalid cases for the simulated
delay rule; and existing loading/duplicate tests for forms/actions remain
green. Preserve unit-only testing policy.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution, including visual gate status.

## 31. Migration and Compatibility

Internal presentation prop additions are type-checked at call sites; existing
component consumers that do not need new state remain compatible where props
are optional in test-facing boundaries or are updated with defaults. No
persisted data or API compatibility impact.

## 32. Rollback Strategy

Revert presentation prop and state wiring, restore previous search/dashboard/
profile behavior, remove the ESLint rule/config/test, revert docs/AGENTS/skills
and record/changelog. No data migration needed.

## 33. Risks and Mitigations

- Risk of over-showing skeleton/loading in cached states: constrain initial
  skeletons to missing data/new keys and keep cached content during refresh.
- Risk of prop drilling regressions across app shell/dashboard: add focused
  tests for new props and keep defaults safe.
- Risk of ESLint rule false positives for legitimate timers: scope rule to
  timer calls inside Promise executors in frontend source and exclude tests;
  cover valid and invalid cases with RuleTester.
- Pre-existing repository unit/type failures from unrelated work: record exact
  blockers and do not weaken gates or change unrelated work.

## 34. Known Limitations

Automated tests cannot prove subjective visual parity or all assistive
technology behavior. The ESLint rule targets simulated timer-in-Promise
delays; other fabricated state patterns require review. Browser inspection may
be unavailable and must be reported honestly.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Read root/frontend/docs/module AGENTS, skills, UX governance,
  async-feedback and motion guidance; audited every async operation and loading
  surface; identified concrete gaps; created this record and planned changelog
  entry. Implementation has not started.

## 37. Related Resources

- [Async feedback](../engineering/ASYNC_FEEDBACK.md)
- [Motion system](../engineering/MOTION_SYSTEM.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)
- [Frontend architecture skill](../../../.github/skills/frontend-architecture/SKILL.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Pending implementation and validation.
