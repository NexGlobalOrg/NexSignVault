---
id: IMP-0029
title: "Business entity listing composition"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations:
  ["nexsignvault/frontend:IMP-0027", "nexsignvault/frontend:IMP-0028"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0029 — Business entity listing composition

## 1. Executive Summary

Replace oversized, low-density cards and list rows in the Documents, Contacts
and Templates collections with scannable Nex UI DataTable compositions. The
tables expose useful user-facing fields as comparable columns, keep contextual
actions in a compact menu, handle long text and narrow widths gracefully, and
preserve pagination behavior, edit dialogs, destructive confirmation, download
and preview behavior, and existing API contracts.

## 2. Background and Context

Documents render each record as a multi-line row with a download button, a
metadata description list, a preview toggle and an action menu. Contacts and
Templates render generic cards containing a title, a short text line and action
controls. These compositions repeat labels inside every row, spend vertical
space, and make comparison across records slow.

## 3. Problem Statement

Current listings use oversized rows and generic cards containing very little
information, resulting in poor information density and inefficient use of
available space.

## 4. Motivation

A structured table presents the fields users compare most often in stable,
aligned columns. Headers replace repeated inline metadata labels, contextual
actions stay compact, and a single presentation pattern across equivalent entity
types improves scanability and responsive behavior.

## 5. Objectives

- Use Nex UI DataTable for document and contact listings.
- Use a purposeful table composition for templates because no meaningful
  preview is available.
- Show user-facing entity fields in aligned columns and omit technical IDs.
- Keep secondary actions in contextual DropdownMenu controls.
- Preserve edit dialogs, delete confirmation, download, preview and sorting.
- Prevent horizontal page overflow and truncate long text accessibly.
- Keep pagination behavior, data operations and API contracts unchanged.
- Add focused tests and update documentation/skills.

## 6. Non-Objectives

- Redesigning page headers, toolbars or search/filter controls.
- Changing pagination behavior, page sizes or queries.
- Changing editing workflows, destinations, validation or permissions.
- Changing API contracts, ports, mock backend or persisted data.
- Adding new dependencies or a new generic listing abstraction.

## 7. Requirements

- Reuse public DataTable, Button, Icon, Badge and DropdownMenu exports.
- Column headers replace repeated labels inside desktop rows.
- Long names truncate visually while full text stays available to assistive
  technology and without hover-only tooltips.
- Table scrolling stays inside the table region; the page must not overflow
  horizontally.
- Contextual action labels remain accessible and destructive deletion remains
  behind the existing confirmation dialog.
- DataTable loading and empty states preserve localized accessible feedback.
- Responsive layout remains usable at desktop, tablet and narrow widths.

## 8. Acceptance Criteria

- Documents show file icon and name, size, creation date and contextual actions.
- Contacts show name, email, organization, status and contextual actions.
- Templates use a table or purposeful composition without oversized empty cards.
- Desktop and mobile layouts remain usable without page-level horizontal overflow.
- Metadata is easy to scan and compare across equivalent entity types.
- Existing action behavior, permissions, editing and pagination remain unchanged.
- Focused unit tests and quality gates pass.
- Manual visual verification is recorded for representative widths and themes.

## 9. Existing Implementation Analysis

Documents use `DocumentRow` inside `DocumentResults` with a download button,
`DocumentMetadataDetails`, `DocumentPreview` and a contextual menu. Contacts use
`ContactCard` inside `ContactGrid`; Templates use `TemplateCard` inside
`TemplateCollection`. Both card lists use `workspace-collection-grid` and
`workspace-collection-card` with three or more text/action lines. DataTable
supports typed columns, sizing, sort callbacks, structured loading and empty
content; DropdownMenu provides contextual actions and destructive separation.

## 10. Impact Analysis

Affected presentation files: Documents (`DocumentsPage`, `DocumentResults`,
`DocumentRow`, `DocumentMetadataDetails`, `DocumentPreview`), Contacts
(`ContactGrid`, `ContactCard`), Templates (`template-page-parts`), shared
collection skeleton, application styles and related unit tests. Navigation,
ports, contracts, mock backend and pagination components remain unchanged.

## 11. Architecture and Design

Each collection composes a feature-owned table component with DataTable columns
built from entity records and existing application ports. Document rows keep a
compact file-name download control in the first column, format size and date in
aligned columns, and put Preview, Rename, Duplicate and Delete into the
contextual menu; preview opens in a focused dialog so table geometry stays
stable. Contact rows expose name, email, organization and localized status
Badge, with Edit, Duplicate and Archive/Restore in the menu. Template rows
expose name, description, localized status and contextual lifecycle actions
with Publish/Use remaining directly visible when justified. Existing edit
dialogs remain owned by the collection components.

## 12. Alternatives Considered

Keeping cards was rejected because the entities have few fields and no
meaningful preview. A denser card grid was rejected because horizontal
comparison across fields is poor. Reusing the DownloadsRow layout was rejected
because it repeats metadata labels and does not scale visually. A new generic
entity-table abstraction was rejected; each feature owns its column definitions
and formatting using the shared DataTable contract.

## 13. Technical Decisions

- Use DataTable for all three collections; table headers supply labels once.
- Use localized column headers and formatted dates/sizes from existing i18n
  helpers and locale resources.
- Keep technical identifiers out of visible rows and metadata.
- Put secondary actions in DropdownMenu; keep document delete destructive and
  behind AlertDialog; keep preview in a Dialog; keep template Publish/Use visible.
- Truncate long names/descriptions with CSS constraints while preserving full
  text in the DOM; avoid title tooltips.
- Extend table region scrolling and mobile spacing in application CSS without
  changing pagination controls.

## 14. Implementation Strategy

Add the record and changelog entry. Refactor documents to a table with a
row-actions component, preview dialog and formatted cells. Refactor contacts to
a table with status Badge and menu actions. Refactor templates to a table with
existing lifecycle dialog/menu behavior. Update tests, documentation and skills,
then run focused tests, quality gates and manual visual verification.

## 15. Atomic Commit Plan

One coherent presentation commit for the table compositions, styles and tests;
documentation/skill updates and traceability remain in the same change.

## 16. Detailed Implementation

Replace this section with verified outcomes as work proceeds.

## 17. Affected Files and Modules

- `src/modules/documents/presentation/DocumentsPage.tsx`,
  `DocumentResults.tsx`, `DocumentRow.tsx`, `DocumentPreview.tsx`,
  `DocumentMetadataDetails.tsx`, tests.
- `src/modules/contacts/presentation/ContactGrid.tsx`, `ContactCard.tsx`, tests.
- `src/modules/templates/presentation/template-page-parts.tsx`, tests.
- `src/shared/components/WorkspaceCollectionSkeleton.tsx`.
- `src/styles.css`, locale resources, UX/skill docs, record and changelog.

## 18. Public API and Contract Changes

None. Existing component exports and application ports remain compatible.

## 19. Dependencies

No new dependencies; existing Nex UI DataTable, Dialog, DropdownMenu, Badge and
Icon exports are reused.

## 20. Data and State Changes

No persistence changes. Collection queries, pagination state and URL controls
remain unchanged.

## 21. Security Considerations

No trust boundary changes. Destructive confirmation remains mandatory and no
technical identifier is exposed as a primary visible field.

## 22. Performance Considerations

Tables render the same bounded page of rows with fewer repeated DOM nodes and
labels. Preview content still loads only when explicitly opened.

## 23. Accessibility Considerations

DataTable provides a semantic table with named region, column headers and row
cells. Row actions remain discoverable by keyboard through DropdownMenu and
Dialogs; status uses text in addition to visual treatment. Truncation keeps full
text in the DOM and avoids title-only disclosure. Loading regions remain
labelled and not interactive.

## 24. Internationalization Considerations

Column headers, statuses, sizes and dates use existing locale resources or
localized Intl formatting in the active language. New labels are added to both
supported locales.

## 25. Theme and UI/UX Considerations

Tables use Nex UI semantic tokens, compact row padding and aligned metadata.
Long names and descriptions truncate inside bounded columns; table scrolling is
contained; narrow layouts keep controls reachable without horizontal page
overflow and support light, dark and system themes.

## 26. Error Handling

Existing upload, download, rename, duplicate and delete errors remain visible.
Row actions keep their pending and confirmation behavior. Empty and loading
states remain distinct from failures.

## 27. Edge Cases

Empty collections show existing localized empty states through DataTable empty
content or the surrounding collection region. Long names/descriptions truncate
within column bounds. Multiple rows with same visible name keep distinct keys by
entity ID. Preview still cancels its request on close. Mobile widths reflow
table controls without pushing the page horizontally.

## 28. Unit Testing Strategy

Update presentation tests for table roles, headers, row content, action menus,
edit dialogs, deletion confirmation and preview dialog interaction. Assert
technical IDs are not displayed as row content and pending/empty/list failures
remain covered.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Presentation-only change. Existing routes, URL state, ports, contracts and
dialogs remain compatible; visible DOM structure changes from cards/rows to
tables.

## 32. Rollback Strategy

Revert the listing composition commit; no data migration is required.

## 33. Risks and Mitigations

Risk of reduced mobile usability is mitigated by contained table scrolling,
bounded column sizes and responsive spacing. Risk of losing action context is
mitigated by contextual menus with localized trigger labels. Risk of breaking
tests or focus flows is mitigated by focused unit coverage and preserving
existing dialog/menu ownership.

## 34. Known Limitations

Rendered density, truncation and responsive composition still require manual
visual inspection; browser automation remains prohibited. No meaningful image
preview exists for templates, so a table rather than a preview card is used.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; implementation not started.

## 37. Related Resources

- [Entity listing action menus](./0027-entity-listing-action-menus.md)
- [Dedicated entity editing dialogs](./0028-dedicated-entity-editing-dialogs.md)
- [Nex UI DataTable public API](../../../../nex-ui/docs/architecture/PUBLIC_API.md)
- [Nex UI composition patterns](../../../../nex-ui/docs/design/COMPOSITION_PATTERNS.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Documents module instructions](../../src/modules/documents/AGENTS.md)
- [Contacts module instructions](../../src/modules/contacts/AGENTS.md)
- [Templates module instructions](../../src/modules/templates/AGENTS.md)

## 38. Final Outcome

Pending implementation.
