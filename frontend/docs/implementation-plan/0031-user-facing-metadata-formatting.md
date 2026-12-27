---
id: IMP-0031
title: "User-facing metadata formatting"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations:
  ["nexsignvault/frontend:IMP-0029", "nexsignvault/frontend:IMP-0030"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0031 — User-facing metadata formatting

## 1. Executive Summary

Centralize and correct the presentation of user-facing metadata so file sizes
use human-readable units, file types use meaningful labels instead of raw MIME
types, dates and times use shared locale-aware formatters, pagination summaries
and counts use consistent pluralized translations, and internal document
identifiers are no longer exposed in accessible labels. API records, contracts,
and business rules remain unchanged.

## 2. Background and Context

The frontend displays document metadata in the structured document table and
uses localized presentation copy across listings, pagination, search, and
dashboard surfaces. Internationalization uses i18next resources under
`src/locales/en` and `src/locales/pt-BR`, with typed keys derived from the
English resources and a locale test that enforces key parity across languages.

Earlier records IMP-0029 and IMP-0030 introduced the document table and shared
listing toolbar. Formatting logic remained partially inline in presentation
components and mappers, and metadata presentation still contained legacy copy
and translation parameters.

## 3. Problem Statement

The application exposes technical or incorrectly formatted metadata:

- Document sizes render as exact byte counts with the `metadataBytes` copy.
- Legacy metadata presentation rendered the raw MIME type `application/pdf`.
- Medium date and time formatting is duplicated between the document table and
  the envelope view-model mapper.
- Pagination labels and summary phrasing differ between documents and
  envelopes, including different Brazilian Portuguese range wording, and
  pagination numbers are not locale-formatted.
- Search truncation copy uses a fixed plural form for one match.
- Document action and preview accessible labels include the internal document
  UUID in addition to the user-visible file name.

## 4. Motivation

Metadata should be readable at a glance and consistent across pages. Users
benefit from familiar file-size units, predictable labels such as PDF, locale
correct dates and counts, and accessible labels that describe the resource
without leaking internal identifiers. Centralized formatters prevent the same
value from being formatted differently in different components.

## 5. Objectives

- Add shared presentation formatters for numbers, date and time, file size,
  file type labels, and pagination label construction.
- Format document sizes in human-readable binary units with locale-aware number
  formatting and localized unit labels.
- Map known MIME types to meaningful localized file type labels and never
  display raw MIME types.
- Use one locale-aware date and time formatter for existing medium date/time
  displays.
- Use one shared pagination summary and label builder for document and envelope
  pagination.
- Correct singular and plural copy for count-based metadata.
- Remove internal document identifiers from user-facing accessible labels.
- Add unit tests covering both supported locales and formatting boundaries.
- Preserve original API values, contracts, and existing validation behavior.

## 6. Non-Objectives

- Redesigning listing layouts, table columns, toolbar composition, or dialogs.
- Changing document filtering, sorting, upload validation, or API contracts.
- Introducing a new formatting library or changing the i18n engine.
- Changing envelope reference identifiers, which are user-facing business
  identifiers.
- Adding new metadata fields or new metadata displays beyond replacing
  technical values in existing locations.

## 7. Requirements

- File sizes use appropriate human-readable units.
- MIME types are converted into meaningful labels where shown.
- Dates and times are locale-aware.
- Singular and plural translations are correct in English and Brazilian
  Portuguese.
- Pagination summaries are formatted consistently.
- Internal identifiers are not exposed unless they serve a user-facing purpose.
- Reusable formatters live in the appropriate shared application layer.
- Original backend values and API contracts remain unchanged.
- The existing internationalization infrastructure and typed resources are
  used.
- No hardcoded user-facing strings are introduced.
- Unit tests cover supported locales and formatting boundaries.

## 8. Acceptance Criteria

- Document sizes render as readable units such as B, KiB or MiB using the
  active locale's number formatting.
- Document file type renders as a localized label such as PDF; raw MIME values
  are not displayed.
- Existing created and updated timestamps render through shared locale-aware
  date and time formatting.
- Pagination summaries for documents and envelopes use the same shared
  composition and translation pattern with locale-formatted numbers.
- Count-based copy resolves singular and plural forms correctly in both
  locales; for example Brazilian Portuguese renders one document as one
  singular noun form rather than a plural noun form.
- Accessible document labels use file names rather than internal UUIDs.
- API values, ports, and mock backend behavior remain unchanged.
- Focused unit tests, typecheck, lint, style checks, and available quality
  gates pass; visual self-review is recorded.

## 9. Existing Implementation Analysis

Inspected i18n resources, `use-nexsignvault-translation`, document table and
file cell, document action and preview labels, document pagination, envelope
view-model mapper, envelope pagination, envelope page summary, dashboard
heading date, global search model metadata, locale resources, and related
tests.

Verified behavior:

- `DocumentTable` formats size with `Intl.NumberFormat` plus
  `secondary:documents.metadataBytes` (a bytes suffix) and formats created
  dates with an inline `Intl.DateTimeFormat` using medium date and short time.
- The removed legacy metadata details component displayed raw
  `item.contentType`; the current document table does not show the type.
- `envelope-view-model.ts` duplicates the same medium date/short time
  `Intl.DateTimeFormat` options for updated timestamps.
- `DocumentPagination` and `EnvelopePagination` each hand-build the Nex UI
  `PaginationLabels`, duplicate current-page/page/range translations, and pass
  raw numbers into interpolation. The Brazilian Portuguese range phrases differ
  between the two namespaces.
- `search:status.moreResults` uses a fixed plural noun for a count that can be
  one.
- `secondary:documents` result-count keys now use plural suffixes, while
  legacy `metadataBytes` copy remains in use.
- Document accessible labels and `DocumentPreview` include the document UUID
  in visible translation parameters, and tests assert those identifiers.
- Envelope identifier values such as `NX-2025-084` follow a user-facing
  contract pattern and are displayed intentionally.

## 10. Impact Analysis

Affected presentation modules: shared formatting (new), documents presentation
(table, file cell, row actions, preview, pagination), envelopes presentation
(pagination and view-model mapper), dashboard heading date formatting, and
locale resources for both supported languages. Tests that assert metadata copy
or accessible labels change. No application ports, adapters, validation
schemas, mock backend handlers, or API contracts change.

## 11. Architecture and Design

Create a shared presentation formatting module under
`src/shared/formatting/`:

- `presentation-formatters.ts`
  - locale-aware number formatting using `Intl.NumberFormat`;
  - shared medium date/time formatter using `Intl.DateTimeFormat`;
  - shared long date formatter for the dashboard date line;
  - file-size formatter that selects binary units, formats the numeric value
    with the active locale, and resolves localized unit labels from common
    translation keys;
  - file-type label formatter that maps known MIME types to localized labels
    and returns a localized generic label for unknown types.
- `pagination-labels.ts`
  - constructs Nex UI `PaginationLabels` from shared common pagination
    translation keys, locale-formatted page and range numbers, and one
    entity-specific navigation key.

`DocumentTable` calls the shared date/time and file-size formatters.
`DocumentFileCell` shows the localized file type label beside the name and
exposes it to assistive technology. `envelope-view-model.ts` and the dashboard
heading call the shared date formatters. `DocumentPagination` and
`EnvelopePagination` both call the shared pagination label builder. Document
accessible labels stop interpolating the document identifier and use the
user-visible name.

## 12. Alternatives Considered

- Keeping inline formatters in each component was rejected because duplicate
  date options already exist and pagination labels already diverged between
  pages.
- Using `Intl.NumberFormat` unit style for file sizes was considered, but its
  available units are decimal units while the product copy and filters use
  binary units such as MiB. A shared binary formatter with locale-aware number
  formatting preserves existing copy consistency.
- Deriving file type labels from MIME subtypes programmatically was rejected
  because it can leak awkward technical tokens; an explicit known-map with a
  localized generic fallback is predictable.
- Removing the envelope reference identifier was rejected because envelope
  identifiers follow the user-facing contract pattern and are not internal
  storage identifiers.

## 13. Technical Decisions

- Binary units: B, KiB, MiB, GiB with a maximum of one fraction digit for
  KiB and larger and zero fraction digits for bytes.
- Localized unit labels live in `common:fileSize` translation keys rather than
  hardcoded strings.
- MIME mapping lives in `common:fileTypes`; PDF maps to PDF and unknown types
  map to a localized generic file label.
- Shared date formatting uses medium date and short time options, matching the
  existing display.
- Pagination labels move generic range, page, navigation-button and page-size
  copy into shared `common:pagination` keys; entity-specific navigation labels
  remain in their feature namespaces.
- Counts interpolated into pluralized keys remain numeric so i18next resolves
  plural forms correctly; pagination summaries use locale-formatted strings
  because their placeholders are not pluralized.
- Internal document identifiers are removed from accessible labels; tests
  assert names instead.

## 14. Implementation Strategy

1. Create the implementation record and planned changelog entry; validate
   governance.
2. Add shared formatting modules and focused unit tests.
3. Add shared localization keys and update pluralized search copy and locale
   resources in both languages.
4. Migrate document metadata display, accessible labels, and pagination.
5. Migrate envelope date formatting and pagination, plus dashboard date.
6. Update affected tests and test support translators.
7. Run focused tests, typecheck, lint, style checks, and quality checks.
8. Record visual self-review, finalize the implementation record, and update
   the changelog.

## 15. Atomic Commit Plan

One coherent presentation-and-localization commit covering shared formatters,
metadata display updates, accessible label correction, pagination label
unification, tests, and the implementation record. No unrelated baseline
changes are included.

## 16. Detailed Implementation

Planned; to be replaced with verified outcomes during implementation.

## 17. Affected Files and Modules

- `src/shared/formatting/presentation-formatters.ts` and tests.
- `src/shared/formatting/pagination-labels.ts` and tests.
- `src/modules/documents/presentation/DocumentTable.tsx`.
- `src/modules/documents/presentation/DocumentFileCell.tsx`.
- `src/modules/documents/presentation/DocumentRowActions.tsx`.
- `src/modules/documents/presentation/DocumentPreview.tsx`.
- `src/modules/documents/presentation/DocumentPagination.tsx`.
- `src/modules/envelopes/presentation/mappers/envelope-view-model.ts`.
- `src/modules/envelopes/presentation/components/EnvelopePagination.tsx`.
- `src/modules/dashboard/presentation/components/DashboardIntro.tsx`.
- `src/locales/en/common.json`, `src/locales/pt-BR/common.json`.
- `src/locales/en/secondary.json`, `src/locales/pt-BR/secondary.json`.
- `src/locales/en/envelopes.json`, `src/locales/pt-BR/envelopes.json`.
- `src/locales/en/search.json`, `src/locales/pt-BR/search.json`.
- Document, envelope, pagination, and i18n tests and test support.
- `docs/architecture/ARCHITECTURAL_CONTRACTS.md`, record, and changelog.

## 18. Public API and Contract Changes

No HTTP, validation, or application-port contracts change. New internal shared
formatting exports and translation keys are added; obsolete metadata and
duplicate pagination translation keys are removed. Original API metadata values
remain unchanged in ports, cached data, and requests.

## 19. Dependencies

No new dependencies. The implementation uses standard `Intl` APIs, the existing
i18next resources and typed translation helpers, and the existing Nex UI
pagination label contract.

## 20. Data and State Changes

No persistence, query, or state changes. Display formatting is computed from
validated API values at presentation time.

## 21. Security Considerations

No trust-boundary changes. Removing document UUIDs from accessible labels
reduces unnecessary exposure of internal identifiers. Envelope reference
identifiers remain user-facing contract values.

## 22. Performance Considerations

Formatters are small pure functions; per-render `Intl` construction is already
present and remains bounded. No additional network requests or state updates
are introduced.

## 23. Accessibility Considerations

Accessible action labels use file names rather than UUIDs. File type labels are
visible text and included in assistive text; unit labels are localized. Dates
keep machine-readable `dateTime` attributes. Pagination labels retain
localized accessible names and visible range text.

## 24. Internationalization Considerations

New localized keys are added to both supported locales and checked by the
existing resource parity test. Pluralized keys resolve singular and plural
forms for both languages. Numbers use locale-aware `Intl.NumberFormat` where
copy is not pluralized. Unit labels and file type labels live in translation
resources rather than hardcoded strings.

## 25. Theme and UI/UX Considerations

The only visual additions are the file type label beside the file name and more
readable size text, using existing semantic tokens and typography. No layout,
column, spacing, or theme redesign is introduced. Physical units and dates
remain legible in light, dark, and system themes.

## 26. Error Handling

Formatters accept validated metadata from API schemas. File type mapping falls
back to a localized generic label for unknown MIME values instead of throwing
or exposing raw technical text. Empty or invalid timestamps remain governed by
existing validation contracts.

## 27. Edge Cases

- Sizes below one binary kilobyte remain in bytes with zero fraction digits.
- Values that round up to the next binary unit at one fraction digit are
  promoted to that unit.
- Fractional units use locale decimal separators.
- Unknown MIME types resolve to the generic localized file label.
- Count of one resolves singular translation keys in both locales.
- Pagination numbers use locale grouping, including large totals.
- Document names with equal values remain distinguishable by visible context;
  internal UUIDs are no longer interpolated into accessible labels.

## 28. Unit Testing Strategy

Add tests for shared formatters across English and Brazilian Portuguese:
number formatting, date and time formatting, long dashboard date, file-size
boundaries, unit promotion, and MIME mapping including unknown types. Add
tests for shared pagination label construction using a translation fixture and
locale-formatted range output. Add i18n tests proving singular and plural
resolution for result counts and search truncation copy. Update document tests
to assert human-readable size, localized label behavior, and identifier-free
accessible labels.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Presentation-only change. Routes, search and filter behavior, API contracts,
pagination behavior, and existing actions remain compatible. Translation key
names used by presentation components change internally for shared pagination
labels and obsolete metadata keys are removed.

## 32. Rollback Strategy

Revert the presentation and localization commit. No data migration or contract
change requires rollback.

## 33. Risks and Mitigations

Risk of changed metadata copy affecting tests is mitigated by updating focused
tests and verifying locale parity. Risk of file-size unit mismatch with existing
MiB copy is mitigated by using binary units consistently. Risk of losing
disambiguation in accessible labels is mitigated by retaining the file name
and surrounding row context. Risk of translation key drift is mitigated by
updating both locales together and running the parity test.

## 34. Known Limitations

Rendered visual appearance of the new file type label and size text requires
manual inspection; browser automation remains prohibited. Counts interpolated
into pluralized metadata keep numeric values for correct plural resolution and
therefore do not apply locale grouping; pagination summaries do apply locale
number formatting.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; investigation completed; implementation not
  started.

## 37. Related Resources

- [Business entity listing composition](./0029-business-entity-listing-composition.md)
- [Standardize listing toolbar composition](./0030-standardize-listing-toolbar-composition.md)
- [Architectural contracts](../architecture/ARCHITECTURAL_CONTRACTS.md)
- [Component inventory](../architecture/COMPONENT_INVENTORY.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)

## 38. Final Outcome

Pending implementation.
