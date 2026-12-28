---
id: IMP-0032
title: "Fix skeleton-to-content layout consistency"
repository: nexsignvault/frontend
area: "ux"
type: "fix"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations:
  [
    "nexsignvault/frontend:IMP-0030",
    "nexsignvault/frontend:IMP-0011",
    "nexsignvault/frontend:IMP-0009",
  ]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0032 — Fix skeleton-to-content layout consistency

## 1. Executive Summary

Align loading skeletons with loaded content by reusing the same structural
containers, table columns, row dimensions, toolbar slots, panel anatomy, and
pagination placement across listing, dashboard, sidebar, and document-preview
surfaces. The change removes independent skeleton layouts, reserves stable
geometry for counters and pagination, adds opt-in Nex UI body reveal for loaded
rows, and strengthens skeleton parity requirements in project guidance.

## 2. Background and Context

Nex UI supplies structured skeleton primitives (`Skeleton`, `SkeletonText`,
`SkeletonList`, `SkeletonGrid`, `SkeletonTable`, `SkeletonRegion`) and
`DataTable` loading support that replaces only the table body while retaining
real headers. Earlier records IMP-0011 and IMP-0009 established contextual
loading states, reserved dashboard panel space, and pagination placeholders.

Current presentation however still contains several independent loading
compositions and approximate geometry that diverge from loaded layouts.

## 3. Problem Statement

Loading states do not accurately represent final rendered content. Toolbar
counter widths, table row heights, document table wrappers and pagination
placement, dashboard attention/activity rows, document-preview navigation, and
sidebar identity line spacing change when asynchronous requests complete,
causing visible layout shifts and inconsistent loading-to-content transitions.

## 4. Motivation

Stable geometry keeps controls from moving under the user, preserves scroll and
focus position, makes loading feedback trustworthy, and avoids the appearance of
a different layout. Structural parity also reduces duplicated skeleton code and
CSS that can drift from loaded presentation.

## 5. Objectives

- Make every applicable skeleton reuse the real structural container, table
  columns, toolbar slots, panel anatomy, and responsive rules.
- Match skeleton row heights and cell geometry to loaded rows.
- Reserve stable space for asynchronous result counters and pagination.
- Replace only content that depends on pending requests.
- Keep toolbar search, filter, and sorting controls mounted and stable.
- Add opt-in Nex UI body reveal for loaded table rows and respect reduced
  motion.
- Add regression tests for loading/loaded structure and update guidance.

## 6. Non-Objectives

- Changing listing layouts, table columns, toolbar composition, or filtering
  and pagination behavior.
- Changing data fetching, mock latency, API contracts, or query state.
- Adding a new animation library, skeleton library, or page-level loading
  indicator.
- Redesigning visual themes or typography scales.

## 7. Requirements

- Skeletons reproduce loaded structure and reuse structural layout containers.
- Reuse grid definitions, spacing tokens, column widths, breakpoints, and
  alignment rules between loading and loaded states.
- Search inputs, filters, sorting controls, and pagination remain structurally
  stable.
- Reserve space for asynchronous counters and metadata.
- Replace only content that depends on pending requests.
- Card and panel skeletons match loaded anatomy.
- Table skeletons match columns and row heights.
- Use existing Nex UI skeleton primitives and composition systems.
- Avoid independent skeleton layouts that duplicate structural CSS.
- Provide smooth loading-to-content transitions without fabricating delays.
- Respect reduced-motion preferences and light, dark, and system themes.
- Preserve search, filter, sorting, and pagination functionality.

## 8. Acceptance Criteria

- Toolbar controls do not resize or move when result counts arrive.
- Document loading uses the same table wrapper, columns, and pagination
  placement as loaded results.
- Contact, template, document, and envelope table skeleton rows match loaded
  column geometry and row heights.
- Dashboard attention and activity skeletons use the loaded panel/list row
  anatomy and panel containers.
- Document preview keeps its static accessibility copy and navigation row in
  place while only the page content is pending.
- Loading-to-content transitions use Nex UI's reveal behavior and reduced-motion
  handling.
- Unit regression tests cover structure, container classes, counts, and
  placeholders; focused tests and quality gates pass.
