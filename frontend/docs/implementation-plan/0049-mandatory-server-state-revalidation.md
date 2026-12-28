---
id: IMP-0049
title: "Mandatory server-state revalidation policy"
repository: nexsignvault/frontend
area: "data-revalidation"
type: "refactor"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["IMP-0043", "IMP-0045", "IMP-0048"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0049 — Mandatory server-state revalidation policy

## 1. Executive Summary

Establish and enforce a mandatory server-state revalidation policy for the
NexSignVault frontend. Every successful server-managed mutation must invalidate
and refetch all affected queries through the API layer using centralized query
keys and mutation-to-resource policies. Remove ad-hoc invalidation and direct
cache writes, migrate contacts and templates from the bounded local collection
cache to React Query so every resource shares one observable query/revalidation
model, preserve active search/filter/sort/pagination controls, adjust pages only
when the server reports an invalid page, show loading feedback while affected
data refreshes, and keep mutation failure handling independent from refetch
failure handling. Add unit tests, update skills/AGENTS/canonical documentation,
and record actual validation results.

## 2. Background and Context

Current server-state mutations are handled inconsistently:

- Envelopes use React Query with `envelopeQueryKeys`; creation invalidates the
  envelope workspace root and resets filters/search/navigation in
  `useEnvelopeCreate`.
- Documents use React Query with inline `["documents", workspaceId, ...]` keys;
  upload/rename/duplicate/delete each invalidate a workspace prefix directly in
  `use-document-library.ts`.
- Contacts and templates use the custom `useScopedCollectionQuery` local cache;
  successful mutations call `reload()` only for the current scope, leaving
  other cached filter/search scopes stale and mixing mutation and refetch errors.
- Global search uses `globalSearchQueryKeys` but is not revalidated after
  envelope mutations.
- Session preference updates use `queryClient.setQueryData` to overwrite the
  session cache directly instead of revalidating through the session endpoint.
- Loading indicators differ by resource; some tables expose `isFetching`/aria-busy
  while documents/contacts/templates do not.
- The API supports paginated contacts and documents, while current contact UI
  uses fixed maximum page size and preserves search/status; templates use
  search/status. Envelope and document pages already reconcile server-clamped
  pages.

## 3. Problem Statement

There is no single mandatory policy governing mutation revalidation. Some
mutations refresh only the current local scope, some write cache directly, and
some affected resources (global search, cached alternate filters, dashboard
queries) are not revalidated. Refetch failure and mutation failure are coupled in
contacts/templates, active controls can be reset by handlers, and loading state
during background revalidation is incomplete.

## 4. Motivation

A centralized revalidation contract guarantees that all displayed server-managed
data—tables, cards, dashboards, counters, and detail views—reflects confirmed
backend mutations. It prevents stale filters/search results and simulated local
updates, keeps mutation success independent from refetch failure, preserves
user work in list controls, and gives tests and reviewers one enforceable
policy rather than per-page behavior.

## 5. Objectives

- Define centralized server query keys for session, envelopes, documents,
  contacts, templates, and global search.
- Define one mutation-to-resource revalidation policy and a shared revalidation
  helper that invalidates and refetches affected queries while catching refetch
  failures independently from mutation success.
- Apply the policy to every existing mutation: envelope creation; document
  upload, rename, duplicate, deletion; contact create, update, duplicate,
  archive/restore; template create, update, duplicate, publish/archive; session
  preference update.
- Migrate contacts and templates from `useScopedCollectionQuery` to React Query
  using the centralized keys, preserving filter/search controls and background
  refresh behavior; remove obsolete local cache code.
- Revalidate global search after envelope mutations and dashboard/counter
  queries via the shared envelope workspace root; do not globally reload
  unrelated resources.
- Preserve active filters, search terms, sorting, pagination, and page size
  across successful mutations. Adjust the requested page only when a server
  response reports a clamped/invalid page after mutation. Remove envelope-create
  filter/search resets that violate preservation.
- Expose/refetch loading state (`isFetching`/aria-busy and active mutation
  loading) while affected data revalidates, without replacing cached rows.
- Handle mutation failure and refetch failure independently: a failed refetch
  never turns a successful mutation into a failure; a failed mutation does not
  trigger revalidation.
- Add unit tests for centralized keys/policy, revalidation behavior, mutation
  success/failure, refetch failure, control preservation, page reconciliation,
  and independent error states; add a source-level governance check to prevent
  direct invalidation/cache writes outside the central policy where practical.
- Update canonical async-feedback docs, AGENTS files, module instructions, and
  existing skills to require the policy for future mutations.
- Record actual validation results in the record and changelog.

## 6. Non-Objectives

- No backend/API contract or mock endpoint changes.
- No new pagination controls for contacts/templates beyond preserving existing
  controls and query parameters.
- No optimistic updates, local collection simulation, or fabricated mutation
  success.
- No unrelated visual redesign, navigation change, or authentication work.
- No new dependency; unit tests only; no browser automation.

## 7. Requirements

- Every successful mutation must invalidate/refetch all affected server queries
  through the query functions/API ports, scoped to the active workspace and
  affected resource only.
- No direct frontend collection mutation or `setQueryData` may simulate a
  successful mutation; session preference update must use PATCH followed by
  session query revalidation.
- Revalidation must preserve current query parameters (search/filter/sort/page/
  pageSize) and use central key roots; only server-clamped page reconciliation
  may adjust a page after mutation.
- Refetch failures must remain observable in query error states and must not
  make the mutation itself report failure; mutation errors remain separate and
  must not trigger revalidation.
- Lists keep cached rows while refetching and expose loading/busy state; action
  pending indicators stay active until the mutation/revalidation finishes where
  applicable.
- Central key/policy helpers own invalidation targets; pages/features must call
  the central helper instead of writing ad-hoc query key strings or
  invalidation calls.
- Existing validation constraints remain: strict TypeScript, JSDoc/TSDoc,
  feature boundaries, unit-only tests, zero suppressions, formatting.

## 8. Acceptance Criteria

1. Central query key module covers session, envelopes, documents, contacts,
   templates, and global search with workspace-scoped roots.
2. Central revalidation policy maps every existing mutation to its affected
   resources and a single helper performs invalidation/refetch, catches refetch
   failures independently, and returns a result for tests.
3. Envelope creation revalidates envelope workspace queries and global search
   without resetting active filters/search/pagination; documents use central
   keys and central revalidation for upload/rename/duplicate/delete.
4. Contacts and templates use React Query with central keys/revalidation; the
   old local scoped collection cache is removed; mutation failure and refetch
   failure display/handle independently.
5. Session preference update succeeds through PATCH then session query
   revalidation without direct `setQueryData`; failure to refetch does not
   return mutation failure.
6. Active search/filter/sort/page/pageSize are preserved across successful
   mutations; server-clamped page reconciliation still corrects invalid pages
   after mutations.
7. Affected tables expose fetching/loading state without replacing cached data;
   dashboard/counter envelope queries revalidate through the same envelope
   workspace root.
8. Focused tests cover keys/policy, every mutation path, refetch failure
   independence, mutation failure no-invalidation, preserved controls, page
   correction, and loading state; governance validation and applicable quality
   gates pass or pre-existing blockers are recorded.
9. Canonical async-feedback documentation, relevant AGENTS files/module
   instructions, and existing skills explicitly require centralized
   revalidation and prohibit direct cache writes/optimistic substitutes.

## 9. Existing Implementation Analysis

- `src/app/query/envelope-query-keys.ts` defines workspace/list keys used by
  envelope list and dashboard attention queries.
- `src/modules/global-search/application/global-search-query-keys.ts` defines
  workspace search keys but no mutation revalidates them.
- `src/modules/documents/presentation/use-document-library.ts` defines inline
  document keys and calls `invalidateQueries` in four mutation hooks.
- `src/modules/contacts/presentation/use-contact-collection.ts` and
  `src/modules/templates/presentation/use-template-collection.ts` use
  `useScopedCollectionQuery` local state and a mutation runner that combines
  operation and reload errors and reloads only the current query.
- `src/shared/hooks/use-scoped-collection-query.ts` is used only by contacts
  and templates; no other consumer requires the local bounded cache.
- `src/app/hooks/use-envelope-create.ts` invalidates the envelope root then
  clears filter/search and navigates.
- `src/app/hooks/use-current-session-query.ts` updates language via PATCH then
  writes `setQueryData`; no session refetch follows.
- Envelope and document pages have server-page reconciliation hooks; contacts
  and templates currently have search/status controls only.
- Existing tests cover basic reload after creation and document mutation
  refreshes, but not centralized policy, refetch-failure independence, alternate
  filter-scope invalidation, global-search invalidation, or control preservation.

## 10. Impact Analysis

- New `src/app/query/server-query-keys.ts`, `src/app/query/server-revalidation.ts`,
  and tests; existing envelope/global-search/session key exports integrate with
  or re-export central keys.
- New/modified React Query hooks for contacts/templates; remove
  `useScopedCollectionQuery` and its obsolete tests.
- Update document/envelope/session mutation hooks to use central helper and keys;
  update contacts/templates mutation runners and lifecycle callers to pass
  mutation kinds.
- Update tables/toolbars to expose `isFetching`/busy state and preserve cached
  rows; adjust dashboard/metrics if needed.
- Add source governance rule/test for direct invalidation/cache mutation or
  local key duplication if practical within existing ESLint plugin/tooling.
- Update `frontend/docs/engineering/ASYNC_FEEDBACK.md`,
  `frontend/docs/architecture/ARCHITECTURAL_CONTRACTS.md`,
  `frontend/AGENTS.md`, module AGENTS files, and relevant skills.
- Update contacts/templates/document/envelope/session tests and test wrappers.
- No dependency, contract, mock handler, or persistence changes.

## 11. Architecture and Design

Central `server-query-keys.ts` owns resource roots and list/workspace key
factories; feature hooks import these keys instead of literal arrays. Central
`server-revalidation.ts` owns the mutation-kind→resource policy table and one
`revalidateServerState(queryClient, {workspaceId, mutation})` function. The
helper invalidates all queries for each affected workspace resource root with
refetch of affected queries through their existing query functions, uses
`Promise.allSettled` per resource to isolate failures, and returns
`{failedResources}` without throwing so mutation success remains independent.
React Query query error state remains authoritative for refetch errors.

Contacts and templates move to `useQuery` with `contactQueryKeys`/
`templateQueryKeys`; queries keep their existing search/filter parameters in
the key, preserve cached data on refetch, expose `isFetching`, and use a local
mutation-error flag independent from query `isError`. Mutation runners execute
the port operation, then call central revalidation with the mutation kind;
operation failure reports mutation failure and skips revalidation; revalidation
failure is captured by the helper/query state and returns mutation success.

Documents use central keys and call central revalidation from mutation success
(or upload settled after confirmed/cancelled requests). Envelope creation calls
the central policy for envelopes + global search and no longer resets filters/
search; page reconciliation remains in existing envelope/document hooks and
adjusts only when the server returns a corrected page. Session preferences use
PATCH then central session revalidation instead of `setQueryData`. Loading
states use existing mutation pending controls plus DataTable/toolbar
`isFetching`/aria-busy while cached rows remain visible.

## 12. Alternatives Considered

- Keep per-feature ad-hoc invalidation and local scoped caches: rejected because
  stale alternate filters, missing global search, coupled failures, and
  duplicated policies remain.
- Add a custom global event bus to reload pages: rejected; React Query already
  owns cache invalidation/refetch per resource.
- Refetch all application data after every mutation: rejected; only affected
  resource roots are invalidated.
- Implement optimistic updates: rejected by requirement and policy.
- Add pagination UI to contacts/templates: rejected; preserve existing query
  parameters without expanding feature scope.

## 13. Technical Decisions

- Use React Query as the sole server-state cache for all five resources plus
  session; remove `useScopedCollectionQuery`.
- Central policy maps explicit mutation kinds to resource arrays:
  envelopeCreate → envelopes + globalSearch; document upload/rename/duplicate/
  delete → documents; contact create/update/duplicate → contacts; template
  create/update/duplicate → templates; sessionPreferencesUpdate → session.
- Query key roots are workspace-scoped so invalidation/refetch affects only the
  active workspace and affected resource; all filter/search/sort/page/pageSize
  values remain in leaf query keys unchanged.
- Revalidation uses `invalidateQueries` on resource roots with `refetchType:
"all"` (and catches failures per resource) to invalidate and refetch all
  affected cached queries while preserving leaf query keys; query error state
  represents refetch failure. Reconsider to active-only if request volume
  becomes excessive; mutation pending controls still wait for active refetch.
- Mutation runners return true on API success even when revalidation fails;
  query errors are displayed separately. Mutation failures set a local mutation
  error and skip revalidation.
- Preserve envelope-create filters/search by removing reset callbacks; keep
  navigation to envelope list on success without clearing list controls.
- Existing server-page reconciliation handles invalid page adjustment only after
  server responses; no client-side page reset on mutation.

## 14. Implementation Strategy

1. Validate this record and planned changelog entry.
2. Add central server query keys and revalidation policy/helper with tests,
   including failure isolation and workspace/resource scoping.
3. Migrate contacts and templates to React Query with central keys, mutation
   kinds, independent mutation/query errors, `isFetching`, and updated test
   wrappers; remove scoped local cache hook/tests.
4. Apply central revalidation to envelope creation, document mutations, and
   session preference updates; remove resets/direct cache writes; update hooks
   and tests.
5. Update tables/toolbars/dashboard loading indicators to expose fetching state
   without replacing cached rows.
6. Update docs, AGENTS/module instructions, skills, and optionally add a
   governance/test guard for direct cache/invalidation usage.
7. Run focused tests, typecheck, lint/docs checks, and quality; record exact
   results and pre-existing blockers.
8. Finalize record/changelog and leave changes unstaged.

## 15. Atomic Commit Plan

- Query key/policy boundary: central key module, revalidation policy/helper,
  tests.
- Contacts/templates boundary: React Query migration, removal of local scoped
  cache, tests.
- Document/envelope/session boundary: central invalidation adoption, control
  preservation, tests.
- Presentation/governance boundary: loading-state updates, docs, AGENTS, skills.
- Final traceability boundary: record/changelog results.

Runtime prohibits Git staging/commits; all changes remain unstaged.

## 16. Detailed Implementation

Implementation has not started. Root causes, implemented policy, test outcomes,
and blockers will be recorded after execution.

## 17. Affected Files and Modules

- `frontend/src/app/query/server-query-keys.ts` and test
- `frontend/src/app/query/server-revalidation.ts` and test
- `frontend/src/app/query/envelope-query-keys.ts` integration/re-export
- `frontend/src/modules/global-search/application/global-search-query-keys.ts`
  integration
- `frontend/src/app/hooks/use-current-session-query.ts` and test
- `frontend/src/app/hooks/use-envelope-create.ts` and test
- `frontend/src/app/hooks/use-envelope-state.ts` callback changes
- `frontend/src/modules/documents/presentation/use-document-library.ts`
- `frontend/src/modules/documents/presentation/DocumentTable.tsx`,
  `DocumentResults.tsx`, `DocumentsPage.tsx`
- `frontend/src/modules/contacts/presentation/use-contact-collection.ts`,
  `ContactCreate.tsx`, `ContactTable.tsx`, `ContactRowActions.tsx`,
  `ContactEditDialog.tsx`
- `frontend/src/modules/templates/presentation/use-template-collection.ts`,
  `TemplatesPage.tsx`, `TemplateTable.tsx`, `template-page-parts.tsx`
- `frontend/src/shared/hooks/use-scoped-collection-query.ts` and test removed
- Contact/template/document/envelope test helpers and tests
- `frontend/docs/engineering/ASYNC_FEEDBACK.md`,
  `frontend/docs/architecture/ARCHITECTURAL_CONTRACTS.md`,
  `frontend/AGENTS.md`, module AGENTS files, relevant skills
- `frontend/docs/implementation-plan/0049-mandatory-server-state-revalidation.md`
  and `frontend/CHANGELOG.md`
- Optional governance rule/test in existing ESLint plugin/tooling if practical

## 18. Public API and Contract Changes

No public API/HTTP contract changes. Internal hook/state shapes for contacts/
templates gain query/refetch state and mutation kinds for callers; existing
component composition remains localized.

## 19. Dependencies

None. Existing React Query, Vitest, and workspace tooling are reused.

## 20. Data and State Changes

No persistence schema changes. React Query becomes the sole cache for contacts
and templates; query cache keys include workspace + filter/search parameters
plus existing sorts/pages where present. Local scoped collection state is
removed.

## 21. Security Considerations

Invalidation remains workspace-scoped; cross-workspace cache keys cannot be
invalidated or exposed through a mutation in another workspace. Query functions
continue using validated HTTP adapters; no raw error details added to UI.
Mutation failures and refetch failures remain distinct, localized error states.

## 22. Performance Considerations

Only affected resource roots are invalidated; unrelated resources and workspace
caches are untouched. `refetchType: "all"` may refetch cached inactive scopes;
it preserves correct stale data for filters/pages while avoiding global reloads.
If request volume becomes a concern, active-only refetch plus invalidation may
be revisited, but policy requires affected queries revalidated. Cached rows stay
visible during refetch; no polling or new requests beyond React Query.

## 23. Accessibility Considerations

Refetching tables expose aria-busy/isFetching without replacing rows, preserving
focus and screen-reader context. Mutation pending controls remain labelled and
disabled until completion; query errors remain alerts with retry actions;
mutation error feedback remains separate. No visual redesign required.

## 24. Internationalization Considerations

No new copy required; existing localized error/empty/loading/status messages are
reused. Query and mutation error messages remain translated through existing
error mapping.

## 25. Theme and UI/UX Considerations

No theme changes. Tables/toolbars preserve layout; loading state on refetch uses
existing aria-busy/data fetching contract without collapsing rows. Active
filters/search/sort/page controls retain current values. Manual inspection of
affected pages after mutations should verify preserved controls and loading
feedback when browser inspection is available.

## 26. Error Handling

Mutation operation failure sets mutation error state and returns false; it skips
central revalidation. Refetch/invalidation failure is caught per affected
resource by central helper and recorded in query error state; mutation still
returns success and closes/clears only its own operation UI. Query error UI and
retry remain independent; mutation retry re-runs only the operation. Session
PATCH failure returns false; session refetch failure leaves cached session data
and surfaces query error independently.

## 27. Edge Cases

- Active and inactive cached filter/search/page scopes under a resource root are
  invalidated; keys are not rewritten so current controls stay preserved.
- Deleting/uploading on a page that becomes invalid: server response reports
  clamped page; existing page reconciliation updates page only after response.
- Workspace switching uses workspace-scoped keys; mutations in one workspace do
  not revalidate another.
- Contact/template mutation success followed by refetch failure returns true;
  stale cached data remains with query error visible; retry works.
- Concurrent mutations: each triggers central invalidation; React Query
  coalesces/cancels stale refetches and preserves latest data.
- Session update without configured port returns false; PATCH error returns
  false without revalidation.
- Empty/missing cached queries: invalidation is a no-op without fabricating data.
- No local optimistic mutations or direct cache writes.

## 28. Unit Testing Strategy

Add focused Vitest tests:

- central keys: workspace scoping, leaf query parameter preservation, no cross-
  resource/workspace collision.
- central revalidation policy: every mutation kind maps to expected resources;
  helper invalidates/refetches affected active cached queries, leaves unrelated
  resources untouched, isolates refetch failure per resource, never throws.
- contacts/templates React Query hooks/pages: initial load, search/status change,
  mutation success refetch of active scope, alternate cached scope invalidation,
  mutation failure no refetch, refetch failure independent from mutation success,
  background refresh retains data and exposes fetching state.
- documents mutations: central invalidation for upload/rename/duplicate/delete;
  failure no invalidation; refetch failure independent; page clamp after delete
  still adjusts; active search/size/sort/pageSize/page preserved.
- envelope creation: central invalidation includes envelope workspace + global
  search; filters/search preserved; failure no invalidation; refetch failure
  independent.
- session preference update: PATCH then invalidation/refetch session; no
  setQueryData; refetch failure independent.
- optional governance source test: no ad-hoc `invalidateQueries`/`setQueryData`
  in feature mutation hooks outside central helper (if implemented without
  brittle false positives).

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Internal cache architecture change; no persisted data or API contract change.
Contacts/templates UI props mostly unchanged; collection state gains fetching/
mutation error state. Tests/wrappers updated for QueryClientProvider. Existing
cache contents are transient browser memory only.

## 32. Rollback Strategy

Revert central query/revalidation modules, contact/template React Query
migration, mutation hook changes, docs/AGENTS/skills, tests, record/changelog.
No data migration needed.

## 33. Risks and Mitigations

- Risk of test/UI regressions from contacts/templates migration: preserve query
  parameters, cached-row behavior, loading/empty/error states; update wrappers
  and run focused tests.
- Risk of over-refetching inactive scopes: scope roots to resource/workspace;
  evaluate `refetchType: "all"` behavior; keep cached rows visible; consider
  active-only if excessive (revisit with evidence).
- Risk of refetch failure hiding mutation success: central helper catches
  failures; query error state independent; add tests.
- Risk of mutation failure triggering invalidation: guard mutation success path
  only; add tests.
- Risk of page resetting/controls lost: remove manual resets; rely on server
  clamp reconciliation only; add tests for preserved query parameters.
- Pre-existing repository test/typecheck failures: record exact unrelated files;
  do not weaken gates or modify unrelated debt.

## 34. Known Limitations

Other unresolved product/verification gaps remain outside this change.
Browser visual inspection may be limited; unit tests and source checks provide
policy evidence. Pre-existing contacts/templates/document TypeScript/test
failures may persist until their separate work is completed; focused policy
tests must pass and blockers must be recorded.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Read applicable AGENTS/skills and audited all mutations, query
  caches, invalidation calls, local collection hooks, session updates, loading
  states, and page reconciliation; created record and planned changelog entry.
  Implementation has not started.

## 37. Related Resources

- [Async feedback](../engineering/ASYNC_FEEDBACK.md)
- [Architectural contracts](../architecture/ARCHITECTURAL_CONTRACTS.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Frontend architecture skill](../../../.github/skills/frontend-architecture/SKILL.md)
- [Product completeness skill](../../../.github/skills/frontend-development/SKILL.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Pending implementation and validation.

## 39. Validation Plan

Before implementation: validate this record and changelog with
`cd frontend && pnpm implementation:validate` and targeted Prettier check.

During implementation verify:

- Every mutation path calls central revalidation only after confirmed API
  success; unrelated resources/workspaces remain untouched.
- Active search/filter/sort/page/pageSize query keys are preserved after
  mutations; server-clamped page reconciliation adjusts only invalid pages.
- Refetch failure leaves mutation success true/visible with query error/retry
  independent; mutation failure skips invalidation.
- Tables expose fetching/busy state during revalidation while cached rows remain.
- No direct `setQueryData` or ad-hoc `invalidateQueries` remains outside the
  central revalidation layer (except initial session cache seeding).
- Docs/AGENTS/skills state the policy; governance checks pass.

Commands:
`pnpm exec vitest run src/app/query/server-revalidation.test.ts src/app/query/server-query-keys.test.ts src/app/hooks/use-envelope-create.test.tsx src/app/hooks/use-current-session-query.test.tsx src/modules/contacts/presentation/ContactsPage.test.tsx src/modules/contacts/presentation/ContactsPage.feedback.test.tsx src/modules/templates/presentation/TemplatesPage.test.tsx src/modules/documents/presentation/DocumentsPage.test.tsx src/modules/documents/presentation/DocumentsPage.navigation.test.tsx src/modules/documents/presentation/DocumentActions.loading.test.tsx`,
`pnpm typecheck`, `pnpm lint`, `pnpm docs:check`, `pnpm test`, targeted Prettier,
`pnpm implementation:validate`, and attempt `make quality`. Record exact
results/blockers in sections 29/30/35/36/38 and finalize record/changelog after
acceptance criteria pass; leave changes unstaged.
