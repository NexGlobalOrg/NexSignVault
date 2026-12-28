---
id: IMP-0006
title: "Advanced envelope collection controls"
repository: nexsignvault/frontend
area: "envelope-collections"
type: "feature"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-24
related_implementations:
  - "nex-ui:IMP-0005"
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: true
affected_versions:
  - "@nexsignvault/web@0.1.0"
  - "@nex-ui/react@0.6.0"
---

# IMP-0006 — Advanced envelope collection controls

## 1. Executive Summary

Correct the Envelopes Filters action and align its collection UI, canonical
contract, and mock backend around controlled multi-status filtering,
server-side search/sort/pagination, and reusable Nex UI components.

## 2. Background and Context

The Envelopes listing already requests workspace-scoped pages through
TanStack Query and a canonical OpenAPI endpoint. The table is application-owned
and also appears in the dashboard. The mock backend uses MSW, controllers, use
cases, a workspace repository port, and a Dexie-backed state store.

## 3. Problem Statement

The Filters button currently toggles the All/In progress quick-filter state;
its unit tests codify that incorrect behavior. The list contract accepts one
status only, page size is fixed at 20, no table sort controls are exposed, and
the initial demo fixture contains only five envelopes.

## 4. Motivation

Advanced controls need independent draft and applied state, while the mock
endpoint should behave like the future remote API rather than filtering a page
in the browser.

## 5. Objectives

- Open a dedicated, anchored, accessible filter panel without changing queries.
- Apply or discard draft status selections and expose removable active chips.
- Synchronize quick-filter shortcuts with one applied status collection.
- Support repeated status parameters, validated page size, server search and
  deterministic sorting before page slicing.
- Add controlled Nex UI table and pagination primitives and consume them via
  the versioned public package artifact.
- Seed enough deterministic synthetic records for multiple default pages
  without replacing persisted user records.
- Update unit tests, OpenAPI-generated contracts, agent guidance, records,
  changelogs, and Graphify.

## 6. Non-Objectives

Do not invent participant, date, expiration, owner, or document-type filters
not supported by the current envelope contract. Do not add a production Go
backend, global-search redesign, cursor pagination, row selection, browser
automation, URL routing, or external table library.

## 7. Requirements

Preserve workspace isolation, RFC 9457 validation errors, query cancellation,
existing mock latency, skeleton loading, localization, strict TypeScript,
source architecture, and unit-test-only governance. The query order is
workspace scope, validation, search and filters, deterministic sort, total
count, then page selection.

## 8. Acceptance Criteria

Filters opens independently; checkbox edits do not query until Apply; cancel
discards edits; quick tabs and status chips reflect one applied state; status
values use OR semantics, search and status combine with AND; page, page size,
sort, search, and filters are part of the query key; backend totals and rows
reflect filtering before sorting and pagination; fresh and existing mock
workspaces gain safe synthetic pagination data.

## 9. Existing Implementation Analysis

`EnvelopeListToolbar.tsx` maps the Filters button to `toggleProgressFilter`,
and its tests expect this. `use-envelope-state.ts` holds one `EnvelopeFilter`,
page, and debounced search, and fixes page size at 20. The adapter serializes a
scalar `status`. The MSW handler uses `Object.fromEntries`, which would discard
repeated query values. The use case loads one workspace state, filters and
sorts before slicing, and currently clamps an out-of-range page. The current
demo seed has five records.

## 10. Impact Analysis

Changes affect the canonical `contracts/openapi/envelopes.yaml`, generated
contracts and runtime validation, mock backend query and seed behavior,
envelope application state and presentation, dashboard table composition,
English and Portuguese resources, styles, unit tests, public Nex UI artifact,
engineering docs, agents/skills, implementation records, changelog, and
Graphify.

## 11. Architecture and Design

Nex UI owns generic controlled presentation. The envelope feature owns applied
status, search, sort, page, and page-size state and query keys. The toolbar
owns only transient panel visibility and draft status values. The HTTP adapter
serializes normalized query state; MSW preserves repeated values; validation
normalizes them; the use case applies OR within status and AND with search.

## 12. Alternatives Considered

