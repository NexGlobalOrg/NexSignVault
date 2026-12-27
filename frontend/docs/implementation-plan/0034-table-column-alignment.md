---
id: IMP-0034
title: "Enforce consistent table column alignment in NexSignVault"
repository: nexsignvault/frontend
area: "ux"
type: "fix"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["nex-ui:IMP-0025"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0034 — Enforce consistent table column alignment in NexSignVault

## 1. Executive Summary

Align every NexSignVault DataTable column with one authoritative alignment
configuration shared by header, body cells, sortable controls, composite cell
content, and loading skeletons. Consume the updated shared Nex UI table
component and semantic alignment constants, remove application-level padding and
stretch overrides that break alignment, and update skills and documentation.

## 2. Background and Context

NexSignVault lists contacts, templates, documents, and envelopes with the shared
`@nex-ui/react` `DataTable`. Table columns currently configure only some
alignments: actions are right aligned, size is right aligned, status is default
left, and dates are left. Table-specific CSS in `src/styles.css` overrides
DataTable cell padding, first-column padding, compact mobile padding, and makes
composite document cells stretch or add internal button padding. Nex UI's
sortable header button currently centers flex content and positions the sort
icon absolutely, causing header/cell mismatch.

## 3. Problem Statement

Headers and corresponding cells do not always share the same horizontal
alignment or padding. Sortable headers center content regardless of the column
configuration; action columns use right alignment while semantic conventions
call for centered action groups; status badges default left; composite document
cells stretch or add internal padding so their content starts at a different
position than the header; and CSS overrides in the application duplicate or
counteract the shared table component. This creates visible indentation,
inconsistent header/cell edges, and content movement during interactive states.

## 4. Motivation

Listing tables are the main workspace surface. Columns that share one alignment
rule and one padding scale are easier to scan, stable during sorting/hover, and
consistent with skeletons. Fixing the shared component and removing page CSS
workarounds prevents recurrence across current and future tables.

## 5. Objectives

- Use `DataTableColumn.alignment` as the single authoritative alignment per
  column, inherited by headers, body cells, sortable controls, composite groups,
  and loading skeletons.
- Apply semantic defaults through the exported `dataTableColumnAlignments`
  constants: text/date/person/resource left; numeric right; status/action/
  selection center.
- Correct NexSignVault column definitions to declare alignment explicitly using
  the shared constants.
- Remove CSS overrides that add extra padding, stretch composite cells to full
  width, or force conflicting alignment.
- Update table docs, UX guidelines, skills, and tests.
- Validate with focused unit tests, repository quality gates, and manual visual
  review across themes and viewports.

## 6. Non-Objectives

- Changing table data, sorting, filtering, pagination, or business behavior.
- Redesigning listing pages, navigation, dialogs, or other components.
- Adding new table features or changing the DataTable public contract beyond
  consuming additive alignment types/constants from Nex UI.
- Introducing browser automation or visual-regression tests.

## 7. Requirements

- Every NexSignVault table column has one alignment configuration shared by
  header and cells; no separate header/cell override CSS remains.
- Action/icon-only columns use center alignment; status badge columns use center;
  numeric/size columns use right; text/date columns use left.
- Composite document/person/status/action cells align as one group to the same
  edge as the header, without extra indentation or width-stretch exceptions.
- Sortable header controls keep aligned label/icon grouping and do not shift
  content between sorted states.
- Loading skeleton columns inherit the loaded column alignment and padding.
- NexSignVault consumes the verified updated Nex UI vendor artifact.
- UX guidelines and visual-quality skill state the mandatory rule with correct
  and incorrect examples and reject page-specific alignment workarounds.

## 8. Acceptance Criteria

- Contact, Template, Document, and Envelope tables show consistent header/cell
  alignment for all columns.
- Number columns are right aligned; status and action columns centered; text and
  date columns left aligned.
- Composite cells (document button, file cell, person avatar/name, badges,
  action groups) align with their column edge and show no extra indentation.
- Sorting, hover, focus, active, and loading transitions do not displace header
  or cell content.
- No `envelope-table`/`entity-listing-table` padding or width overrides
  contradict the shared DataTable alignment.
- Focused tests and `pnpm quality`/`make quality` pass; visual self-review is
  recorded with remaining limitations.

## 9. Existing Implementation Analysis

- `ContactTable`, `TemplateTable`, `DocumentTable`, and `EnvelopeTable` build
  `DataTableColumn` arrays. Only `actions` and `size` declare alignment; status
  and other columns omit it.
- Loading columns construct `DataTableLoading["columns"]`; DataTable overrides
  alignment from the real column configuration.
- `src/styles.css` includes `.envelope-table th`, `.envelope-table td`,
  `.entity-listing-table th/td`, compact mobile padding rules, and first-column
  padding overrides. `.document-cell-button` sets `width: 100%` and
  `.document-file-button` sets its own inline padding and flex-start alignment.
- Existing tests cover table rendering, row actions, loading columns, and
  pagination behavior but do not assert shared alignment/class contracts.

## 10. Impact Analysis

Affected files are NexSignVault table column modules, `src/styles.css`, relevant
unit tests, UX/skills/AGENTS documentation, the vendor Nex UI artifact,
`package.json`/lockfile integration, implementation records and changelog. No
business logic or API contracts change.

## 11. Architecture and Design

- Import `dataTableColumnAlignments` from the public `@nex-ui/react` entry in
  all table column factories. Use `alignment: dataTableColumnAlignments.number`
  for size, `status` for status badges, `action` for action columns, and
  `date`/`default` for left-aligned columns.
- Remove alignment duplication in loading column descriptors or keep them
  synchronized with the semantic constants.
- Remove `.document-file-button` and `.document-cell-button` width/padding
  exceptions so the DataTable cell wrapper (`cellContent`) controls group
  alignment; keep only layout-neutral truncation and gap styles.
- Remove `.envelope-table` padding/first-child/compact overrides that conflict
  with DataTable cell padding. Keep non-spacing visual overrides (heights,
  typography, truncation) only when they apply equally to headers and cells.
- Preserve `.table-compact` column hiding only if unchanged and not a padding
  workaround; otherwise remove redundant padding rules.
- Update UX guidelines and visual-quality skill with the mandatory one-column
  alignment rule and correct/incorrect patterns.

## 12. Alternatives Considered

- Adding `headerAlignment` or `cellAlignment` fields was rejected; one
  `alignment` field per column is the authoritative contract.
- Keeping per-page CSS right/left overrides was rejected because composite
  content and loading skeletons can diverge.
- Changing every cell renderer to a custom wrapper was rejected; the shared
  DataTable cellContent flex container already supports alignment once nested
  widths/padding are removed.
- Setting all columns to left was rejected because numeric, status, and action
  columns have established semantic conventions.

## 13. Technical Decisions

- Use `dataTableColumnAlignments` from the shared Nex UI package as the
  semantic source instead of local string literals.
- Center status, action, and icon-only columns; right numeric/size columns;
  left text, date, person, and resource columns.
- Remove CSS that stretches nested controls to 100% or adds extra inline padding.
- Keep existing table row heights and visual density where they do not conflict
  with header/cell alignment; verify compact density manually.

## 14. Implementation Strategy

1. Create this record and the planned changelog entry; coordinate with Nex UI
   IMP-0025.
2. Rebuild/repack Nex UI after IMP-0025 and refresh the NexSignVault vendor
   tarball/lockfile/node_modules.
3. Update table column definitions to use shared semantic alignment defaults.
4. Remove conflicting table CSS overrides and fix composite cell layout.
5. Add focused tests for alignment constants and table markup where feasible.
6. Update docs/skills/AGENTS; run focused tests and quality gates; record
   visual self-review results and limitations.

## 15. Atomic Commit Plan

One NexSignVault commit for vendor artifact refresh, table alignment
configuration, CSS cleanup, tests, docs, record, and changelog, paired with the
separate Nex UI IMP-0025 commit. Runtime Git mutation is prohibited here, so
leave changes unstaged and report boundaries.

## 16. Detailed Implementation

Planned; record verified outcomes after implementation.

## 17. Affected Files and Modules

- `src/modules/contacts/presentation/ContactTable.tsx`
- `src/modules/templates/presentation/TemplateTable.tsx`
- `src/modules/documents/presentation/DocumentTable.tsx`
- `src/modules/envelopes/presentation/components/EnvelopeTable.tsx`
- `src/styles.css`
- related table component tests
- `docs/ux/GUIDELINES.md`, `.github/skills/frontend-accessibility/SKILL.md`, `frontend/AGENTS.md`
- `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`, `package.json`, `pnpm-lock.yaml`
- implementation record/changelog

## 18. Public API and Contract Changes

No NexSignVault API changes. Consumes additive Nex UI `DataTableAlignment` type
and `dataTableColumnAlignments` constant; `DataTableColumn.alignment` remains
the single column alignment prop.

## 19. Dependencies

Refreshes the existing unpublished local `@nex-ui/react` vendor artifact; no
new third-party dependencies.

## 20. Data and State Changes

No data, persistence, or query-state changes.

## 21. Security Considerations

No new network, storage, or trust-boundary behavior.

## 22. Performance Considerations

No runtime complexity changes; alignment constants are static and table CSS
rules are simpler.

## 23. Accessibility Considerations

Semantic table headings, sortable button semantics, and aria-sort remain
unchanged. Consistent alignment improves scanability; action columns retain
accessible names and focus behavior.

## 24. Internationalization Considerations

Localized headings and values remain unchanged; alignment is independent of
language. Long localized names and dates remain in existing bounded wrappers.

## 25. Theme and UI/UX Considerations

Uses Nex UI spacing/color tokens; interactive styling remains token-backed.
Light/dark/system themes and desktop/mobile layouts must be checked manually;
hover/focus/active/sorted states must not shift content.

## 26. Error Handling

No new error handling paths.

## 27. Edge Cases

- Composite document button cells must not stretch to fill the cell; long titles
  still truncate.
- File cells with icon+button must keep one consistent gap and align with the
  header.
- Action groups with two controls (document preview + row menu) must center/right
  align as a group per column configuration.
- Loading skeleton action/status cells must match loaded column alignment.
- Right-aligned numeric size columns with tabular figures must align with their
  headers.
- Compact/envelope tables with hidden columns must maintain alignment for
  remaining columns.

## 28. Unit Testing Strategy

Add/adjust focused tests for table column alignment configuration (exported
constants or column metadata), rendered header/cell `data-alignment` where
available after Nex UI update, composite cells not using width-stretch classes,
and loading/action behavior. Run existing table tests across contact, template,
document, and envelope modules.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

No user-facing workflow changes. The vendor artifact is refreshed in place under
its existing version path per prior local integration practice; lockfile
integrity is refreshed. Requires rebuilt Nex UI.

## 32. Rollback Strategy

Restore previous vendor tarball/lockfile/node_modules, revert table column and
CSS changes, and revert docs/skills/record/changelog. No data migration needed.

## 33. Risks and Mitigations

- Risk of vendor package/lockfile mismatch: repack and reinstall locally, run
  build and tests before final validation.
- Risk of density shifts from removing table padding overrides: inspect
  envelope/contact/template/document tables at desktop/mobile and keep only
  neutral height/typography rules.
- Risk of composite cell alignment regression: verify document file, document
  button, person, status, and action cells manually and add structural tests.
- Risk of hidden action header alignment: use centered action alignment for both
  loading and loaded headers and verify `sr-only` labels do not affect layout.

## 34. Known Limitations

Unit tests cannot verify computed pixel alignment; rendered visual verification
is required and must be recorded. Browser automation remains prohibited. If the
runtime cannot update the vendor installation, report that validation blocker
rather than weakening gates.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Records created; NexSignVault table usage and CSS audited;
  implementation not started.

## 37. Related Resources

- [Nex UI table alignment record](../../../../nex-ui/docs/implementation-plan/0025-table-column-alignment.md)
- [Frontend UX guidelines](../ux/GUIDELINES.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)
- [Quality gates](../engineering/QUALITY_GATES.md)

## 38. Final Outcome

Pending implementation.

## 39. Validation Plan

Run focused table/component unit tests in the affected modules, then
`pnpm lint:styles`, `pnpm lint`, `pnpm typecheck`, and `pnpm quality` (or root
`make quality`). Verify the updated Nex UI vendor artifact is installed and its
version/integrity matches the lockfile. Manually review Contact, Template,
Document, and Envelope tables in light/dark/system themes at desktop and mobile
widths, including long names, truncated titles, badges, action groups, sortable
headers, hover/focus/active states, and loading skeletons. Record observed
results and any uninspected states in sections 29 and 30 and in the final
outcome.
