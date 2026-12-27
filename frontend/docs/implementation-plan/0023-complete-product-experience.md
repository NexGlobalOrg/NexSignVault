---
id: IMP-0023
title: "Complete product experience"
repository: nexsignvault/frontend
area: "product"
type: "feature"
status: IN_PROGRESS
created: 2026-12-24
updated: 2026-12-25
completed: null
related_implementations:
  ["nexsignvault/frontend:IMP-0022", "nex-ui:IMP-0014", "nex-ui:IMP-0016"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0023 — Complete product experience

## 1. Executive Summary

Complete the NexSignVault product modules through contract-first HTTP adapters,
realistic mock infrastructure and reusable Nex UI components.

The frontend workspace tooling, package scripts, lint configuration and local
Nex UI artifacts are part of the implementation snapshot and quality baseline.

On 2026-12-25, work began on a reusable Nex UI startup splash and recoverable
bootstrap feedback. Broader loading-state and rendered-browser audits remain
open. The entry document now provides localized, theme-aware feedback before
the JavaScript bundle is ready, including a bounded wait and retry if the
module fails. Chrome inspection covered the rendered splash, a failed session
request and the production fallback on mobile; broader scenarios remain open.

On 2026-12-25, route persistence work began after identifying that the shell
initializes its active section in React state rather than from the browser URL.
Authentication and several requested product destinations do not yet exist;
their navigation and authorization behavior must not be fabricated.
The five implemented primary sections now resolve from the pathname and use
history-aware links; unknown paths show a not-found state. Session loading
gates workspace presentation and recognized access failures hide cached content.
Envelope and document pagination, ordering and structured filters, along with
template and contact status filters, are URL-backed; search remains transient
to avoid exposing potentially sensitive input.
Browser reload and history were checked in Chrome for the five primary
sections, including mobile and desktop document views. Resource deep links,
a login/return flow and broader browser checks remain open.
Current-session HTTP restoration now has a 30-second request deadline and
localized retry. Vite development and preview use a page-only history fallback
that excludes API and file-like requests; deployment hosting is not configured
in this repository and still requires equivalent fallback rules.
The production build copies branding assets separately while continuing to
exclude the mock service worker.

The shared-table responsiveness audit and consumer migration started on
2026-12-25. The table inventory, migration and rendered-browser validation
remain in progress. Existing envelope and dashboard tables use the same
EnvelopeTable; document results and the existing contacts and templates
collections use non-table layouts. Shared pagination is used by envelopes and
documents. The application now consumes the unpublished Nex UI 0.9.8 artifact;
the requested rendered-browser inspection has not been performed.

Runtime Zod schemas and workspace package validation support the HTTP boundaries
for documents, envelopes, templates, contacts and session preferences.

The mock backend package owns IndexedDB persistence, workspace isolation,
realistic handlers, seed data and controller validation for the product modules.

The application shell now owns session, workspace switching, language
preferences, navigation, global overlays and shared responsive page CSS.

The document library implementation includes server-side pagination, localized
search, size filtering, sorting, upload, preview, rename, copy, download,
deletion and contextual asynchronous states.

Envelope listing, filtering, sorting, pagination and lifecycle operations are
implemented through workspace-scoped HTTP contracts and mock infrastructure.

Template and contact modules provide workspace CRUD, lifecycle transitions,
localized filters, selection and unit-tested presentation flows.

Dashboard metrics and recent activity use workspace-scoped envelope data,
while global search uses a dedicated HTTP contract and presentation controls.

Public assets, visual evidence, workspace tests and Graphify reports are
included in the implementation snapshot for validation and review.

## 2. Background and Context

The repository has partial implementations for documents, envelopes,
dashboard and static secondary pages. Authentication, full envelopes, templates,
contacts, signing, automation and workspace/account administration require
additional work.

## 3. Problem Statement

Several approved interactions remain partial, static or disconnected from
stateful backend contracts.

## 4. Motivation

Deliver a coherent, usable, accessible and responsive simulated product while
preserving future real-backend compatibility.

## 5. Objectives

Implement missing HTTP contracts and infrastructure, move generic components
into Nex UI, complete all high-value modules, preserve unit-only testing and
document limitations.

## 6. Non-Objectives

Do not implement a real authentication system, real signatures or a production
backend.

## 7. Requirements

Frontend presentation and use cases must be unaware of mock infrastructure.
Every backend-dependent operation must use an HTTP contract and adapter.

## 8. Acceptance Criteria

Every visible interaction has meaningful behavior or an explicitly documented
product limitation. Unit, build and architecture gates pass.

## 9. Existing Implementation Analysis

Documents, envelopes, dashboard and basic search have partial implementations.
Templates, contacts and automation remain static or planned.

## 10. Impact Analysis

NexSignVault contracts, mock backend, presentation modules, Nex UI and
documentation are affected.

## 11. Architecture and Design

Use existing feature, port, adapter, composition and contract boundaries.
Current-session reads use an application-owned port, the app composition root
binds its HTTP adapter, and the mock handler is composed only within the
mock-backend package.

## 12. Alternatives Considered

Frontend-only shortcuts, fixture hooks and duplicate components were rejected.

## 13. Technical Decisions

Prioritize contracts, mock infrastructure, generic components and core modules.

## 14. Implementation Strategy

Execute sequential implementation plans with focused unit evidence and quality
gates.

## 15. Atomic Commit Plan

Use conventional commits and a current branch; no push or publish.

## 16. Detailed Implementation

In progress. Workspace templates and contacts now have canonical list/create/update/
duplicate/archive operations; mock persistence is available through the HTTP
boundary. Template collection presentation is being decomposed after the
canonical lint identified oversized page logic and incomplete property
documentation.
Contacts presentation lint remediation extracted focused collection state and
presentation parts without changing port operations, cancellation, form state,
or error handling. The active-contact HTTP collection now feeds envelope draft
recipient selection through the public contact application port. Selecting a
contact fills the editable email field; manual entry remains available while
loading or after a localized lookup error, with a retry action.
The mock bootstrap adds only missing contact fixture identifiers to the demo
workspace, preserving any records the user has edited or created.
The shared Popover layering defect is complete in `nex-ui:IMP-0016`. NexSignVault
adopted 0.9.6, and the contact picker now selects and fills the email by pointer
and keyboard at 1024x768 and 390x844 in light and dark themes. No horizontal
document overflow was observed at 390px.

The current-session slice adds `GET /api/v1/session` to the canonical OpenAPI
contract, validates the response in the web HTTP adapter, and exposes the
capability through `AppDependencies`. The mock-backend owns the seeded user and
workspace memberships and returns a workspace-scoped response; presentation
uses the validated identity for the dashboard greeting, sidebar, workspace
label, and profile menu. The top-bar demo-environment label and static profile
identity translations were removed. Workspace switching was subsequently
added; profile management, sign-out, and real authentication remain incomplete.

The document library now composes Nex UI's public `FileDropzone` with the
existing HTTP upload port. Users can select or drop multiple PDF files, review
and remove queued files, submit serially through the one-file HTTP operation,
and retry only failed items after partial success. MIME type and the 10 MiB
per-file limit receive immediate feedback; the server remains authoritative
for persisted validation. Progress is announced while requests are active,
but percentage progress is not shown because the current transport exposes no
byte-progress callback.
The document-library deletion slice adds workspace-scoped deletion through
`DELETE /api/v1/documents/{documentId}`. The mock store deletes the scoped
record and PDF bytes transactionally; the frontend requires a localized Nex UI
confirmation, retains the dialog on recoverable errors, and refreshes the
collection only after the server confirms the empty `204` response. Focused
controller, handler, persistence, HTTP adapter and presentation tests pass.
The collection now also supports locale-aware filename sorting and ascending
or descending creation-time and file-size orders after search and size
filtering. Sorting is explicitly presentation-local because the current list
contract returns the full collection; paginated/server sorting remains pending.
The visible collection also supports localized server-side pagination with
page-size selection. Search, size filtering, sorting and pagination are sent
as validated list query parameters; the mock controller applies the complete
query before returning one page and result totals.
The structural audit inspected the Dashboard, document library, template
library, AppChrome, sidebar and topbar at desktop, tablet and mobile widths.
Desktop and mobile measurements showed no horizontal document overflow.
Manual browser review of the empty document library at 1440, 768, 390, and
320 CSS-pixel widths found no horizontal overflow; light screenshots were
captured at desktop, tablet, and mobile sizes, and the narrow view was checked
in dark mode. The local browser workspace had no documents, so populated
pagination and upload states still need visual review; unit tests exercise
navigation, page-size changes, and filter-driven page resets with 27 fixtures.

## 17. Affected Files and Modules

Contracts, mock backend, Nex UI, application modules and documentation.

## 18. Public API and Contract Changes

Added canonical `GET /v1/session` with a required `X-Workspace-Id` header and a
strict response contract for authenticated user identity, active workspace,
accessible memberships, role/plan claims, permissions, and language
preferences. The frontend consumes it at `/api/v1/session`; the HTTP adapter
rejects malformed responses and a response whose active workspace does not
match the request scope.
Added canonical `DELETE /v1/documents/{documentId}` with workspace scoping,
`204` empty success, and stable workspace/document/storage failure responses.

## 19. Dependencies

No unnecessary dependencies.

## 20. Data and State Changes

Add IndexedDB-backed mock entities only in mock infrastructure.

## 21. Security Considerations

No claim of production authentication or legal signatures.

## 22. Performance Considerations

Preserve caching, pagination and contextual loading.

## 23. Accessibility Considerations

Preserve keyboard, focus, announcements and reduced motion.

## 24. Internationalization Considerations

Keep all user strings localized. Removed static user/workspace identity values
from locale resources and added localized generic dashboard greetings and
session loading/error/retry copy in English and pt-BR. Internal role and plan
enum values are not rendered as labels. Document deletion confirmation,
destructive action, cancellation, and pending labels are translated in both
supported locales.

## 25. Theme and UI/UX Considerations

Use Nex UI semantic tokens and responsive compositions.

## 26. Error Handling

The session HTTP boundary accepts validated Problem Details failures and
normalizes invalid responses to the existing stable client error contract.
The profile menu exposes a localized retry action after a session query error.
Document deletion maps missing records and workspace failures to the existing
Problem Details codes, rejects unexpected successful statuses, and keeps the
confirmation available when the request fails.

## 27. Edge Cases

Tenant isolation, invalid resources, cancellation, empty and partial failures.

## 28. Unit Testing Strategy

Unit-only tests for components, adapters, mock handlers and persistence.
Deletion tests cover workspace isolation, missing records, persistence errors,
the bodyless HTTP contract, explicit user confirmation, and retry after failure.

## 29. Actual Unit Test Results

Focused document and dashboard tests pass. Mock-awareness references were
removed from document presentation and the dashboard no longer renders its
in-page demo storage notice. Template/contact controller and schema cleanup
passes 60 mock-backend tests and 41 validation tests; the workspace typecheck
also passes. Template, contact and dashboard presentation files pass focused
ESLint after decomposition. Six focused tests cover the shared workspace-aware
JSON transport.

Added contact and template HTTP adapter contract tests for scoped headers,
method, cancellation, query encoding, CRUD/copy responses, and malformed
successful payloads. Both adapter test files pass, as do the 63-file frontend
unit suite (395 tests) and all package coverage suites when run with
`VITEST_MAX_WORKERS=2`. Frontend coverage is 93.30% statements, 93.35% lines,
95.74% functions, and 85.50% branches.

Passed 22 mock envelope application/handler unit tests, 10 envelope HTTP
adapter unit tests, and 21 envelope presentation/mapper unit tests. Contract
generation check passed. The contract package suite reaches an existing
template-operation documentation deficit outside this envelope lifecycle slice.
The contact recipient picker, create modal, modal layout, and overlay
composition pass 18 focused unit tests; canonical frontend lint and workspace
typecheck pass after the integration. The mock-backend suite passes 67 tests,
including repeatable and workspace-isolated contact fixture initialization,
and its package typecheck passes. Manual interaction review found the Select
options hidden behind the envelope dialog. The root cause was the shared Nex
UI Popover layer (40) below the Dialog layer (50); the fix is complete in
`nex-ui:IMP-0016` and the consumer interaction is verified. The envelope form's
localized API-simulation notice was removed with a focused regression test.
The current-session contract, adapter, mock handler, validation, and shell
integration are now implemented; workspace switching, account operations,
and real authentication remain incomplete.
The session response is now mapped to a presentation-only `SessionViewModel`,
and the sidebar/topbar compositions are split into focused modules. The latest
focused run passes 26 app/session tests, 70 mock-backend tests and 45 validation
tests; workspace typecheck and canonical lint pass. The full quality pipeline
and visual inspection remain pending.
The document library and upload queue pass 11 focused presentation tests,
including multiple dropped files, rejected-file feedback, exact 10 MiB size
validation, successful collection refresh, partial-success retry, and
cancellation.

## 30. Quality Gate Results

`VITEST_MAX_WORKERS=2 pnpm quality` passed after removing the envelope form's
backend-mode disclosure. The pipeline included governance, localized resource
formatting, typecheck, architecture, duplication, dead-code, package coverage,
and production build gates. It passed 398 frontend tests across 64 test files;
frontend coverage is 93.34% statements, 85.51% branches, 95.79% functions, and
93.39% lines. Full manual product verification remains open.

The current-session slice passed focused frontend session/shell tests (26 tests
across six selected app/UI files), mock-backend unit tests (70 tests),
validation tests (45 tests), generated-contract checks, workspace typecheck,
and canonical lint. The full canonical quality pipeline and visual inspection
are still required after this slice.

After adding the document upload queue, `VITEST_MAX_WORKERS=2 pnpm quality`
passed, including canonical lint, documentation and formatting checks,
typecheck, architecture, duplication, package coverage, 406 frontend unit
tests across 67 files, and the production build. Frontend coverage is 93.12%
statements, 85.13% branches, 95.30% functions, and 93.19% lines. Manual
browser inspection of the new dropzone remains pending because the browser
client disconnected during the package rebuild.

## 31. Migration and Compatibility

Frontend business logic must remain backend-independent.

## 32. Rollback Strategy

Revert independent implementation commits without rewriting history.

## 33. Risks and Mitigations

Large scope requires sequential evidence and explicit limitations.

## 34. Known Limitations

Real backend, legal signatures, production authentication, workspace
switching, profile editing, and sign-out are outside the completed current
slice.

## 35. Implementation Deviations

Only send and cancel were implemented. Expire/reminder and draft duplication
were not added because this canonical contract slice established lifecycle
support for send/cancel without a corresponding existing route requirement.

## 36. Implementation Progress

2026-12-25: Added active document upload cancellation with partial-result
handling and workspace collection refresh. Unit tests cover cancellation
before and after a confirmed upload; actual browser behavior remains unverified.
2026-12-25: Added product-completeness guidance for tracing approved
interactions through HTTP-backed journeys and recording missing verification.
It supplements existing architecture and mock-backend skills.
2026-12-25: Replaced volatile mock session language storage with a validated,
user-scoped IndexedDB adapter. Unit tests cover reopening the database,
user isolation, workspace access and persistence failures. Actual browser
reload and language-switch journeys remain unverified.
2026-12-25: Added localized action progress and synchronous duplicate-submit
guards for contact/template creation, editing and lifecycle actions, and
profile language updates. Focused tests cover pending, duplicate and recovery
paths; Chrome confirmed mobile dark-theme contact creation stays local and does
not block navigation. Other action visuals remain open.
2026-12-25: Replaced the startup spinner with a shell-shaped skeleton using
Nex UI primitives and the existing responsive shell layout. Unit tests cover
the accessible busy region and startup selection; visual review remains open.
2026-12-25: Bounded the scoped collection cache and prevented older manual
refreshes from updating newer query states. Focused tests cover concurrent
requests and eviction. Full NexSignVault and Nex UI quality gates pass.
Session shell loading, policy enforcement and visual verification remain open.
2026-12-25: Added a document-shaped skeleton during PDF content retrieval and
page rendering. Seven focused preview tests pass; visual fidelity, layout
stability and transitions remain unverified.
2026-12-25: Established the skeleton-loading-first requirement in frontend
instructions, async policy and existing architecture/visual-quality skills.
The product-wide loading audit and visual validation remain in progress.
2026-12-25: Added contextual skeleton cards to template and contact collections,
preserving same-query results during refresh and isolating cached results by
workspace and filter. Twenty-three focused tests pass, including cancellation
and delayed workspace responses; visual verification remains open.
2026-12-25: Started the skeleton-loading-first audit across NexSignVault and
Nex UI. Initial document collection loading now uses a localized, noninteractive
list skeleton; focused tests cover replacement by results and preservation of
loaded documents during refresh. Visual verification remains open.
2026-12-25: Corrected skill catalog formatting identified by the canonical
format gate. `VITEST_MAX_WORKERS=2 make quality` subsequently passed, including
architecture, coverage, formatting and build; frontend branch coverage was
85.22%. The current session has no interactive browser inspection tool, so
post-change visual screenshots and responsive validation remain outstanding.
2026-12-25: Removed arbitrary breadcrumb width caps while preserving flex
shrink and the compact mobile navigation layout. Stylelint and six focused
navigation tests pass; visual verification remains pending.
2026-12-25: Restored the shared responsive page container around the document
library after desktop inspection showed its content touching the app shell.
Five focused collection tests pass, including the container regression test;
visual verification of the correction across viewports remains pending.
2026-12-25: Registered a visual-quality skill for responsive, theme-aware
interface review and documented its boundaries with architecture, motion and
mock-backend workflows. Full product visual validation remains open.
2026-12-25: Removed an incomplete notification HTTP slice after canonical lint
reported unresolved findings. The notification popover currently presents an
empty state; persistent notifications and mark-read operations remain open.
2026-12-24: Created complete-product implementation record and branch.
2026-12-24: Added contract-backed template and contact CRUD/list/search/filter/
duplicate/archive slices, workspace-scoped IndexedDB mock stores, HTTP adapters,
and localized presentation routing.
2026-12-24: Refactored template/contact controller and MSW handler composition,
aligned schema exports with package aliases and Zod 4, and cleared the slice's
focused lint findings. Focused tests and workspace typecheck pass; canonical
lint still identifies remaining repository violations.
2026-12-24: Refactored envelope lifecycle persistence to accept a typed
transition command and separated envelope controller validation and response
operations into focused modules. Mock-backend tests, focused lint, and workspace
typecheck pass; canonical lint remains open.
2026-12-24: Corrected app-shell section checks and lifecycle HTTP response
normalization, and cleared focused lint findings in the chrome/popover modules.
Nine chrome unit tests, ten lifecycle-adapter unit tests, and workspace
typecheck pass; profile/workspace completion and visual validation remain open.
2026-12-24: Decomposed contact collection, form, card, and edit state into
focused presentation modules and removed the remaining contact, template, and
dashboard lint findings. Canonical lint, workspace typecheck, architecture
checks, 60 mock-backend tests, and 41 validation tests pass; full quality and
visual verification remain open.
2026-12-24: Consolidated shared workspace list/create/update/duplicate
operations and workspace-aware HTTP transport, added six transport unit tests,
and removed all detected code clones without weakening the duplication gate.
Mock-backend tests and typecheck pass; the complete quality pipeline is being
revalidated.
2026-12-24: Added canonical send/cancel envelope lifecycle contracts and
cancelled/expired lifecycle status values; implementation and unit evidence
are in progress.
2026-12-24: Added focused HTTP adapter coverage for contact and template
collection operations, workspace scope, query encoding, cancellation, and
invalid response normalization. The bounded-worker coverage command passes at
85.50% frontend branch coverage; canonical quality and visual verification
remain open.
2026-12-24: Integrated active workspace contact selection into envelope draft
creation through `ContactPort`; selected emails remain editable and lookup
failures preserve manual entry with localized retry. Eighteen focused
modal/overlay tests, canonical lint, and workspace typecheck pass; full quality
and manual visual verification remain open.
2026-12-24: Adopted Nex UI 0.9.6 and manually verified the modal contact
selector by pointer and keyboard in light/dark themes at desktop and mobile
viewport sizes. The selector is above the dialog, the selected email
propagates, and the 390px viewport has no horizontal document overflow. Full
IMP-0023 visual verification and account/workspace flows remain open.
2026-12-24: Removed the envelope form's API-simulation disclosure in both
supported locales, removed its unused layout styling, and added a regression
test. The canonical `pnpm lint` and `VITEST_MAX_WORKERS=2 pnpm quality` gates
pass; account/workspace behavior and full visual/product verification remain
in progress.
2026-12-24: Added and integrated the workspace-scoped current-session
contract, validated HTTP adapter, mock-backend handler, retryable profile
loading/error state, and dynamic dashboard/sidebar/topbar identity. Focused
session, application-shell, mock-backend, and validation tests pass; full
quality and manual visual verification remain open.
2026-12-24: Mapped the validated session DTO to a dedicated presentation
model and decomposed sidebar/topbar composition to meet canonical lint limits.
The current focused tests, workspace typecheck, and canonical lint pass; the
full quality gate and manual visual review remain open.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0023 as IN_PROGRESS. Reconciled as IN_PROGRESS (IMP-0079): broad workflow testing passes and the modular settings page was completed, but documented open gaps (notably envelope lifecycle UI and other planned capabilities) mean the every-interaction acceptance criteria are not complete.

## 37. Related Resources

Pasted complete product specification and existing architecture docs.

## 38. Final Outcome

Reconciled as IN_PROGRESS (IMP-0079): broad workflow testing passes and the modular settings page was completed, but documented open gaps (notably envelope lifecycle UI and other planned capabilities) mean the every-interaction acceptance criteria are not complete.
