---
id: IMP-0045
title: "Async paginated contact selector integration"
repository: nexsignvault/frontend
area: "ux"
type: "feature"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["nex-ui:IMP-0037", "IMP-0044"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0045 — Async paginated contact selector integration

## 1. Executive Summary

Integrate Nex UI `AsyncSelect` into the envelope recipient contact picker and
wire it to standardized paginated contact contracts and MSW APIs. Establish
shared pagination constraint/schema modules, extend the contact API contract
and mock backend with server-side search, status filtering, sorting,
pagination, and simulated latency, update the contact port/adapter, and replace
the recipient picker's full-collection `Select` with a consumer-callback
`AsyncSelect` that pages options on scroll, preserves the selected contact
outside loaded pages, and shows consistent loading/empty/error/retry states.
Update relevant skills to require asynchronous paginated selectors for
backend-backed option collections. No unrelated endpoints or UI are changed.

## 2. Background and Context

- `CreateEnvelopeModal` loads contacts with one unbounded query:
  `listContacts("", "active", signal)` and stores the full collection.
- `RecipientContactPicker` uses Nex UI `Select` with `contacts.map(...)` options;
  it cannot search or paginate server side.
- `contactCollectionSchema` only has `items`; `ContactPort.list` uses
  positional `(search, status, signal)`; `contactApi` sends only search/status;
  the OpenAPI contact list has no pagination or sorting parameters.
- The mock contact controller uses shared `createWorkspaceListOperation`
  (search/status filtering only, no sorting/pagination); the contact MSW handler
  already applies shared mock latency through `wait(request)` but only forwards
  search/status.
- Selector audit: `ContactsPage` and `TemplatesPage` status filters, document
  sort/size filters use small static option lists; workspace/profile controls use
  session/membership data. `RecipientContactPicker` is the only selector that
  consumes a potentially unbounded backend resource collection.
- Nex UI IMP-0037 adds public `AsyncSelect` with debounce, pagination reset,
  stale/duplicate request protection, scroll loading, selected-value
  preservation, states, keyboard accessibility and `loadOptions` callback.

## 3. Problem Statement

The contact picker downloads all active contacts up front, cannot search
remotely, cannot page large contact collections, and couples its option shape to
fully loaded arrays. Contact list contracts are not paginated or sortable, and
the mock endpoint cannot simulate the future backend's search/sort/page
semantics for selector integration.

## 4. Motivation

Remote searchable pagination keeps selector payloads bounded, supports large
workspaces, and lets MSW and a future backend satisfy the same contracts without
component changes. A shared pagination contract prevents resource-specific
duplication and keeps loading/error/empty behavior consistent with Nex UI.

## 5. Objectives

- Add shared pagination constraints and generic request/response validation
  schemas in workspace contracts/validation packages.
- Extend the contact API contract, runtime schemas, OpenAPI, mock controller and
  MSW handler with standardized `page`, `pageSize`, `search`, `sortBy`,
  `sortOrder`, `status` and paginated response fields.
- Implement realistic mock contact search (case/accent-insensitive), status
  filtering, deterministic sorting, page slicing, clamped page, totals and
  existing mock latency behavior.
- Update the frontend contact port and HTTP adapter to accept a standardized
  contact list query and return paginated collections; preserve existing
  contacts-page usage without unrelated UI changes.
- Integrate Nex UI `AsyncSelect` into `RecipientContactPicker` using a
  `loadOptions` callback that calls the existing contact port,
  `paginationConstraints` page size, localized searching/status/empty/error
  labels, selected contact preservation (`selectedOption`), disabled/loading
  states and consistent empty/error/retry behavior.
- Ensure options are not duplicated and stale/superseded requests do not
  corrupt results (delegated to AsyncSelect generation/abort guards).
- Update existing skills to require asynchronous paginated selectors whenever
  options originate from potentially unbounded backend collections.
- Add focused unit tests for contracts, validation, mock controller/handlers,
  adapter and selector integration; run applicable quality gates and record
  results/limitations.

## 6. Non-Objectives

- Changing unrelated endpoints (documents, templates, envelopes, search).
- Changing contact page pagination UI or adding new pages.
- Changing envelope creation form validation, recipient email semantics, or
  other unrelated functionality.
- Adding HTTP transport logic to components or new component libraries.
- Adding E2E, browser automation or visual-regression infrastructure.

## 7. Requirements

- Shared `paginationConstraints` centralizes defaults/limits: minimum/default
  page, maximum safe page, minimum/default/maximum page size, page-size options,
  search maximum, sort order values/default.
- Validation exports generic pagination query fields/factory and generic
  paginated response schema exposing `items`, `page`, `pageSize`, `totalItems`,
  `totalPages`; contact schema uses them.
- Contact list query accepts `search` (trimmed, max length), `status`
  (`all|active|archived`, default `all`), `page`/`pageSize` coerced integers
  with shared bounds, `sortBy` (`name|email|company|updatedAt|createdAt`,
  default `updatedAt`) and `sortOrder` (`asc|desc`, default `desc`); unknown
  fields rejected.
- Contact collection response requires paginated fields and validates items.
- OpenAPI `/v1/contacts` GET documents all query params and the paginated
  `ContactCollection` schema with descriptions; generated contract types are
  refreshed and deterministic.
- Mock contact list validates query scope, returns 403 for invalid workspace,
  422 for invalid query, filters status/search, sorts deterministically with ID
  tie-breaker, clamps page to available pages, returns totals and keeps the
  existing mock latency wait contract.
- `ContactPort.list` accepts the standardized query object + signal; adapter
  serializes all query params and validates paginated responses; existing
  contacts page hook supplies the shared defaults/status/search semantics.
- `RecipientContactPicker` uses public `@nex-ui/react` `AsyncSelect`; loadOptions
  calls `listContacts` with search, `status: "active"`, page, pageSize from
  `paginationConstraints`, default sortBy/sortOrder and abort signal; maps
  contact items to `{value:id,label:name (email),description?}`; preserves
  selected contact from current recipient email using `selectedOption` even
  when not in loaded page; uses localized labels/empty/loading/error/retry/
  search copy; no full collection download.
- Skills (`frontend-architecture`, `visual-quality`, `mock-backend`) require
  asynchronous paginated selectors for backend-backed unbounded option
  collections and forbid downloading all resources to populate a select.
- No component changes are required when MSW is replaced with a backend
  implementing the same API contract.

## 8. Acceptance Criteria

- Contact list API schema/OpenAPI/mock handler supports server search, status
  filtering, sorting, pagination and latency with tested semantics.
- Recipient picker uses AsyncSelect with the contact port callback, performs
  API searches, loads next page on scroll, displays loading/empty/error/retry
  states, preserves selected contact, and avoids duplicate/stale requests.
- Existing contact creation/update flows and recipient email manual entry remain
  intact; no unrelated endpoints/UI change.
- Shared pagination constraints/schemas are exported and reused by contacts.
- OpenAPI generation check and focused contract/validation/mock/frontend tests
  pass; applicable style/design/agents/skills/type checks run (full quality
  blockers reported honestly if pre-existing).
- Skills updated; plan/changelog updated with actual results and visual
  verification limitation recorded.

## 9. Existing Implementation Analysis

- `packages/contracts/src/envelopes/envelope-list-constraints.ts` owns envelope
  pagination constants; no shared pagination module exists.
- `packages/validation/src/contacts/contact-schemas.ts` defines contact record,
  create/update schemas and `contactCollectionSchema` with only `items`.
- `contact-controller.ts` list uses `createWorkspaceListOperation` with
  `getSearchText`, `getStatus`, `unfilteredStatus`, `parseCollection`; no
  sorting/pagination; returns parsed `{items}`.
- `contact-handlers.ts` GET forwards `search`/`status` positionally and awaits
  `wait(request)` latency; tests in `workspace-resource-handlers.test.ts`
  assert list results and latency uses `NO_LATENCY`.
- `contact-api.ts` sends `/api/v1/contacts?search=&status=` and validates old
  collection schema; `contact-api.test.ts` uses shared
  `workspace-resource-adapter-test-helpers.ts` expecting positional list and
  `{items: [...]}`.
- `CreateEnvelopeModal` `useRecipientContactPicker` uses React Query with key
  `["contacts","envelope-recipient",workspaceId]`, calls `listContacts("","active",
signal)` once, returns `contacts`, pending/error/retrying state.
- `RecipientContactPicker` maps all contacts to `Select` options and resolves
  selection by email.
- `RecipientContactPicker.test.tsx` tests full loading/selection/error/retry
  via `CreateEnvelopeModal`; `AppOverlayLayers.test.tsx` mocks listContacts
  response `{items: []}`.
- `AsyncSelect` exists in Nex UI source (IMP-0037); the local vendor artifact
  must be refreshed from a verified Nex UI build before NSV can import it.
- `openapi` contract tests require descriptions on every operation parameter/
  response/schema property and generated TypeScript freshness.

## 10. Impact Analysis

Affected: contracts pagination module/exports and envelope-list constraint reuse;
validation pagination module/contact schemas and tests; `contracts/openapi/
envelopes.yaml` + generated types; mock-backend shared pagination helper,
contact controller, contact handler, and tests; frontend contact port/adapter/
hook and tests; `CreateEnvelopeModal` contact picker hook; `RecipientContactPicker`
and tests; vendor artifact/lockfile; skills and architecture/async docs; record/
changelog. No document/template/envelope list behavior or other UI changes.

## 11. Architecture and Design

- Shared pagination contract lives in `@nexsignvault/contracts` (constraints)
  and `@nexsignvault/validation` (query/response schema factories + types).
- Contact `listContactsQuerySchema` composes shared pagination fields with
  resource filter/status and sortBy enum; response uses shared generic factory.
- Mock contact controller validates query via the shared schema, loads workspace
  contacts through its store, applies shared search normalization/compare/page
  helper, and returns a validated paginated collection. MSW handler converts URL
  query params to a query object and forwards it unchanged; existing latency
  handling remains at the handler boundary.
- Frontend `ContactPort.list(query, signal)` accepts standardized query; HTTP
  adapter serializes all fields and validates paginated responses. React Query
  in `CreateEnvelopeModal` is replaced by `AsyncSelect` `loadOptions` in the
  picker. AsyncSelect owns debounce/pagination reset/stale request guards and
  calls the port with query + signal. Selected contact metadata is derived from
  recipient email and passed as `selectedOption` so selection survives search
  pages.
- No component changes are needed when swapping MSW for a backend implementing
  the documented contract.

## 12. Alternatives Considered

- Continuing to download all contacts and filtering in `Select` was rejected;
  violates bounded selector requirement and cannot scale.
- Implementing a custom contact dropdown in NexSignVault was rejected; use Nex UI
  `AsyncSelect`.
- Changing all resource endpoints to the new pagination contract in this task
  was rejected to keep scope focused and avoid unrelated functionality.
- Keeping positional port arguments was rejected; the standardized request
  object keeps contract defaults and new query fields consistent.

## 13. Technical Decisions

- Shared `paginationConstraints` with `defaultPage=1`, `defaultPageSize=25`,
  `minimumPage=1`, `maximumPagePage=MAX_SAFE_INTEGER`, `minimumPageSize=1`,
  `maximumPageSize=100`, `maximumSearchLength=120`, pageSizeOptions
  `[10,25,50,100]`, sortOrders `["asc","desc"]`, default sort order `"desc"`.
- Generic `createPaginatedQuerySchema`/`createPaginatedResponseSchema` and
  `PaginatedCollection<T>` type exported from validation.
- Contact list query: `search?`, `status` default `all`, `page`, `pageSize`,
  `sortBy` default `updatedAt`, `sortOrder` default `desc`.
- Search normalization: Unicode NFD remove combining marks + lowercase en
  (matching envelope behavior); fields `name email company`.
- Sort comparator uses shared value comparison with ID ascending tie-breaker and
  requested direction for primary value.
- Page clamping: `page = min(requestedPage, max(totalPages, 1))`;
  `totalPages = ceil(totalItems / pageSize)`.
- Modal close/retry states are delegated to AsyncSelect React Query? No: the
  picker passes `listContacts` callback through `loadOptions`; AsyncSelect owns
  request abort/generation, states and retry labels; manual email entry remains
  independent. `CreateEnvelopeModal` no longer performs a full contact query.
- Vendor artifact refreshed after Nex UI quality; no changes to AsyncSelect API
  unless verification reveals a blocker.

## 14. Implementation Strategy

1. Create/validate this record and planned changelog entry.
2. Verify Nex UI quality/build for AsyncSelect; repack vendor artifact into
   NexSignVault and install offline.
3. Add shared pagination contracts/validation modules and contact query/
   response schemas; update OpenAPI contact list/collection and regenerate
   contract types.
4. Add mock-backend shared search/sort/pagination helper; refactor contact
   controller and handler; update/add mock tests.
5. Update frontend contact port/adapter, contacts page query hook, and tests;
   integrate AsyncSelect into RecipientContactPicker/CreateEnvelopeModal;
   update picker/modal/overlay tests and add search/pagination/state tests.
6. Update skills/architecture/async docs.
7. Run focused tests/checks and quality gates; update record/changelog with
   actual results and visual limitation.

## 15. Atomic Commit Plan

One NexSignVault feature commit covering contracts/validation/mock/API/contact
selector/tests/docs/vendor artifact and record/changelog. Runtime Git mutation
prohibited; leave changes unstaged and report the boundary. Nex UI source is
unchanged in this task; vendor refresh is part of the same NSV integration.

## 16. Detailed Implementation

Planned; record verified outcomes after implementation.

## 17. Affected Files and Modules

- `packages/contracts/src/pagination/pagination-constraints.ts`, contracts
  index/package exports, envelope-list constraint reuse
- `packages/validation/src/pagination/pagination-schemas.ts`,
  `packages/validation/src/contacts/contact-schemas.ts`, index/package exports
- `contracts/openapi/envelopes.yaml`,
  `packages/contracts/src/generated/envelopes.generated.ts`
- `packages/mock-backend/src/shared/application/collection-query.ts`,
  `packages/mock-backend/src/contacts/application/contact-controller.ts`,
  `packages/mock-backend/src/contacts/adapters/http/contact-handlers.ts`, tests
- `src/modules/contacts/application/contact-port.ts`,
  `src/modules/contacts/adapters/http/contact-api.ts`,
  `src/modules/contacts/presentation/use-contact-collection.ts`, tests
- `src/modules/envelopes/presentation/components/CreateEnvelopeModal.tsx`,
  `RecipientContactPicker.tsx`, `RecipientField.tsx` types, and tests
- `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`, `pnpm-lock.yaml`
- skills/docs, record and `CHANGELOG.md`

## 18. Public API and Contract Changes

Contact list operation gains standardized pagination/sorting query params and
paginated response fields in OpenAPI/runtime validation; `ContactPort.list`
accepts the standardized query object and returns a paginated collection.
Shared contracts/validation modules add public pagination exports. No other
public API or endpoint changes.

## 19. Dependencies

Uses existing workspace packages; refreshes existing local Nex UI vendor
artifact; no new external dependency.

## 20. Data and State Changes

No persistence schema changes. Contact controller reads existing contact store
and computes paginated responses; frontend removes the full contact query cache
for the recipient picker and uses AsyncSelect's internal request state.

## 21. Security Considerations

Contact search stays workspace-scoped via the existing workspace header and
adapter/storage isolation; query validation rejects unknown/unbounded params;
no client-side collection download; existing error normalization preserved.

## 22. Performance Considerations

Server-side search/filter/sort/pagination bounds responses to page size ≤100;
AsyncSelect debounces searches, aborts superseded requests and prevents
duplicate concurrent page requests; no full-list fetch in the selector.

## 23. Accessibility Considerations

AsyncSelect provides labelled search combobox/listbox active-descendant
semantics, keyboard arrows/Home/End/Enter/Escape, disabled skipping, focus
restoration, loading/empty/error/loading-more live announcements and retry
controls. Selected contact display and manual recipient email remain
accessible and associated.

## 24. Internationalization Considerations

All picker/search/empty/loading/error/retry labels are localized through
existing locale namespaces (en/pt-BR) with new keys where needed; contact names
and emails remain data. No hardcoded product copy in components except
overridable generic defaults in Nex UI.

## 25. Theme and UI/UX Considerations

The picker consumes Nex UI `AsyncSelect` styling/tokens (Popover, compact
padding, typography, radius, light/dark theme support, collision-aware
positioning, match-anchor width). Existing envelope modal layout and email field
remain unchanged; the select is full width within its form field.

## 26. Error Handling

Invalid query returns stable 422 ValidationFailed; invalid workspace returns
403; persistence errors propagate through existing error handling. Frontend
AsyncSelect displays load errors with Retry; manual recipient email remains
usable when contact loading fails. Superseded/aborted requests never set errors.

## 27. Edge Cases

- Search with accents/case returns normalized matches; empty search returns
  first page; resultless search shows empty state.
- Page beyond total clamps to last available page; totalPages=0 for empty
  collection.
- Selected contact not in current search page remains displayed; new search
  does not clear the editable email.
- Duplicate scroll events and rapid typing do not duplicate requests; aborted
  requests do not overwrite newer results.
- Disabled/archived contacts excluded via `status=active`; manual email entry
  remains available if contact lookup fails.
- Existing contacts page behavior still uses the contact port with the new
  query shape and paginated response.

## 28. Unit Testing Strategy

Add/update unit tests for shared pagination schemas (defaults/bounds/invalid
fields), contact schema/OpenAPI contract, mock controller (search/status/sort/
pagination/page clamp/totals/workspace errors), mock handler query parsing and
latency-preserving behavior, contact API adapter query serialization/response
validation, contacts hook/page behavior, and RecipientContactPicker integrated
with AsyncSelect (initial load, API search debounce, page load on scroll,
selected value preservation, loading/empty/error/retry, no full collection
fetch). Run existing envelope modal tests adapted to the new picker behavior.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Contact list endpoint becomes paginated while preserving record shape and
status/search semantics; containers must use paginated response fields. The
contact picker requires the refreshed Nex UI vendor build exposing AsyncSelect.
No other endpoints/UI changed. A backend implementing the OpenAPI/runtime
contract can replace MSW without component changes.

## 32. Rollback Strategy

Revert the contract/validation/mock/frontend/selector/test/docs/vendor changes;
restore previous contact port response/query shape. No data migration needed.

## 33. Risks and Mitigations

- Risk of contract/test breakage across contacts: update schemas, OpenAPI,
  controller/handler, adapter, hook and tests together.
- Risk of AsyncSelect vendor mismatch: run Nex UI quality, pack/install vendor,
  then typecheck focused NSV modules first.
- Risk of losing selected recipient when searching: derive selectedOption from
  recipient email and test selected contact outside loaded page.
- Risk of duplicate/stale requests: rely on AsyncSelect guards and add tests for
  rapid search/scroll.
- Risk of pre-existing NSV quality debt blocking full gate: run focused checks
  and report blockers honestly without suppression.

## 34. Known Limitations

No browser/visual inspection is available in this headless session; rendered
AsyncSelect/modal geometry, focus, scroll loading and light/dark themes remain
uninspected. MSW latency uses the existing mock-only configuration and is not
validated in a browser. Full NSV quality may remain blocked by pre-existing
unrelated debt.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Audit completed; record created; implementation not started.

## 37. Related Resources

- [Nex UI AsyncSelect record](../../../../nex-ui/docs/implementation-plan/0037-async-searchable-select.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Async feedback](../engineering/ASYNC_FEEDBACK.md)
- [Architectural contracts](../architecture/ARCHITECTURAL_CONTRACTS.md)

## 38. Final Outcome

Pending implementation.

## 39. Validation Plan

Run focused package tests:
`pnpm --filter @nexsignvault/contracts test` / `generate:check`,
`pnpm --filter @nexsignvault/validation test`,
`pnpm --filter @nexsignvault/mock-backend test`.
Run frontend focused tests for contacts API/hook/pages and envelope
`RecipientContactPicker`/`CreateEnvelopeModal` plus app overlay tests. Run
`pnpm lint:styles`, `pnpm design:check`, `pnpm agents:check`,
`pnpm skills:check`, `pnpm implementation:validate`, touched-file Prettier,
`pnpm typecheck`, and attempt `pnpm quality` (record pre-existing blockers
honestly). Verify no full-contact collection query remains in the recipient
picker; confirm selected contact preservation and MSW search/filter/sort/page/
latency behavior via tests. If browser inspection is available, manually inspect
the envelope modal selector in light/dark themes at narrow/wide widths and
loading/error/empty/selected states; otherwise record
`Visual gate: NOT VERIFIED — browser inspection unavailable` and list uninspected
states. Update sections 29/30 and changelog with actual results.