Keeping Filters as a second quick tab preserves the defect. Updating query
state on every checkbox click violates explicit draft/apply behavior. Sorting
or filtering the current page in React is incorrect for remote collections.
Adding unsupported fields would present nonfunctional controls. A cursor API
does not match numbered-page and total-count requirements.

## 13. Technical Decisions

Use repeated canonical status values and preserve one scalar request as a
one-element status collection at validation. Page size defaults to 25 and
offers 10, 25, 50, and 100. Keep `sortOrder` as the existing canonical field.
Use the existing page/index navigation state rather than introduce URL state
without a router. The mock store remains workspace-scoped and in-memory query
execution is documented as a demo limitation.

## 14. Implementation Strategy

Add records first; implement Nex UI APIs and tests; build and pack the next
local package version; update OpenAPI and regenerate contracts; implement
validation, serializer, handler, use case, and additive deterministic fixtures;
integrate query state, toolbar, table, pagination, locales, and unit tests;
update policies and Graphify; run focused and full quality checks.

## 15. Atomic Commit Plan

Planned boundaries are Nex UI primitives, canonical collection and mock-backend
semantics, envelope UX integration, and governance/documentation. Nex UI has
pre-existing mixed changes and NexSignVault has no Git commit baseline; no
commit will include unrelated changes or an invented baseline.

## 16. Detailed Implementation

The controls, canonical contract, mock API behavior, reusable Nex UI
components, integration, and unit coverage are implemented. The mock seed now
contains 30 deterministic records for fresh workspaces. Existing workspaces
receive one versioned additive migration that inserts only absent reserved
fixture IDs, preserves their current records and sequence, and does not restore
fixtures removed after migration.

## 17. Affected Files and Modules

Expected areas include `contracts/openapi/`, `frontend/packages/contracts/`,
`frontend/packages/validation/`, `frontend/packages/mock-backend/`,
`frontend/src/app/`, `frontend/src/modules/envelopes/`,
`frontend/src/modules/dashboard/`, `frontend/src/locales/`,
`frontend/src/styles.css`, frontend docs and skills, and the local Nex UI
package artifact.

## 18. Public API and Contract Changes

The collection status query becomes repeatable; scalar wire requests remain
accepted as one value. The existing page, pageSize, sortBy, sortOrder, totals,
workspace summary, and Problem Details response shape remain canonical.

## 19. Dependencies

No new frontend library is planned. NexSignVault consumes the versioned local
Nex UI tarball using its existing package integration workflow. OpenAPI
generation remains owned by `@nexsignvault/contracts`.

## 20. Data and State Changes

Applied collection state includes statuses, search, sort field/direction,
page, and page size. Draft statuses remain local to the toolbar until Apply.
New seed records are deterministic and appended only when their reserved IDs
are absent; existing records and sequence state are preserved.

## 21. Security Considerations

Every query remains explicitly workspace-scoped and validated before the use
case. Search and sort use allowlisted fields. No user-sensitive values are
added to URLs or logged.

## 22. Performance Considerations

Only the selected page crosses the HTTP response boundary. The current Dexie
adapter stores one workspace object and must read that bounded mock snapshot
before applying predicates; this does not represent indexed production-database
scalability.

## 23. Accessibility Considerations

The filter surface uses named dialog semantics, existing Popover focus
management, checkbox-group labels, Escape/outside dismissal, and focus
restoration. Sortable headers expose `aria-sort`; pagination labels and
current-page state are localized.

## 24. Internationalization Considerations

New button, status, chip, count, range, page-size, empty, and accessibility
copy is added in English and Brazilian Portuguese. API values remain canonical
status identifiers, never localized labels.

## 25. Theme and UI/UX Considerations

Use Nex UI semantic tokens, the existing anchored Popover placement strategy,
bounded internal scrolling, responsive wrapping, and the existing product
table styles. Keep loading and cached-row behavior distinct.

## 26. Error Handling

The controller returns the established validation Problem Details for invalid
query values. Adapter transport and response failures continue through the
existing normalized error path; retry remains owned by the application.

## 27. Edge Cases

Cover empty and partially populated pages, out-of-range correction, page-size
changes, duplicate and reordered statuses, all-status selection, quick-filter
matching, empty search, accent-insensitive matching, repeated URL parameters,
workspace isolation, and additive seed initialization.

