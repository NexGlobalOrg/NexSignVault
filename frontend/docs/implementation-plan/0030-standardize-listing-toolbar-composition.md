---
id: IMP-0030
title: "Standardize listing toolbar composition"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations:
  ["nexsignvault/frontend:IMP-0029", "nexsignvault/frontend:IMP-0027"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0030 — Standardize listing toolbar composition

## 1. Executive Summary

Introduce one reusable listing toolbar composition in the shared UI layer and
adopt it across the Documents, Contacts, Templates, and Envelopes listing pages
so search, filter, sort, and result-count controls share placement, alignment,
sizing, spacing, and responsive behavior. The change is presentation-only and
preserves every filtering rule and collection contract.

## 2. Background and Context

Each listing page currently builds its own toolbar with different markup,
CSS classes, and control choices:

- Envelopes use `EnvelopeListToolbar` with a `list-toolbar`/`list-actions`/
  `list-search`/`button-filter` layout, Nex UI `SearchInput`,
  `FilterPopover`, and `FilterChip`, plus a separate `list-summary` count line.
- Documents use `DocumentCollectionToolbar` with a `secondary-toolbar` grid,
  plain `TextInput`, Nex UI `Select` filters, and an inline count span that is
  removed while data loads.
- Contacts and Templates render a `workspace-collection-toolbar` search row
  with plain `TextInput` and a separate `workspace-collection-filters` row of
  status `Button` toggles, with no result count.

Previous records IMP-0027 (contextual action menus) and IMP-0029 (listing
composition) established shared listing tables and action patterns but left
toolbar composition page-specific.

## 3. Problem Statement

Listing pages use inconsistent search, filter, sorting, and result-count
layouts. Fixed widths, custom height overrides, split search/filter rows, and
missing count slots cause inconsistent alignment, layout shifts during
asynchronous requests, and divergent responsive behavior across equivalent
pages.

## 4. Motivation

Equivalent resource listings should read as one product family. A canonical
composition makes controls align and size predictably, keeps search useful at
every width, prevents long selected values from expanding the toolbar, reserves
geometry during loading, and centralizes responsive rules and tokens.

## 5. Objectives

- Define one reusable `ListingToolbar` composition in the shared UI layer.
- Use a consistent horizontal desktop toolbar with search on remaining width,
  bounded filter/sort controls, and a compact reserved result-count slot.
- Use Nex UI `SearchInput`, `Select`, `FilterPopover`, and `FilterChip`
  controls consistently across listing pages.
- Keep controls vertically centered with Nex UI control heights and semantic
  spacing tokens.
- Bound filter/sort widths in shared CSS so long selected values truncate and
  trailing indicators stay aligned.
- Provide wrapping and stacking behavior for narrow viewports.
- Preserve toolbar geometry during loading and background refresh.
- Document the canonical composition in existing design guidance and skills.

## 6. Non-Objectives

- Changing filtering rules, status values, query semantics, or API contracts.
- Changing listing table columns, card composition, pagination, or actions.
- Changing search ownership or debounce behavior in application state.
- Adding new Nex UI components or modifying the independent Nex UI package.
- Adding a second generic UI library or page-specific width rules.

## 7. Requirements

- Establish a reusable listing toolbar composition with consistent layout.
- Search occupies remaining available width on desktop.
- Filter and sorting controls keep stable, bounded widths.
- Controls align vertically with consistent heights and spacing tokens.
- Long selected values truncate and never expand control widths.
- Dropdown indicators stay aligned to the trailing side.
- Result counts are compact, localized, and accessible.
- Reuse Nex UI `SearchInput`, `Select`, `MultiSelect`, `FilterPopover`, and
  `FilterChip` components where each control role applies.
- Narrow screens wrap or stack controls without page-level overflow.
- Toolbar dimensions stay stable while asynchronous requests run.
- Shared CSS owns control sizes; pages do not define their own fixed widths.
- Light, dark, and system themes remain supported through semantic tokens.

## 8. Acceptance Criteria

- Documents, Contacts, Templates, and Envelopes render the same toolbar
  structure: search, filter/sort controls, and compact result count.
- Controls align on one baseline and share consistent heights.
- Controls do not overflow or resize unexpectedly with long selections.
- Status filters use Nex UI `Select`; search uses Nex UI `SearchInput`;
  envelope status filtering keeps `FilterPopover` and `FilterChip`.
- Result counts are localized and shown in a reserved slot.
- Mobile layouts remain functional through wrapping or stacking.
- Existing filter behaviors, queries, and page presentation formats remain
  intact.
- Focused unit tests, typecheck, lint, and style checks pass; visual
  self-review is recorded.

## 9. Existing Implementation Analysis

Inspected `DocumentsPage.tsx`, `DocumentCollectionToolbar.tsx`,
`DocumentSizeFilter.tsx`, `DocumentSort.tsx`, `ContactsPage.tsx`,
`ContactTable.tsx`, `TemplateTable.tsx`, `template-page-parts.tsx`,
`TemplatesPage.tsx`, `EnvelopePage.tsx`, `EnvelopeListToolbar.tsx`,
`src/styles.css`, locale resources, and Nex UI public component contracts and
CSS for `SearchInput`, `Select`, `MultiSelect`, `FilterPopover`, and
`FilterChip`.

Findings:

- `.list-toolbar` uses a 57px minimum height, 12px gaps, 10px/9px font
  overrides, and fixed `190px` search width; `.list-search` overrides the Nex
  UI search input to 31px height; `.button-filter` overrides the trigger to
  `--nex-control-height-sm` while other controls render at 44px.
- `.document-toolbar` uses a page-specific grid with `minmax(170px, auto)`
  columns and removes the count span while loading, shifting the remaining
  controls.
- Contacts and Templates split search and status filters into two separate
  rows (`workspace-collection-toolbar` and `workspace-collection-filters`);
  search is capped at 32rem rather than filling remaining width; no result
  count exists.
- Nex UI `Select` already renders a truncating value span and a trailing
  fixed chevron; `SearchInput` already reserves pending and clear slots. The
  inconsistencies come from application CSS overrides and per-page layout.
- The Envelope count renders in a separate `list-summary` row outside the
  toolbar panel.

## 10. Impact Analysis

Affected presentation: `ContactsPage.tsx`, `template-page-parts.tsx`,
`DocumentCollectionToolbar.tsx`, `DocumentSizeFilter.tsx`, `DocumentSort.tsx`,
`EnvelopeListToolbar.tsx`, `EnvelopePage.tsx`, shared CSS, locale resources,
and their unit tests. New shared component: `ListingToolbar`.

No application ports, HTTP adapters, mock backend handlers, validation schemas,
or API contracts change. No routing or application state changes.

## 11. Architecture and Design

Create `src/shared/components/ListingToolbar.tsx`, a business-neutral shared UI
composition that accepts `leading` (optional quick-filter slot), `search`,
`controls`, and `count` content plus `isCountPending`. It renders:

- a leading slot for page-specific segmented filters,
- a search region that consumes remaining width,
- a controls region for bounded filter and sort controls,
- a reserved trailing count slot that shows localized text or an inert
  skeleton while initial data is pending.

Shared CSS classes (`listing-toolbar`, `listing-toolbar-leading`,
`listing-toolbar-search`, `listing-toolbar-controls`, `listing-toolbar-count`,
`listing-toolbar-control`) own flex layout, wrapping, gaps, control bounds,
truncation support, and narrow-width stacking. Pages compose Nex UI controls
inside the slots; no page defines its own width rules.

Adopted compositions:

- Documents: `SearchInput`, size and sort `Select` controls, localized count.
- Contacts: `SearchInput`, status `Select`, localized loaded count.
- Templates: `SearchInput`, status `Select`, localized loaded count.
- Envelopes: existing quick-filter `Button` tabs in the leading slot,
  `SearchInput`, `FilterPopover` trigger with applied `FilterChip` row, and
  localized `found` count in the reserved slot.

## 12. Alternatives Considered

- Keeping page-specific toolbar CSS and aligning values by convention was
  rejected because it already produced divergent heights and widths and would
  regress without shared ownership.
- Putting the toolbar in Nex UI was rejected because the composition is
  product-agnostic but the request scopes shared composition to the frontend
  shared layer; Nex UI stays business-agnostic and unchanged.
- Using a single generic page-grid CSS class without a React component was
  rejected because count skeleton reservation, slot semantics, and consistent
  DOM structure are easier to guarantee from one component.

## 13. Technical Decisions

- Use a shared `ListingToolbar` component in `src/shared/components`.
- Use Nex UI `SearchInput` for all listing search fields and remove custom
  `.list-search` overrides so control heights match Nex UI defaults.
- Use Nex UI `Select` for single-value filters (contact/template status,
  document size and sort); keep `FilterPopover` and `FilterChip` for the
  envelope multi-status filter and quick-filter buttons.
- Provide status filter accessible labels through new localized keys.
- Own all control width/height rules in shared CSS; remove page-specific
  toolbar CSS blocks and responsive overrides.
- Reserve the count slot with CSS minimum dimensions and render an inert
  skeleton only while initial collection data is pending.
- Remove the separate envelope `list-summary` row and move its localized
  count into the toolbar slot.

## 14. Implementation Strategy

1. Add the shared `ListingToolbar` component and its unit test.
2. Replace the page-specific toolbar CSS with shared token-based rules and
   remove obsolete rules.
3. Migrate Documents, Contacts, Templates, and Envelopes toolbars.
4. Add localized filter labels, search labels, and result-count keys in both
   locales.
5. Update affected tests and add composition/edge-case coverage.
6. Update design skill/archetype documentation and component inventory.
7. Run focused tests, typecheck, lint, style lint, quality gates, and record
   manual visual self-review.

## 15. Atomic Commit Plan

One coherent presentation commit for the shared toolbar composition, page
migrations, CSS, locales, tests, and documentation, carrying the implementation
trailer. No unrelated baseline changes are included.

## 16. Detailed Implementation

Planned; to be replaced with verified implementation outcomes.

## 17. Affected Files and Modules

- `src/shared/components/ListingToolbar.tsx` and its unit test.
- `src/modules/documents/presentation/DocumentCollectionToolbar.tsx`,
  `DocumentSizeFilter.tsx`, `DocumentSort.tsx`.
- `src/modules/contacts/presentation/ContactsPage.tsx`.
- `src/modules/templates/presentation/template-page-parts.tsx`.
- `src/modules/envelopes/presentation/components/EnvelopeListToolbar.tsx`,
  `pages/EnvelopePage.tsx`.
- `src/styles.css`.
- `src/locales/en/secondary.json`, `src/locales/pt-BR/secondary.json`,
  `src/locales/en/common.json`, `src/locales/pt-BR/common.json`.
- Related presentation tests and test support fixtures.
- `.github/skills/frontend-accessibility/SKILL.md`, `docs/ux/PAGE_ARCHETYPES.md`,
  `docs/architecture/COMPONENT_INVENTORY.md`, record and changelog.

## 18. Public API and Contract Changes

No HTTP, validation, or application-port contracts change. Internal
presentation component props for toolbars and shared UI are added or updated;
displayed filter semantics and query values are unchanged.

## 19. Dependencies

No new dependencies. Existing public `@nex-ui/react` components (`SearchInput`,
`Select`, `FilterPopover`, `FilterChip`, `Skeleton`, `Button`, `Icon`,
`FilterChipGroup`) are reused.

## 20. Data and State Changes

No persistence or query-state changes. Contacts and Templates status filters
move from toggle buttons to Nex UI `Select` while emitting the same status
values through the existing setters. Search values continue to be owned by the
application shell.

## 21. Security Considerations

No trust-boundary changes. Search and filter values continue through existing
ports and validation. No raw identifiers or sensitive values are added to the
toolbar.

## 22. Performance Considerations

The shared component adds only lightweight wrapper elements. Removing
page-specific CSS and redundant wrappers slightly reduces style complexity.
Count text is computed from already loaded collection state.

## 23. Accessibility Considerations

Search inputs keep localized labels, clear actions, and pending status from
Nex UI `SearchInput`. Filters use labelled Nex UI `Select` controls or
`FilterPopover` triggers with expanded state. Counts render as readable text or
inert skeletons, never as fake counts. Keyboard and focus behavior remains
owned by Nex UI controls.

## 24. Internationalization Considerations

Add localized status-filter labels, a generic searching label, and
pluralized result-count keys in `en` and `pt-BR`. Existing plural and envelope
count keys remain supported. Locale parity tests must still pass.

## 25. Theme and UI/UX Considerations

Shared CSS uses semantic spacing, radius, typography, border, and color tokens
only. Controls align on one baseline with Nex UI default heights. Search fills
remaining desktop width; filter/sort controls use bounded shared widths and
truncate values; counts stay compact; narrow viewports stack and wrap controls
without horizontal page overflow.

## 26. Error Handling

Toolbar behavior does not change error handling. Failed collections keep
existing feedback; counts are omitted or reserved rather than rendering false
zero values while loading or after failure.

## 27. Edge Cases

- Long selected values: bounded `Select` width and built-in value ellipsis.
- Narrow widths: flex wrapping and stacked mobile rules; leading quick-filter
  tabs scroll within their own region.
- Loading/refresh: count slot reserves geometry; cached count remains during
  background refresh; skeleton only before first data.
- Empty or failed collection: no fabricated count; toolbar controls remain
  usable.
- All pages: duplicate accessible names avoided through per-control labels.

## 28. Unit Testing Strategy

Add focused tests for `ListingToolbar` slot rendering, count text and pending
skeleton, and structural classes. Update contact/template filter tests for the
`Select` status controls, verify search still forwards values, and verify
envelope count placement and existing search/filter behavior. Assert mobile
structure only through shared class composition; rendered visual checks remain
manual.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Presentation-only change. Existing routes, search ownership, filter values,
status options, queries, and table/pagination behavior remain compatible.
Visible toolbar structure changes uniformly across the four listings.

## 32. Rollback Strategy

Revert the single presentation commit; no data, contract, or migration changes
require rollback.

## 33. Risks and Mitigations

Risk of altered status filter interaction is mitigated by preserving the same
status values and adding focused tests. Risk of visual regressions in envelope
quick filters is bounded by keeping their existing filter semantics and
restyling only with tokens. Risk of mobile overflow is mitigated by shared
wrapping rules and manual narrow-width review.

## 34. Known Limitations

Rendered alignment, truncation, and theme behavior require manual visual
inspection; browser automation remains prohibited. Contacts and Templates do
not yet expose server-side totals, so their count reflects loaded items.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; investigation completed; implementation not
  started.

## 37. Related Resources

- [Business entity listing composition](./0029-business-entity-listing-composition.md)
- [Entity listing action menus](./0027-entity-listing-action-menus.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Page archetypes](../ux/PAGE_ARCHETYPES.md)
- [Visual anti-patterns](../ux/ANTI_PATTERNS.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)
- [Component inventory](../architecture/COMPONENT_INVENTORY.md)

## 38. Final Outcome

Pending implementation.
