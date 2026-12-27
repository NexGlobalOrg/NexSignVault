---
id: IMP-0074
title: "Functional completeness and mock backend audit"
repository: nexsignvault/frontend
area: "functional-completeness-and-mock-backend-audit"
type: "governance"
status: IN_PROGRESS
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0074 — Functional completeness and mock backend audit

## 1. Executive Summary

Audit NexSignVault functional completeness against product documentation, API contracts, implementation records and the mock backend. Inventory pages, actions, menus, navigation and workflows; implement confirmed missing functionality (envelope send and cancel transitions exposed through the detail view, factual API-backed envelope metadata instead of demonstration activity); verify every documented HTTP operation is supported by the mock backend; add focused unit tests; document unresolved product decisions; run canonical validation gates and finalize the record.

## 2. Background and Context

NexSignVault is a frontend prototype backed by a canonical OpenAPI contract and an MSW/Dexie mock backend. Prior records implemented document management, templates, contacts, search, workspace switching, themes/locales and list controls. The README and audit reveal two contract-backed envelope lifecycle endpoints (send, cancel) are implemented in adapters/mock but not exposed in the UI, and the envelope detail panel presents fabricated demonstration activity copy with a hardcoded user name and 'today' wording.

## 3. Problem Statement

Contract-supported user journeys are incomplete or display fabricated business data: drafts cannot be sent, eligible envelopes cannot be cancelled from the interface, and the detail panel claims activity that is not derived from API data. Remaining functional gaps must be distinguished from deliberately unimplemented product scope.

## 4. Motivation

Users must be able to complete contract-defined envelope lifecycle actions without mock-specific behavior, and the interface must not present fabricated business facts. Completeness must be evidenced against contracts and the mock backend.

## 5. Objectives

Create and validate this record and changelog; execute product-completeness, frontend-architecture and mock-backend skills; inventory pages/actions/menus/navigation/workflows; implement missing contract-backed lifecycle UI and factual detail metadata; verify mock backend coverage; add unit tests; document unresolved decisions; run canonical lint/quality gates.

## 6. Non-Objectives

Do not invent undocumented backend behavior (template attachment, document attachment, signing portal, authentication, notifications persistence, workflow automation); do not change the mock dependency/vendor baseline; do not add E2E tests; do not weaken validations; do not mutate Git history.

## 7. Requirements

Follow the numbered plan and validation plan; use existing application ports and adapters so the frontend remains transport/mock agnostic; preserve loading, duplicate-submission prevention, query invalidation and list state; use Nex UI components and localized copy in both locales; add unit tests for changed behavior; keep README/docs accurate; document unresolved decisions.

## 8. Acceptance Criteria

All routes, buttons, forms, menus and workflows are inventoried with completeness status; send and cancel lifecycle actions are available for eligible envelopes with pending/error/success feedback, confirmation for cancel, deduplication and refetch; detail data is API-derived without fabricated actor/date claims; mock backend supports every documented operation exercised; focused tests pass; lint/typecheck/quality gates pass or documented blockers remain; record and changelog finalized.

## 9. Existing Implementation Analysis

OpenAPI defines create/list/send/cancel envelopes, documents, templates, contacts, search and session operations. `envelope-api.ts` implements sendEnvelope/cancelEnvelope; `AppDependencies` and `app/composition` already bind them; the mock backend implements send/cancel transitions with 409 guards. No presentation or hook consumes the lifecycle port. Detail panel `EnvelopeActivity` hardcodes 'by Alex Morgan' and 'Hoje' copy and derives entries from status/updatedAt only. Other features have action menus/dialogs and revalidation tests. Notifications popover intentionally shows an empty state; template/document attachment and authentication remain documented as not implemented.

## 10. Impact Analysis

Affected areas include `use-envelope-state.ts` and a new lifecycle hook/port use, `App.tsx`/`AppOverlayLayers`, `EnvelopeDetailModal`, envelope presentation model/mapper, locales (en/pt-BR), tests, README and implementation records.

## 11. Architecture and Design

Add an application-owned lifecycle action contract consumed through AppDependencies. Presentation calls the port, receives normalized results, invalidates workspace envelope queries and global search via existing revalidation utilities, and exposes pending/error states. Detail panel stays presentational and receives action props. No transport/mock awareness in presentation.

## 12. Alternatives Considered

Calling HTTP directly from presentation was rejected by architecture rules. Exposing only mock behavior was rejected. Leaving send/cancel unimplemented was rejected because contracts and mock already support them. Implementing template/document attachment was rejected because no API contract exists.

## 13. Technical Decisions

Implement lifecycle actions with a focused hook using the existing `EnvelopeLifecyclePort`, pending action guard/state, query invalidation and toast. Show send for drafts and cancel (with AlertDialog confirmation) for statuses the contract allows to cancel. Replace demonstration activity with factual created/updated timestamps derived from API metadata. Keep existing filters after invalidation. Document unresolved capabilities explicitly.

## 14. Implementation Strategy

Create/validate records; inventory controls/workflows; implement lifecycle UI and factual detail metadata; update locales/tests/docs; verify mock endpoints and contract coverage; run focused tests and canonical gates; finalize record.

## 15. Atomic Commit Plan