- Desktop and mobile layouts are manually verified and recorded.

## 9. Existing Implementation Analysis

Verified loading/loaded differences:

- **Documents**: `DocumentCollectionSkeleton` renders a separate `DataTable`
  with its own column definitions (missing the loaded file column max width)
  and no `.entity-table-region` wrapper, while loaded results render
  `DocumentResults` with that wrapper, a delete flow, and `DocumentPagination`.
  Pagination is absent while loading and appears after data arrives. Row height
  is determined by smaller skeleton shapes instead of loaded action controls.
- **Contacts and Templates**: `DataTable` loading uses the same real columns so
  headers and column styles are shared, but skeleton action cells use a 1rem
  shape while loaded rows contain 44px action controls. Their
  `.entity-listing-table` rows have no shared fixed/minimum height, so loading
  rows are shorter than loaded rows. Loaded rows do not opt into the Nex UI body
  reveal transition.
- **Envelopes**: `EnvelopeTable` already uses `DataTable` loading with real
  columns and fixed `.envelope-table` cell heights that apply to both states.
  `EnvelopeResultPagination` renders a local `PaginationPlaceholder` that
  duplicates pagination layout CSS and uses smaller control skeleton heights
  than loaded 44px Pagination controls. The placeholder cannot be reused by
  Documents.
- **Toolbar**: `ListingToolbar` renders a 6rem count skeleton while loaded count
  text has variable width; the slot has no reserved minimum width, so search and
  filter controls can shift when counts arrive. During a pending refresh both
  skeleton and count text could render simultaneously.
- **Dashboard attention**: loading uses generic `SkeletonList` leading/trailing
  geometry (20px/16px) rather than the loaded `.attention-item` anatomy
  (7px status dot, two-line copy, 15px chevron), so inner alignment and column
  widths differ even though row heights are reserved.
- **Dashboard activity**: loading renders one 49px skeleton bar while loaded
  content renders up to three `.activity-item` rows with icon, two text lines,
  and trailing icon, causing a large height change.
- **Metric cards and recent table**: metric values already replace only the
  value inside the card container; the recent compact table uses `EnvelopeTable`
  with fixed row heights and real columns, which is structurally consistent.
- **Document preview**: initial loading returns only a page-shaped skeleton
  without the static accessibility paragraph or navigation row that loaded
  content renders above the canvas. Loading completion inserts that row and
  shifts the preview canvas. Page-render loading inside `PdfPageCanvas` already
  replaces only the canvas area.
- **Sidebar identity**: workspace/profile skeleton text lines are 12px and 10px
  high while loaded text line boxes use 12px and 10.5px font sizes with normal
  line-height, changing the internal vertical rhythm.

## 10. Impact Analysis

Affected UI: shared `ListingToolbar`, new shared pagination placeholder,
document table/results/page, contact and template tables, envelope pagination,
dashboard attention/activity loading, document preview content, sidebar
identity skeleton, and shared table styling. Affected guidance: async feedback
policy, visual quality skill, UX skeleton parity requirement, and component
inventory. No application ports, adapters, validation schemas, mock handlers,
or API contracts change.

## 11. Architecture and Design

- **Shared table parity**: keep Nex UI `DataTable` loading for all listing
  tables. Remove the independent `DocumentCollectionSkeleton`; `DocumentTable`
  gains a loading state that uses the same columns and wrappers. Define shared
  `.entity-listing-table` row height rules using existing control/space tokens so
  loaded and skeleton rows match. Add `animateBodyOnMount` to listing tables for
  Nex UI's motion-aware reveal.
- **Pagination stability**: add a shared `CollectionPaginationPlaceholder`
  component using the same `.pagination` and placeholder classes with skeleton
  control heights matching loaded pagination controls. Use it from both
  `EnvelopePagination` and document initial loading so pagination appears in
  the same position and reserves the same area.
- **Toolbar counters**: give the shared `.listing-toolbar-count` slot a reserved
  minimum width and render either its skeleton or localized count, never both,
  keeping search and controls stable.
- **Dashboard row anatomy**: replace generic attention `SkeletonList` usage and
  single-bar activity skeleton with inert rows that reuse the loaded
  `.attention-list`/`.attention-item` and `.activity-list`/`.activity-item`
  structural classes and token-based dimensions.
