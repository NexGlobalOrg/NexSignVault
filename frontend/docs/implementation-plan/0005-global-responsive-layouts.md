---
id: IMP-0005
title: "Global responsive layout refinement"
repository: nexsignvault/frontend
area: "responsive-layout"
type: "feature"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-24
related_implementations:
  - "nex-ui:IMP-0004"
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions:
  - "@nexsignvault/web@0.1.0"
  - "@nex-ui/react@0.5.0"
---

# IMP-0005 — Global responsive layout refinement

## 1. Executive Summary

Adopt Nex UI's responsive PageHeader across NexSignVault pages and correct
mobile hierarchy, button sizing, toolbars, grids, and other verified layout
defects without introducing frontend-owned generic components.

## 2. Background and Context

The frontend owns application pages and localized content while consuming
generic controls from the private, versioned `@nex-ui/react` artifact. Shared
responsive styles live in `src/styles.css`.

## 3. Problem Statement

The dashboard and other pages use a fixed horizontal `.page-heading` layout.
At 390px the title and description are constrained to about 194px while the
primary button remains beside them; mobile overrides also reduce button and
supporting text sizes below usable targets.

## 4. Motivation

Pages should preserve content hierarchy and usable controls at narrow widths,
and should adapt to the actual content container when the sidebar changes the
available width.

## 5. Objectives

Use the public Nex UI PageHeader on the dashboard, envelope list, and
secondary pages; position primary actions beneath the content on narrow
containers; and improve other responsive defects found through a page and
viewport audit.

## 6. Non-Objectives

Do not add backend features, browser-automation tests, visual regression
infrastructure, a second UI library, or product-specific layout primitives in
the frontend.

## 7. Requirements

Use only public `@nex-ui/react` exports, preserve localized copy and feature
ownership, maintain loading/cached-data semantics, preserve existing overlay
and navigation behavior, and use unit tests only for observable behavior.
Visual geometry must be reviewed manually rather than asserted through jsdom.

## 8. Acceptance Criteria

Page-level actions stack and align to the content start when the content
container is narrow; buttons retain readable labels and at least a practical
44px target; dashboards, list pages, secondary pages, tables, filters, cards,
navigation, and overlays remain usable without unintended page-level
horizontal overflow at the required representative widths.

## 9. Existing Implementation Analysis

`DashboardHeading`, `EnvelopePageHeading`, and `SecondaryPageHeading` each
render a `.page-heading` wrapper with a sibling Button. At 390px the dashboard
description is 194px wide and the action remains on the same row. The 600px CSS
rules force 33px and 31px button heights and set supporting text as small as
7.5–10px.

## 10. Impact Analysis

Changes affect dashboard, envelope-list, and secondary-page heading
compositions; shared responsive CSS; possible table/toolbar/card adjustments;
the Nex UI package artifact and lockfile; component and page unit tests;
implementation records, changelogs, and responsive agent guidance.

## 11. Architecture and Design

Nex UI owns generic page-header semantics and container-aware header/action
layout. NexSignVault supplies localized React content and business callbacks.
Application CSS remains responsible for product shell, page padding, data
tables, and feature-specific card composition.

## 12. Alternatives Considered

Adding another `.page-heading` breakpoint only fixes a single consumer-side
copy and cannot respond to parent width changes. Viewport JavaScript is not
needed for layout. Hiding primary actions or converting them to icon-only
controls would reduce usability.

## 13. Technical Decisions

Adopt the new public PageHeader in all three existing page-heading owners.
Remove mobile rules that shrink primary actions below accessible dimensions.
Use content-based action width and let tables scroll only within an explicitly
accessible table region when column data requires it.

## 14. Implementation Strategy

Record baseline responsive behavior, consume the coordinated Nex UI artifact,
replace duplicated headings, correct audited mobile styles, add focused unit
coverage for consumer composition and any JS behavior, and manually inspect
representative viewport widths with expanded and collapsed navigation.

## 15. Atomic Commit Plan

The planned boundaries were NexSignVault page-header integration, shared
application responsive refinements, and implementation evidence. No commit was
created: the NexSignVault repository has no tracked baseline and its files are
untracked, so this task cannot be isolated safely from the existing workspace.

## 16. Detailed Implementation

The dashboard, envelope-list, and secondary-page headings now use Nex UI's
public PageHeader. Their localized content and action callbacks remain
application-owned. Shared page padding now uses Nex UI layout tokens, and the
old mobile rules that attempted to reduce page-header buttons below 44px have
been removed. Audited card, table, navigation, and overlay compositions retain
their intended behavior; the table remains horizontally scrollable within its
own accessible region when its columns require more width than the viewport.

## 17. Affected Files and Modules

