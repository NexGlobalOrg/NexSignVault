---
id: IMP-0020
title: "Mobile-responsive header and layout"
repository: nexsignvault/frontend
area: "responsive-ui"
type: "fix"
status: IN_PROGRESS
created: 2026-12-24
updated: 2026-12-24
completed: null
related_implementations:
  [
    "nex-ui:IMP-0011",
    "nexsignvault/frontend:IMP-0005",
    "nexsignvault/frontend:IMP-0011",
  ]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0020 — Mobile-responsive header and layout

## 1. Executive Summary

Adapt the NexSignVault application chrome and shared page layouts for mobile
without squeezing desktop controls or hiding navigation.

## 2. Background and Context

The application uses a fixed desktop sidebar, a 62-pixel top bar and page-level
responsive rules. A real browser screenshot shows the mobile header competing
for space between menu, workspace, breadcrumbs, search, notifications and
profile actions.

## 3. Problem Statement

Desktop header composition remains too dense on narrow screens. Secondary
workspace and breadcrumb copy consume space needed by compact, accessible
controls.

## 4. Motivation

Mobile users need stable touch targets, one-line identities and direct access
to navigation, search and account actions.

## 5. Objectives

Simplify the mobile chrome, preserve fixed control dimensions and apply
reusable layout adaptation across page surfaces.

## 6. Non-Objectives

Do not add browser test suites, visual regression infrastructure or unrelated
product features.

## 7. Requirements

Use unit tests only, Nex UI public APIs and existing semantic tokens. Do not
use global overflow clipping or a global flex-shrink rule.

## 8. Acceptance Criteria

At 320px through 1920px, the page has no unintended horizontal overflow and
primary mobile actions retain usable dimensions and accessible names.

## 9. Existing Implementation Analysis

[AppChrome.tsx](../../src/app/components/AppChrome.tsx) composes the menu,
workspace breadcrumb and top-bar actions. [styles.css](../../src/styles.css)
contains viewport media rules but the mobile header still exposes every desktop
breadcrumb element.

## 10. Impact Analysis

The application shell, unit fixtures and responsive styles are affected.

## 11. Architecture and Design

Keep the mobile menu in the sidebar drawer and reduce only chrome composition.
Use CSS container and viewport boundaries where each layout owns the decision.

## 12. Alternatives Considered

Reducing paddings or control widths was rejected because it compresses desktop
proportions. A menu overflow was considered for secondary actions and can remain
a future refinement.

## 13. Technical Decisions

Hide workspace and separator copy below 600px, preserve the active section,
and enforce 44px top-bar action targets. Preserve the circular profile avatar.

## 14. Implementation Strategy

Create the record, add focused markup classes and tests, update responsive
styles, run unit and quality gates, inspect the real browser and document limits.

## 15. Atomic Commit Plan

No commit is planned until the worktree is explicitly suitable.

## 16. Detailed Implementation

Added mobile-specific classes for workspace and active breadcrumbs. At
600px and below, the workspace name and separator are hidden, while the active
section remains available on one line with ellipsis. Search, notification and
profile controls now retain 44px targets and the profile control remains
circular. At 360px and below, page insets and breadcrumb width reduce further.
Application action strips and PageHeader-style content are allowed to reflow
rather than forcing desktop widths.

## 17. Affected Files and Modules

Application chrome, top-bar actions, responsive stylesheet, tests and docs.

## 18. Public API and Contract Changes

No public package API change is planned.

## 19. Dependencies

No dependency changes are planned.

## 20. Data and State Changes

No persistence or state shape changes are planned.

## 21. Security Considerations

No trust-boundary change is planned.

## 22. Performance Considerations

CSS-only layout adaptation avoids viewport JavaScript listeners.

## 23. Accessibility Considerations

Preserve menu, search, notification and profile accessible names and keyboard
focus. Mobile sidebar behavior remains an accessible modal drawer.

## 24. Internationalization Considerations

The active breadcrumb is capped with ellipsis, not translated text alteration.

## 25. Theme and UI/UX Considerations

Use existing color, radius and control-size tokens. Keep avatar shape circular.

## 26. Error Handling

No error-state behavior changes are planned.

## 27. Edge Cases

Cover 320px widths, very long workspace names, active-section labels and
narrow pages containing tables and dialogs.

## 28. Unit Testing Strategy

Extend AppChrome unit tests for active breadcrumb structure and menu state.

## 29. Actual Unit Test Results

Two focused files passed: 6 tests in `AppChrome.test.tsx` and
`TopbarActions.test.tsx`.

## 30. Quality Gate Results

The focused tests passed. The first lint pass found and returned an
implementation-record heading mismatch; the record was corrected before the
repeat validation.
`pnpm lint`, `pnpm typecheck`, and `pnpm lint:styles` passed. A complete
`VITEST_MAX_WORKERS=2 make quality` passed: 371 application unit tests and
92.90% statements, 85.80% branches, 95.33% functions and 92.94% lines.
Graphify produced 3,486 nodes and 6,454 edges with no missing non-code IDs.

## 31. Migration and Compatibility

No migration is required.

## 32. Rollback Strategy

Revert only touched application files.

## 33. Risks and Mitigations

Overhiding secondary breadcrumb copy can hide useful context. Retain the active
section and expose workspace content in the existing mobile drawer.

## 34. Known Limitations

Automated DOM tests cannot prove runtime geometry. Real-browser measurements
at 320, 360, 375, 390, 414, 480, 768, 1024, 1280 and 1920px remain required.
The current browser instance can return the page shell but a fresh Vite instance
did not complete application initialization within the available inspection
window.

## 35. Implementation Deviations

Pending.

## 36. Implementation Progress

2026-12-24: Audited the active mobile NexSignVault header and implementation.
2026-12-24: Updated shell markup, unit coverage and responsive CSS.
2026-12-24: Focused tests, lint, typecheck and stylelint passed. Full
`make quality` passed. Graphify was refreshed and preserved all non-code IDs.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0020 as IN_PROGRESS. Reconciled as IN_PROGRESS (IMP-0079): focused tests and recent 390/768px smoke checks pass, but the required full 320–1920px responsive evidence matrix is not recorded.

## 37. Related Resources

[AppChrome.tsx](../../src/app/components/AppChrome.tsx),
[styles.css](../../src/styles.css).

## 38. Final Outcome

Reconciled as IN_PROGRESS (IMP-0079): focused tests and recent 390/768px smoke checks pass, but the required full 320–1920px responsive evidence matrix is not recorded.