- **Preview structure**: render the static accessibility paragraph and
  navigation row for document previews while page content is pending; only the
  page-count value and page canvas area are replaced. Reuse the existing
  page-shaped skeleton for the page area.
- **Sidebar identity**: align skeleton text line heights to loaded line boxes
  through shared identity skeleton classes while reusing the loaded copy
  containers.

## 12. Alternatives Considered

- Keeping separate skeleton components and copying loaded CSS values was
  rejected because it already drifted and duplicates structural rules.
- Hiding layout shifts with fixed page heights or overflow suppression was
  rejected because it hides structural defects.
- Switching tables to `SkeletonTable` independent of `DataTable` was rejected
  because headers and sort controls would duplicate; `DataTable` loading already
  preserves real columns and replaces only the body.
- Adding a new animation or skeleton package was rejected; Nex UI provides the
  required primitives and reveal behavior.

## 13. Technical Decisions

- `DataTable` loading is the single table skeleton mechanism for documents,
  contacts, templates, and envelopes.
- Listing table row heights are defined once in shared CSS with control and
  spacing tokens.
- Pagination placeholders live in the shared layer and match loaded pagination
  container structure and control dimensions.
- Dashboard loading uses `SkeletonRegion`/`Skeleton` primitives inside the
  loaded container classes instead of independent generic layouts.
- Loaded table bodies opt into `animateBodyOnMount`; reduced-motion handling
  remains owned by Nex UI motion preferences.
- No artificial production delay is introduced; mock-only latency remains
  unchanged.

## 14. Implementation Strategy

1. Create the implementation record and planned changelog entry; validate
   governance.
2. Add shared pagination placeholder and table row-height/toolbar count CSS.
3. Refactor documents to reuse the table and results wrapper while loading and
   reserve pagination through the shared placeholder.
4. Add body reveal and row-height parity to contacts and templates; update
   loading column geometry.
5. Replace dashboard attention and activity placeholder geometry with shared
   loaded row anatomy.
6. Keep preview navigation/static copy mounted while page content loads; align
   sidebar identity skeleton line heights.
7. Update and add unit regression tests; run focused tests and quality gates.
8. Update skeleton guidance/skills, record visual review, finalize record and
   changelog.

## 15. Atomic Commit Plan

One coherent loading-state consistency commit covering shared placeholder and
styles, listing/table/dashboard/preview/sidebar loading presentations, tests,
and updated guidance. No unrelated baseline changes are included.

## 16. Detailed Implementation

Planned; to be replaced with verified outcomes during implementation.

## 17. Affected Files and Modules

- `src/shared/components/ListingToolbar.tsx` and tests.
- `src/shared/components/CollectionPaginationPlaceholder.tsx` (new) and test.
- `src/styles.css`.
- `src/modules/documents/presentation/DocumentsPage.tsx`,
  `DocumentTable.tsx`, `DocumentResults.tsx`, `DocumentPreview.tsx`.
- `src/modules/contacts/presentation/ContactTable.tsx`.
- `src/modules/templates/presentation/TemplateTable.tsx`.
- `src/modules/envelopes/presentation/components/EnvelopePagination.tsx`.
- `src/modules/dashboard/presentation/components/DashboardAttentionPanel.tsx`.
- `src/modules/dashboard/presentation/pages/Dashboard.tsx`.
- `src/app/components/AppSidebarParts.tsx`.
- Related document, envelope, dashboard, chrome, and shared component tests.
- `docs/engineering/ASYNC_FEEDBACK.md`,
  `.github/skills/frontend-accessibility/SKILL.md`,
  `docs/ux/GUIDELINES.md`, `docs/ux/PAGE_ARCHETYPES.md`,
  `docs/architecture/COMPONENT_INVENTORY.md`, record, and changelog.

## 18. Public API and Contract Changes

No HTTP, validation, or application-port contracts change. Internal shared UI
components gain structural loading support; existing component props remain
compatible where possible and feature-owned loading props stay presentation
only.

## 19. Dependencies