Expected paths include `src/modules/dashboard/presentation/components/DashboardIntro.tsx`,
`src/modules/envelopes/presentation/pages/EnvelopePage.tsx`,
`src/modules/dashboard/presentation/pages/SecondaryPage.tsx`,
`src/styles.css`, and the matching component/page tests. The dependency
artifact is `frontend/vendor/nex-ui-react-0.5.0.tgz` with corresponding
manifest and lockfile updates.

## 18. Public API and Contract Changes

NexSignVault will consume the additive public `PageHeader` API from Nex UI.
Application HTTP and persistence contracts are unaffected.

## 19. Dependencies

The coordinated private package artifact is expected to change from Nex UI
0.4.0 to 0.5.0. No other dependency is planned.

## 20. Data and State Changes

No domain data or query state changes are planned. Existing skeleton, cached
content, and empty-state behavior must remain intact.

## 21. Security Considerations

No new trust boundary or user-data handling is planned.

## 22. Performance Considerations

Responsive composition should use CSS and avoid viewport listeners, duplicate
page trees, or additional request state.

## 23. Accessibility Considerations

Preserve heading hierarchy, localized action labels, visible focus, logical
focus order, keyboard behavior, 44px practical touch targets, text zoom, and
reduced-motion behavior. Hidden content must not include essential visual-only
information.

## 24. Internationalization Considerations

All page titles, breadcrumbs, descriptions, action labels, and status copy
remain in existing locale resources. Layout must tolerate localized text
lengths and line wrapping.

## 25. Theme and UI/UX Considerations

Maintain current semantic colors, theme identity, and motion tokens. Review
light, dark, and runtime theme behavior as well as compact and expanded
navigation layouts.

## 26. Error Handling

No new error path is planned. Existing query retry and loading feedback must
remain visible and must not be hidden by responsive layout changes.

## 27. Edge Cases

Review 320px width, long localized titles, loading buttons, open navigation
drawers, narrow parent containers, empty states, tables with essential
columns, and small popover/dialog viewport heights.

## 28. Unit Testing Strategy

Add focused unit assertions for PageHeader usage and preserved accessible page
actions; test only JavaScript-controlled responsive behavior if the audit
demonstrates such logic is necessary. CSS layout is manual-only review.

## 29. Actual Unit Test Results

The complete unit-only quality run passed: 82 test files and 630 tests across
the frontend and its packages. Frontend coverage is 92.17% statements,
92.17% lines, 94.44% functions, and 85.03% branches; every package's configured
coverage thresholds also passed. No browser-automation or integration tests
were run.

## 30. Quality Gate Results

`pnpm quality` passed, including repository governance, lint, formatting,
TypeScript, architecture, duplicate-code and dead-code checks, all unit
coverage gates, generated contract builds, and the production frontend build.
The build reports existing Zod annotation and large-chunk warnings; they do not
fail the build. Manual browser review covered 320, 360, 390, 430, 768, 1024,
1280, 1440, and 1920px with no unintended page-level horizontal overflow. The
envelope table's contained horizontal scrolling is intentional. Graphify
was force-refreshed and `graphify check-update .` passed: 2,631 nodes, 5,041
edges, and 170 communities. Forty-six supported code files yielded no symbols;
community labels were not sent for LLM relabeling.

## 31. Migration and Compatibility

The app remains on its current frontend version; it consumes an additive Nex
UI package update. No service or data migration is required.

## 32. Rollback Strategy

Revert the frontend artifact/lockfile reference and restore the prior
feature-owned heading markup and styles if the new public component proves
incompatible.

## 33. Risks and Mitigations

Global typography adjustments can affect many screens; make focused changes
after measuring actual source and review each affected page. Manual browser
inspection is required because unit DOM environments cannot measure CSS
geometry.

## 34. Known Limitations

Visual checks cover the available local preview and browser environment, not
every assistive technology or physical device. Record any viewport, browser,
or theme combination unavailable for review.

## 35. Implementation Deviations

No implementation deviations have been made.

## 36. Implementation Progress

Complete: adopted the shared PageHeader in all three page-heading compositions,
replaced local page-padding dimensions with Nex UI tokens, fixed audited
mobile spacing and metric-card text wrapping, and retained contained table
scrolling. Dashboard, envelope-list, and secondary-page review covered widths
from 320px to 1920px. The matching Nex UI implementation is `nex-ui:IMP-0004`.

## 37. Related Resources

See [asynchronous feedback](../engineering/ASYNC_FEEDBACK.md), the
[frontend architecture skill](../../../.github/skills/frontend-architecture/SKILL.md),
and [Nex UI IMP-0004](../../../../nex-ui/docs/implementation-plan/0004-responsive-page-header-and-controls.md).

## 38. Final Outcome

Complete. All acceptance criteria passed through focused unit coverage, the
full unit-only quality pipeline, production build, package-consumer checks,
and manual responsive review. The documented limits are that review used the
available local browser rather than a full device/assistive-technology matrix,
and the table scrolls within its own region by design.
