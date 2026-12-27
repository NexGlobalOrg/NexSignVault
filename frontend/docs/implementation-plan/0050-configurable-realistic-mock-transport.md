---
id: IMP-0050
title: "Configurable realistic mock transport and API-boundary audit"
repository: nexsignvault/frontend
area: "mock-backend"
type: "feature"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["IMP-0004", "IMP-0022"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0050 — Configurable realistic mock transport and API-boundary audit

## 1. Executive Summary

Make the NexSignVault mock backend behave like a realistic remote service for
every server-managed resource. Centralize response latency and failure
simulation in one shared MSW-boundary module, apply it to every mocked read and
mutation endpoint, support deterministic success, validation-failure,
server-error, and network-failure scenarios, and expose a complete deterministic
test entry point backed by in-memory stores. Audit frontend operations for any
bypass of the API abstraction or direct fixture/timer simulation and correct or
guard every occurrence found.

## 2. Background and Context

The web application consumes server state through application-owned ports bound
to HTTP adapters in `src/app/composition/`. The independent
`@nexsignvault/mock-backend` package serves HTTP contracts through MSW handlers,
controllers, use cases, and versioned IndexedDB persistence. Existing handlers
already accept configurable randomized latency, but the helper lives under the
envelope adapter, there is no failure-simulation configuration, and the
deterministic `testing` export only exposes envelope handlers and reset.

## 3. Problem Statement

Latency policy is not owned by the shared transport boundary, handlers have no
central way to simulate server or network failures, deterministic unit tests
cannot exercise every mocked resource through an in-memory backend, and there
is no enforced audit boundary proving that frontend pages/components/hooks do
not import mock fixtures or simulate request completion with timers.

## 4. Motivation

A realistic mock backend lets development and tests observe real pending
promises, validation responses, server errors, network failures, workspace
isolation, and persisted mutation results without special cases in frontend
code. Centralizing transport simulation keeps every endpoint consistent and
makes the exchange with a real backend contract-equivalent.

## 5. Objectives

- Move latency policy to a shared mock-backend HTTP transport module and add
  centralized failure simulation with validated mock-mode configuration.
- Apply one transport simulation path to every mocked endpoint (reads and
  mutations) for envelopes, documents, contacts, templates, and session.
- Support deterministic success, validation failure, HTTP 500 Problem Details,
  and network-error scenarios through explicit configuration and injected
  randomness/wait dependencies.
- Expose deterministic in-memory handlers for all mocked resources from the
  package test entry point with reset support.
- Verify mutation persistence by observing subsequent list/read responses
  through the same handlers.
- Audit frontend operations for API-bypassing fixture access, local fake
  success, or timer-based request completion; fix findings and add an
  enforceable dependency/import guard where practical.
- Update tests, skills, AGENTS instructions, architecture/async docs, the
  implementation record, and CHANGELOG with exact validation evidence.

## 6. Non-Objectives

- Do not change public HTTP paths, status codes, request/response schemas, or
  production HTTP adapters.
- Do not add real authentication, a production backend service, or new
  business features such as envelope lifecycle UI.
- Do not introduce browser automation, integration suites, or new test
  frameworks.
- Do not change existing demo seed content except where required to prove
  persistence through API responses.

## 7. Requirements

- Every server-managed operation must flow through an application port, HTTP
  adapter, and MSW handler; pages, components, hooks, and business logic must
  never import mock fixtures, mock persistence, or test fixtures.
- All mocked endpoints must apply configurable variable latency, including
  collection reads, search, downloads, session reads, and all mutations.
- Mock simulation configuration must centralize both latency and failure
  settings; mock-mode environment validation must reject invalid values and
  production HTTP mode must ignore them.
- The backend must support realistic success responses, boundary validation
  failures, server errors as Problem Details, and network failures where fetch
  rejects, while respecting request cancellation.
- Mutations must persist in mock backend state so subsequent list/read requests
  return the updated records.
- Deterministic unit configuration must disable randomness/timers by default,
  allow injected samples and waits, and provide in-memory test stores.
- Loading state must come from pending API promises; frontend timers must not
  simulate request completion.

## 8. Acceptance Criteria

1. A shared mock transport module owns `MockLatencyOptions`,
   `MockFailureOptions`, `MockTransportOptions`, the combined simulator, and
   deterministic dependency injection; no handler imports a feature-local
   latency helper.
2. Every envelope, document, contact, template, and session MSW route invokes
   the shared simulator before controller work, after/around latency, and
   returns a consistent 500 Problem Details or network error when configured.
3. `startMockBackend` receives one validated transport configuration with
   latency and failure settings; mock configuration validates the failure mode
   and rate and rejects invalid values; HTTP mode unchanged.
4. The `testing` package export provides deterministic in-memory handlers for
   all resources and reset helpers; unit tests prove persisted create/update
   results appear in subsequent list requests and workspace isolation holds.
5. Unit tests cover inclusive deterministic latency sampling/cancellation and
   success, validation failure, server-error, and network-failure scenarios
   through the shared transport boundary.
6. Frontend source audit finds no fixture imports or timer-simulated request
   completion outside approved boundaries; an automated boundary check prevents
   future direct mock-backend access from application features/hooks/components.
7. Relevant skills, AGENTS files, architecture and async-feedback docs describe
   the transport simulation policy and API-boundary prohibition.
8. Focused tests, mock-backend typecheck/test, frontend typecheck/lint/docs
   checks, implementation validation, and applicable quality commands are run
   and exact outcomes are recorded.

## 9. Existing Implementation Analysis

- `packages/mock-backend/src/envelopes/adapters/http/mock-request-latency.ts`
  owns abort-aware randomized latency and deterministic injection.
- All five handler factories accept `MockLatencyOptions` and call
  `createMockRequestLatency`; no failure simulation exists.
- `src/browser.ts` composes Dexie stores for envelopes, documents, templates,
  contacts, and session and starts MSW; `src/testing.ts` exposes only envelope
  handlers with a memory store and `resetMockEnvelopeData`.
- `src/config/app-config-schema.ts` validates mock latency environment settings
  only; `src/config/app-config.ts` forwards `mockLatency` to initialization.
- `src/app/initialization/application-initialization.ts` starts the mock
  backend with `config.mockLatency`.
- Frontend source search found no production import of mock fixtures, no
  frontend request-completion timer, and all current mutations/read paths use
  application ports; timers in production are UI debounce, toast dismissal,
  download URL cleanup, and initialization timeout. `AppShellRegions` imports
  the composition export for `listContacts`; composition already owns adapter
  binding. The audit will add an enforceable boundary guard and document the
  verified finding.

## 10. Impact Analysis

- Mock-backend shared HTTP transport module, all feature handler factories,
  browser/testing entry points, package tests, and package documentation.
- Frontend mock configuration schema/reader/tests and initialization wiring.
- Architecture dependency rules, engineering docs, skills, AGENTS files, and
  implementation record/changelog.
- No HTTP contract, persistence schema, production adapter, or application
  behavior changes for real backend mode.

## 11. Architecture and Design

Create `packages/mock-backend/src/shared/adapters/http/mock-transport-simulation.ts`.
It defines validated latency and failure options, a deterministic simulator
factory, and a route-wrapper helper. `createMockTransportSimulator` waits for
the configured latency (honoring aborts) and returns either no failure or a
transport failure response: a validated 500 `application/problem+json` Problem
Details response with `INTERNAL_SERVER_ERROR`, or MSW's network-error response.
All handler route resolvers are wrapped by the shared helper. Browser startup
accepts `{ latency, failure }` validated by frontend config; deterministic test
handlers pass disabled simulation. The testing entry composes memory-backed
controllers for every resource plus reset functions.

## 12. Alternatives Considered

- Keep per-feature latency helpers and add failure checks in each handler:
  rejected because policy would drift across endpoints and tests.
- Throw ordinary errors to fake network failures: rejected because handlers
  must preserve stable Problem Details for server errors and a true transport
  rejection for network errors.
- Simulate latency or failures inside frontend hooks/timers: rejected by
  requirement and would violate production parity.
- Use IndexedDB for deterministic unit tests: rejected because in-memory stores
  isolate state without browser persistence dependencies.

## 13. Technical Decisions

- One `MockTransportOptions` object with `latency` and `failure` is passed to
  every handler factory; feature adapters do not own configuration.
- Failure configuration uses mode `none`, `server-error`, or `network-error`
  and a normalized rate in `[0, 1]`; rate `1` and `0` avoid random sampling.
  Injectable `random` and `wait` support deterministic tests.
- Server failures use the shared error catalog's `INTERNAL_SERVER_ERROR`
  Problem Details shape. Network failures use `HttpResponse.error()` so fetch
  rejects like a real unavailable backend.
- Latency runs before failure selection so failed requests also exhibit
  realistic timing and abort behavior.
- Mock-mode env keys are `VITE_MOCK_FAILURE_MODE` and
  `VITE_MOCK_FAILURE_RATE`; defaults are `none` and `1`.
- Test entry point exports all deterministic in-memory handlers and reset
  functions; `envelopeHandlers`/`resetMockEnvelopeData` remain available.

## 14. Implementation Strategy

1. Create and validate this record and planned changelog entry.
2. Add the shared transport simulation module with latency, failure modes,
   validation, and deterministic dependencies; migrate all handlers and
   existing latency tests to it.
3. Extend mock-mode configuration and initialization to forward centralized
   transport options; update config/initialization tests.
4. Add in-memory document/contact/template/session test stores and compose the
   complete deterministic testing entry; add persistence and scenario tests.
5. Audit frontend source for bypasses; fix any finding and add a boundary rule
   or source test preventing mock-fixture access from application code.
6. Update skills, AGENTS files, architecture/async docs, and record/changelog.
7. Run focused package/frontend tests, typechecks, lint/docs/architecture
   checks, implementation validation, and quality where feasible; record exact
   results and finalize the record/changelog.

## 15. Atomic Commit Plan

- Transport simulation boundary and handler adoption.
- Mock configuration and browser/testing entry wiring.
- Deterministic test backend stores/tests and frontend audit guard.
- Documentation, skills, AGENTS, and traceability updates.

Runtime prohibits Git staging/commits; leave all changes unstaged and report
the diff for review.

## 16. Detailed Implementation

Implementation has not started. Verified changes, root causes found during the
frontend audit, test outcomes, and any deviations will be recorded here.

## 17. Affected Files and Modules

- `packages/mock-backend/src/shared/adapters/http/mock-transport-simulation.ts`
  (new centralized latency/failure simulation).
- Old `envelopes/adapters/http/mock-request-latency.ts` removed or replaced.
- Envelope, document, contact, template, and session HTTP handler factories.
- `packages/mock-backend/src/browser.ts`, `testing.ts`, and new memory test
  stores under `packages/mock-backend/src/testing/`.
- Mock-backend tests for transport simulation, handlers, persistence, and
  testing entry.
- `frontend/src/config/app-config-schema.ts`, `app-config.ts`, and
  `src/app/initialization/application-initialization.ts` plus tests.
- Dependency/architecture boundary configuration and documentation/AGENTS/skills.
- Implementation record and CHANGELOG.

## 18. Public API and Contract Changes

The mock-backend `./browser` export receives a centralized transport options
object (latency and failure). The `./testing` export adds deterministic
handlers/reset helpers for every resource while preserving existing exports.
No frontend HTTP contract or production adapter API changes.

## 19. Dependencies

No new dependency is expected. Existing `msw`, `dexie`, `zod`, and workspace
validation/contract packages are reused.

## 20. Data and State Changes

No persisted schema changes. Deterministic tests gain in-memory stores for
documents, contacts, templates, and session preferences. Browser persistence
remains IndexedDB and workspace-scoped; mutation results persist across
subsequent requests.

## 21. Security Considerations

Mock-only failure configuration is validated only in mock mode and never
affects production HTTP. Workspace headers remain authoritative for isolation.
Network/server failure payloads use stable error codes and expose no internal
details. Test stores remain in-memory and package-local.

## 22. Performance Considerations

Disabled latency and failure modes resolve without timers or randomness.
Enabled latency creates one abort-aware timer per request. Rate 0/1 avoids
sampling; fractional rates consume one injected/random sample per request.
Failure checks occur once at the shared boundary before controller work.

## 23. Accessibility Considerations

No direct UI changes. Accurate pending API promises preserve existing loading
states; simulated failures exercise existing error/retry presentation. The
audit verifies no timer-driven state replaces pending-promise feedback.

## 24. Internationalization Considerations

No new user-facing copy. Mock errors use existing contract error codes and
existing localized error mappings. Transport configuration is development-only
and not translated.

## 25. Theme and UI/UX Considerations

No visible design changes. Realistic latency and failures make current skeleton,
error, and retry states observable in demo mode without changing layout or
theme behavior.

## 26. Error Handling

Validation failures continue to originate from controllers' request schemas.
Server failures return `500` Problem Details with `INTERNAL_SERVER_ERROR` and
Problem Details media type. Network failures reject the fetch promise using
MSW network error semantics. Request cancellation rejects through the existing
abort path and leaves no timers. Frontend query/mutation code handles errors
through existing normalized error paths.

## 27. Edge Cases

- Rate outside `[0, 1]`, unknown failure mode, non-integer/negative/inverted
  latency bounds, and invalid random samples are rejected.
- Pre-aborted requests reject before waiting or failing.
- Disabled simulation never samples randomness or creates timers.
- Failure rate 1 fails every intercepted request; rate 0 never fails.
- Concurrent routed requests each sample independently with injected sources.
- Workspace isolation holds for memory test stores and subsequent list reads.
- Sessions/lists/empty collections continue returning valid empty shapes.

## 28. Unit Testing Strategy

Add focused Vitest tests for: shared latency/failure validation and
deterministic sampling; route-wrapper/server-error/network-error/cancellation
behavior; all handler families using shared simulation; mock config defaults,
parsing, invalid mode/rate rejection, and HTTP-mode non-use; browser startup
wiring; deterministic testing handlers with in-memory persistence, mutation
visibility, workspace isolation, reset, validation failure, server failure, and
network failure; and a source boundary check that application features/hooks/
presentation cannot import mock-backend fixtures/persistence. Preserve the
unit-only testing policy.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Existing browser mock mode enters through the same startup export; callers now
pass latency and failure options. Existing handler tests and testing consumers
are migrated to the shared simulation options. Existing HTTP endpoints,
responses, IndexedDB databases, and production adapters remain compatible.

## 32. Rollback Strategy

Revert the shared transport module and handler wrapping, restore the previous
latency helper path, revert config/initialization changes, remove added test
stores/tests, and revert docs/skills/AGENTS/record/changelog. No stored data
migration is required.

## 33. Risks and Mitigations

- Risk of silently skipping a handler during migration: centralize route
  wrapping at every handler registration and add tests verifying failure
  application for each resource.
- Risk of config default breaking demo startup: default failure mode is `none`
  and latency defaults remain the validated 1,000–4,000 ms range.
- Risk of network-error test brittleness across MSW/Node: use MSW's network
  error response and assert fetch rejection semantics in package tests.
- Risk of false-positive boundary guard for tests or initialization: scope the
  dependency rule to application runtime paths and allow the approved mock
  startup boundary only.
- Risk of pre-existing unrelated test/type failures: run focused suites, record
  exact results, and do not weaken checks or modify unrelated debt.

## 34. Known Limitations

Failure simulation applies globally per configured simulator instance, not by
per-route rule; tests can install fresh handlers to switch scenarios. Browser
visual verification remains manual and is not added to automated testing.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Read applicable root/frontend/mock-backend AGENTS files, skills,
  architecture/async/traceability docs; audited mock backend, config,
  initialization, and frontend operation boundaries; created this record and
  planned changelog entry. Implementation has not started.

## 37. Related Resources

- [CHANGELOG](../../CHANGELOG.md)
- [Architectural contracts](../architecture/ARCHITECTURAL_CONTRACTS.md)
- [Async feedback](../engineering/ASYNC_FEEDBACK.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Mock backend skill](../../../.github/skills/frontend-mock-backend/SKILL.md)
- [Frontend architecture skill](../../../.github/skills/frontend-architecture/SKILL.md)
- [Implementation traceability](../engineering/IMPLEMENTATION_TRACEABILITY.md)

## 38. Final Outcome

Pending implementation and validation.