Human commits required (runtime prohibits Git mutation): records, lifecycle UI/tests, factual detail metadata/tests/locales, README/docs updates.

## 16. Detailed Implementation

Pending implementation.

## 17. Affected Files and Modules

src/modules/envelopes/application/**, src/modules/envelopes/presentation/hooks/use-envelope-state.ts (or new lifecycle hook), src/modules/envelopes/presentation/components/EnvelopeDetailModal.tsx, src/modules/envelopes/presentation/mappers/envelope-view-model.ts, src/modules/envelopes/presentation/models/envelope.ts, src/App.tsx, src/app/components/AppOverlayLayers.tsx, src/locales/en/envelopes.json, src/locales/pt-BR/envelopes.json, tests, README.md, docs/implementation-plan/0074*.

## 18. Public API and Contract Changes

No OpenAPI changes planned. Internal presentation props/hooks gain lifecycle action props; existing public component exports stay compatible.

## 19. Dependencies

Use existing TanStack Query, Nex UI, validation and contract packages; no dependency changes.

## 20. Data and State Changes

No schema changes. Envelope presentation model adds factual createdAt formatting; lifecycle mutations update status via server response/refetch. Mock backend already persists lifecycle transitions through its repository.

## 21. Security Considerations

Preserve workspace scoping via existing adapters and mock header validation; lifecycle actions respect contract 409/403/404 errors and show normalized errors without leaking internals.

## 22. Performance Considerations

Invalidate only workspace envelope/global-search keys; do not refetch unrelated data; lifecycle requests are user-triggered.

## 23. Accessibility Considerations

Buttons expose accessible names and loading/disabled states; cancel confirmation uses AlertDialog focus containment; errors use alert semantics; no duplicate activation.

## 24. Internationalization Considerations

Add lifecycle action, confirmation, toast and factual timestamp labels to both en/pt-BR resources; remove unused fabricated actor/today keys.

## 25. Theme and UI/UX Considerations

Use Nex UI Button/AlertDialog, preserve detail layout and responsive behavior; factual activity timeline uses existing tokens and hierarchy.

## 26. Error Handling

Lifecycle failures keep the detail panel open with a localized alert, clear pending state, and allow retry; success closes/updates detail and shows a toast; contract 409 transition errors are surfaced.

## 27. Edge Cases

Draft send success/failure; cancel eligible/ineligible statuses; stale selected envelope after refetch; double activation; workspace switch during pending; missing createdAt metadata; filter state after lifecycle; dialog exit transitions.

## 28. Unit Testing Strategy

Add focused tests for the lifecycle hook (success, failure, duplicate guard, invalidation), detail modal actions for draft/cancellable/completed states and confirmation, mapper createdAt formatting, and mock/API contract behavior where uncovered. No E2E tests.

## 29. Actual Unit Test Results

Pending execution.

## 30. Quality Gate Results

Pending execution.

## 31. Migration and Compatibility

Existing routes, list queries and component APIs remain compatible; added actions are additive.

## 32. Rollback Strategy

Revert lifecycle UI hook/component and detail metadata changes independently.

## 33. Risks and Mitigations

Risk of stale detail state after mutation: close or update detail on success and revalidate list. Risk of inventing cancellation UX: restrict to contract-allowed statuses and confirm. Risk of translation gaps: update both locales and tests. Existing unrelated lint/coverage blockers must be reported honestly.

## 34. Known Limitations

Template attachment, document attachment, signing portal, authentication, persisted notifications and backend productionization remain unavailable and documented; do not infer them. Full quality may be blocked by pre-existing unrelated failures.

## 35. Implementation Deviations

Pending implementation.

## 36. Implementation Progress

2026-12-26: Created implementation plan and changelog entry; completed contract/mock/presentation inventory; identified envelope send/cancel UI gap and fabricated detail activity.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0074 as IN_PROGRESS. Reconciled as IN_PROGRESS (IMP-0079): the mock backend supports contract endpoints and current quality passes, but the confirmed UI gaps for envelope send/cancel lifecycle and factual API-derived detail metadata remain unimplemented.

## 37. Related Resources

contracts/openapi/envelopes.yaml, README.md, docs/ux/PAGE_ARCHETYPES.md, .github/skills/product-completeness, .github/skills/mock-backend, .github/skills/frontend-architecture, prior IMP-0023/0049/0050/0051.

## 38. Final Outcome

Reconciled as IN_PROGRESS (IMP-0079): the mock backend supports contract endpoints and current quality passes, but the confirmed UI gaps for envelope send/cancel lifecycle and factual API-derived detail metadata remain unimplemented.

## 39. Validation Plan

Validate record/changelog before edits. Execute product-completeness/mock-backend/frontend-architecture procedures: inventory every page/action/form/menu/navigation/workflow; confirm contract vs mock vs frontend coverage; implement lifecycle UI and factual metadata; run focused tests, `pnpm typecheck`, `pnpm lint`, `pnpm lint:architecture`, `pnpm --filter @nexsignvault/mock-backend test`, `pnpm test:semantic-colors`, `pnpm design:check`, and applicable quality gates (`pnpm quality` if feasible). Record exact outputs, blockers and unresolved decisions before completion.