No new dependencies. Uses existing public `@nex-ui/react` `Skeleton`,
`SkeletonRegion`, `DataTable` loading and motion support, and existing semantic
spacing/control tokens.

## 20. Data and State Changes

None. Query state, cached data, and pagination state are unchanged; only
presentation of existing pending/data states changes.

## 21. Security Considerations

No trust-boundary changes. Skeleton placeholders remain inert and nonfocusable;
aria-hidden decorative geometry does not expose controls or data.

## 22. Performance Considerations

Removing the separate document skeleton reduces duplicated DOM/CSS. Placeholder
rows are lightweight decorative shapes. No extra requests or delayed timers are
introduced.

## 23. Accessibility Considerations

Loading regions retain localized names and busy state. Real headers remain
available through `DataTable` loading. Placeholder rows stay hidden from
assistive technology and contain no interactive controls. Pagination
placeholders are decorative and keep persistent focus grouping on the envelope
page. Preview static copy remains readable while content loads.

## 24. Internationalization Considerations

Existing localized loading labels remain in use; new placeholder markup uses
existing label props and adds no hardcoded user-facing strings. No locale keys
need removal.

## 25. Theme and UI/UX Considerations

All skeleton shapes use Nex UI skeleton colors and existing semantic tokens.
Structural CSS reuses loaded container classes, spacing tokens, control
dimensions, breakpoints, and alignment. Loading-to-content transitions use
Nex UI motion-aware reveal and respect reduced-motion preferences in light,
dark, and system themes.

## 26. Error Handling

Error states remain distinct from loading; skeletons are shown only before data
or while the current pending state has no data. Cached content remains visible
during background refresh and errors without data do not show false empty or
loading states. Preview errors replace only the pending page area and continue
to expose an alert.

## 27. Edge Cases

- Initial listing load, filtering/pagination query changes, and workspace
  changes without cached data use the same structural containers.
- Background refresh retains loaded rows and count/pagination without
  reopening skeletons.
- Empty results replace pending geometry with the existing empty states.
- Narrow containers use the same responsive breakpoints and wrapping for
  loading and loaded content.
- Shared pagination placeholder matches loaded pagination control heights and
  keeps focus behavior unchanged.

## 28. Unit Testing Strategy

Add tests for the shared pagination placeholder's inert, labelled/hidden
structure and shared class usage; for the shared listing toolbar count slot
showing either skeleton or count; for document loading reusing the same table
wrapper, headers, and pagination placement; for dashboard attention/activity
loading reusing loaded list/item containers and row counts; and for preview
keeping static copy and navigation present while page content loads. Update
existing loading tests where labels or structure changed.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Presentation-only change. Existing routes, query state, search, filtering,
sorting, pagination behavior, ports, and contracts remain compatible. Visible
loading structure becomes consistent with loaded structure.

## 32. Rollback Strategy

Revert the single loading-consistency commit; no data migrations or contract
changes require rollback.

## 33. Risks and Mitigations

Risk of test assumptions on skeleton counts or labels changing is mitigated by
updating focused regression tests. Risk of visual regressions from shared row
height or placeholder styles is mitigated by using existing tokens, comparing
loading and loaded layouts, and recording manual checks. Risk of duplicate
loading announcements is mitigated by keeping decorative placeholders inert and
single labelled busy regions.

## 34. Known Limitations

Actual pixel dimensions across zoom levels, translated labels, and all themes
require manual visual inspection; browser automation remains prohibited. Row
counts for collections without a known total remain estimates; placeholder rows
approximate expected geometry without fabricating counts or records.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; investigation completed; implementation not
  started.

## 37. Related Resources

- [Contextual loading and layout stability](./0011-contextual-loading-and-layout-stability.md)
- [Adopt visual stability fixes from Nex UI](./0009-adopt-visual-stability-fixes-from-nex-ui.md)
- [Standardize listing toolbar composition](./0030-standardize-listing-toolbar-composition.md)
- [Async interaction feedback](../engineering/ASYNC_FEEDBACK.md)
- [Loading experience inventory](../audits/2026-12-24-consolidation-readiness/LOADING_EXPERIENCE_INVENTORY.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)

## 38. Final Outcome

Pending implementation.