## 28. Unit Testing Strategy

Add focused Vitest tests for component interactions, query normalization and
keys, repeated-parameter serialization, schema defaults/rejections, status
OR/search AND semantics, deterministic sorting, counts-before-pagination,
out-of-range responses, and additive workspace fixture seeding. Browser
automation and integration suites remain prohibited.

## 29. Actual Unit Test Results

The mock-backend package passes all 42 unit tests across six test files,
including fresh-workspace seeding, collision preservation, one-time migration,
and deleted-fixture persistence. The complete frontend coverage run reports
92.26% statements, 92.25% lines, 94.55% functions, and 85.08% branches; all
configured package thresholds pass.

## 30. Quality Gate Results

- NexSignVault frontend `pnpm quality`: passed, including governance, lint,
  documentation checks, formatting, typecheck, architecture, duplication,
  dead-code checks, unit coverage, and production build.
- OpenAPI contract regeneration check:
  `pnpm --filter @nexsignvault/contracts generate:check` passed.
- Mock backend package typecheck and unit tests passed.
- Frontend coverage: 92.26% statements, 92.25% lines, 94.55% functions, and
  85.08% branches; configured thresholds passed.
- Nex UI `pnpm quality`: passed with 143 tests and 93.62% statements, 93.72%
  lines, 90.70% functions, and 85.75% branches.
- Graphify refresh and freshness verification are recorded after the final
  source update.

## 31. Migration and Compatibility

Single-status HTTP requests remain accepted. Generated consumers use the new
array form for multiple statuses. Existing workspace data is retained; new
demo fixtures are appended without replacing records.

## 32. Rollback Strategy

Revert only task-owned changes through normal history when a safe baseline
exists. Never reset, stage, or commit unrelated pre-existing workspace data.

## 33. Risks and Mitigations

The primary risks are query-key instability, repeated-parameter loss, and
accidentally replacing user data during fixture growth. Normalize status
ordering, test the full HTTP-to-use-case query contract at unit boundaries,
and append only reserved, absent fixture IDs.

## 34. Known Limitations

The mock backend reads its complete workspace state from one Dexie row and
filters in memory. URL synchronization is not added because navigation is
owned by an internal section state rather than a routing library. Only status
filters are exposed because other envelope filter fields are absent from the
canonical model.

## 35. Implementation Deviations

Existing workspaces receive a versioned additive fixture migration rather than
being reseeded. This preserves user-owned data and sequence state while making
the additional demo pages available to workspaces created before the expanded
fixture set.

## 36. Implementation Progress

- Added independent draft/apply status filtering, synchronized quick filters,
  removable applied-filter chips, remote search, sorting, page-size selection,
  and pagination recovery.
- Added reusable controlled Nex UI table and pagination primitives and
  integrated them through the versioned `@nex-ui/react@0.6.0` package.
- Updated OpenAPI and regenerated the TypeScript contracts; repeated status
  query values are preserved end to end and validated before use.
- Expanded the deterministic demo set from five to 30 records. Fresh
  workspaces use the full set; existing workspaces are upgraded once without
  overwriting user data or restoring deleted reserved fixtures.
- Added and updated focused unit tests, completed both repositories' quality
  pipelines, and verified contract generation.
- NexSignVault Graphify was refreshed after the final migration change and
  passed its freshness check; Nex UI Graphify had already been refreshed and
  checked.

## 37. Related Resources

- `contracts/openapi/envelopes.yaml`
- `frontend/docs/architecture/ARCHITECTURAL_CONTRACTS.md`
- `frontend/docs/engineering/ASYNC_FEEDBACK.md`
- `frontend/.github/skills/frontend-architecture/SKILL.md`
- `frontend/.github/skills/frontend-mock-backend/SKILL.md`
- `nex-ui:IMP-0005`

## 38. Final Outcome

Advanced envelope filters and remote collection controls are complete across
the API contract, mock backend, application state, UI, and Nex UI component
package. Existing persisted workspace data remains authoritative during seed
upgrades. Both quality pipelines, contract generation verification, unit tests,
and coverage thresholds passed. The mock backend's single-row Dexie storage
and in-memory filtering remain demo-only scalability limitations.
