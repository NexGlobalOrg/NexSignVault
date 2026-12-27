---
id: IMP-0048
title: "Centralized initialization coordinator and observable splash"
repository: nexsignvault/frontend
area: "loading-feedback"
type: "fix"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["nex-ui:IMP-0051", "IMP-0011", "IMP-0023", "IMP-0043"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0048 — Centralized initialization coordinator and observable splash

## 1. Executive Summary

Introduce a centralized, presentation-independent initialization coordinator
that owns real startup operations, tracks each operation through pending,
running, completed, and failed states, and exposes an observable snapshot with
progress derived only from successfully completed required operations. Refactor
the NexSignVault splash so it consumes that snapshot instead of animating
independently, shows a localized current-stage message, uses indeterminate
progress only when progress is not measurable, reaches 100% only after every
required operation succeeds, supports sequential dependencies and parallel
independent work, handles failures/timeouts/retries, dismisses automatically
when ready, and excludes nonessential background requests from blocking
startup. Update Nex UI ProgressBar/SplashScreen as needed so measured and
indeterminate progress render reliably, add unit tests for the coordinator and
splash lifecycle, and validate real startup under normal, slow/mock-latency, and
failed conditions.

## 2. Background and Context

Current startup spans several disconnected layers:

- The static entry document shows a branded indeterminate fallback and a
  30-second recovery fallback before the bundle runs.
- `main.tsx` awaits `i18nReady`, validates configuration with `getAppConfig()`,
  conditionally imports and starts the mock backend, and renders a
  `StartupExperience` whose `SplashScreen` contains an unvalued `ProgressBar`.
- `App.tsx` renders a second `StartupExperience` while `useCurrentSessionQuery`
  performs the workspace-scoped current-session request, then shows the shell.
- `useWorkspaceResolution` resolves the runtime workspace from the session only
  when configuration omitted it; local theme/language preferences are applied at
  entry/document load; envelope list and dashboard-attention requests begin
  after session readiness and show contextual skeletons.

The splash therefore does not observe real initialization operations, can
present as full or indeterminate, resets across main and session phases, and
has no single state model for stage messages, failures, or retries.

## 3. Problem Statement

The splash is a decorative, duplicated, uncoordinated surface whose progress
does not correlate with actual work. Required initialization has no centralized
operation states, no dependency/parallel scheduling, no real progress
calculation, no localized stage messaging, and no consistent failure/timeout/
retry handling.

## 4. Motivation

An observable coordinator gives users truthful progress and stage feedback,
ensures the splash dismisses exactly when the application is ready, prevents
indefinite or misleading loading states, and keeps startup orchestration
independent of React presentation and backend implementation details.

## 5. Objectives

- Create a generic initialization coordinator with operation definitions,
  dependency ordering, parallel scheduling, explicit states, timeout/abort
  support, retry, and an immutable observable snapshot.
- Register all existing required startup operations: local preference
  application, application configuration, translations, mock/API infrastructure
  readiness, session restoration/authentication/preferences/essential initial
  API request, and workspace context resolution.
- Calculate progress strictly as completed required operations divided by total
  required operations; start at 0%; reach 100% only when all required operations
  complete successfully; expose undefined progress for indeterminate cases.
- Display a localized message for the current operation/stage; expose the
  operation state to presentation without executing initialization work in the
  splash.
- Keep pre-bootstrap indeterminate because no operations are measurable yet;
  keep nonessential background requests (envelope list, attention, other
  feature data) outside blocking startup.
- Handle operation failures, per-operation timeouts, abort signals, and retry
  of failed/not-completed operations while preserving completed work.
- Mount the application shell only after all required operations complete;
  preserve smooth splash exit and automatic dismissal.
- Reuse Nex UI SplashScreen/ProgressBar and adopt the reliable progress bar fix
  from Nex UI IMP-0051; preserve light, dark, system, and reduced-motion support.
- Add unit tests for sequential/parallel execution, slow/deferred operations,
  mocked request latency, failure, timeout, retry, progress, localized stage
  messages, and successful completion; validate real browser startup.

## 6. Non-Objectives

- No timer-based or simulated percentage, artificial delay, or random progress.
- No blocking startup for nonessential background data requests; no redesign of
  envelope/document/template/contact loading states.
- No real authentication backend, API contract, mock handler, or persistence
  implementation; future backends use existing application ports.
- No new dependencies, browser automation, or unrelated page/visual changes.
- No change to existing route behavior, workspace switching, or preference
  update flows beyond startup coordination.

## 7. Requirements

- The splash consumes observable coordinator state; it must not execute startup
  operations or compute fabricated progress.
- Coordinator operations support `dependsOn` sequential chains and start
  independent tasks in parallel; states are pending, running, completed, failed.
- Required operation progress is measured by completed operation count only;
  indeterminate when no required measurable operations exist (and pre-bootstrap
  remains indeterminate).
- Each operation receives an abort signal and optional result access for
  dependencies; timeouts abort and fail the operation; retries rerun failed and
  unfinished work without resetting completed operations.
- Current stage message is localized in both supported locales using canonical
  locale resources available before i18n is ready.
- Startup failure shows localized error and retry; splash never remains
  indefinitely; retry can recover; successful completion mounts the app and
  exits the splash automatically.
- Session restoration uses the existing HTTP-backed session port; workspace
  context updates runtime/query scope and seeds the session query cache so the
  mounted app immediately reflects the restored session. Future real backends
  implementing the same port require no splash changes.
- No new dependency; unit tests only for automation; manual browser validation
  for rendered behavior.

## 8. Acceptance Criteria

1. `InitializationCoordinator` supports dependency-ordered sequential tasks and
   parallel independent tasks, tracks pending/running/completed/failed states,
   computes real task-completion progress (0 initially, 100 only when all
   required operations complete), supports timeouts/abort/retry, and exposes an
   observable immutable snapshot.
2. Application initialization registers preference application, configuration,
   translations, infrastructure/mock backend, session/authentication/session
   restoration/user preferences/essential initial API request, and workspace
   context operations with real runners and dependencies.
3. Progress remains at the last completed operation count while slow/deferred
   work or simulated request latency is pending; increasing request latency
   measurably delays completion and splash duration.
4. Splash renders localized current-stage messages and measured progress from
   snapshot only; omitted/indeterminate state uses indeterminate ProgressBar;
   no timers/fabricated percentages.
5. Application shell mounts only after all required operations complete;
   SplashScreen exits automatically and smoothly; App no longer renders a second
   independent splash.
6. Main/session/config/translation/infrastructure failures and timeouts show
   localized recovery; retry reruns failed/unfinished work and can complete;
   failure never reaches 100%.
7. Envelope list and attention requests remain non-blocking background work
   after shell readiness with existing skeletons.
8. Tests cover sequential/parallel execution, slow responses, latency, failure,
   timeout, retry, progress, localized messages, and completion; browser
   validation covers normal, slow/latency, failed, light/dark, and reduced
   motion; applicable quality gates pass or blockers are recorded exactly.

## 9. Existing Implementation Analysis

- `frontend/src/main.tsx` currently performs translations/config/mock backend
  initialization in a single function, renders a loading `StartupExperience`,
  re-renders ready or failed, and owns a 30-second timeout.
- `frontend/src/App.tsx` renders a second `StartupExperience` around
  `isSessionReady` and uses `useCurrentSessionQuery` plus
  `useWorkspaceResolution`, so session readiness/failure is handled separately
  from main initialization.
- `frontend/src/app/hooks/use-current-session-query.ts` fetches
  `GET /api/v1/session` through `appDependencies.getCurrentSession`, maps the
  response, and supports preference updates/retry; the query key is private.
- Configuration uses `getAppConfig()` with mock/http discriminated union,
  default workspace, locale, and mock latency bounds.
- Local theme preference is applied by `applyInitialTheme` from Nex UI and by
  the entry document pre-bootstrap script; local language preference is read by
  the i18n engine when `i18nReady` initializes. Session preferences are
  returned by the current-session contract and updated through PATCH after
  startup.
- The mock backend starts only in mock mode plus DEV/demo and applies configured
  randomized latency at the MSW boundary; session requests also pass through
  this latency.
- Envelope list and dashboard-attention queries enable only after session
  authorization and present contextual skeletons/errors; they are not required
  for the shell and should not block startup.
- Nex UI `SplashScreen` currently has no measured-progress props; `ProgressBar`
  indeterminate rendering relies on browser-dependent pseudo-element rules.
  Nex UI IMP-0051 plans the reliable wrapper indicator and measured SplashScreen
  props.
- Existing tests cover main loading/ready/failure transitions, App session
  splash behavior, and StartupExperience recovery, but not task states,
  dependency/parallel scheduling, progress calculation, stage messages,
  timeouts/retries at operation level, or mock-latency coupling.

## 10. Impact Analysis

- New `frontend/src/app/initialization/initialization-coordinator.ts` and tests.
- New `frontend/src/app/initialization/application-initialization.ts` and tests
  building real operations with injected ports/query client.
- New `frontend/src/app/components/ApplicationStartup.tsx` and tests subscribing
  to coordinator snapshots and rendering StartupExperience/App.
- `frontend/src/main.tsx` becomes thin composition/root rendering; old timeout
  and imperative render loop move into coordinator operations.
- `frontend/src/app/components/StartupExperience.tsx` accepts progress, stage,
  and snapshot-derived props; localized stage messages added to locale
  resources/startupMessages.
- `frontend/src/App.tsx` no longer renders its own splash; session query cache
  is seeded by the workspace operation; App remains content-gated by session.
- `frontend/src/app/hooks/use-current-session-query.ts` exports its query key
  helper; `frontend/src/app/query/application-query-client.ts` centralizes
  QueryClient creation.
- `frontend/src/i18n/engine.ts`, `locales/en/common.json`,
  `locales/pt-BR/common.json`, and i18n tests gain startup stage messages.
- `frontend/src/app/components/StartupExperience.test.tsx`,
  `frontend/src/main.test.tsx`, `frontend/src/App.session.test.tsx` update;
  new coordinator/application-startup tests added.
- `frontend/vendor/` Nex UI artifact/lockfile may update to consume IMP-0051
  measured SplashScreen/ProgressBar fix.
- `frontend/docs/engineering/ASYNC_FEEDBACK.md` updates blocking-startup notes.
- No backend/mock endpoint, contract, or persistence changes.

## 11. Architecture and Design

The coordinator is a framework-agnostic class operating on operation
definitions. Each operation has an id, optional dependencies, timeout, and an
async/sync runner receiving an abort signal and dependency-result access.
Independent ready operations start concurrently; dependent operations start
only after dependencies complete. Every state transition emits a new immutable
snapshot. Progress is completed required operation count divided by total
required operation count (rounded percentage); an empty operation plan yields
undefined progress for indeterminate display. A failed or timed-out operation
fails startup, aborts other in-flight operations, marks them pending again, and
exposes the failed operation id; retry resets failed/pending operations while
preserving completed operation results.

Application initialization composes six required operations:

- preferences (apply local theme preference; language preference is resolved by
  translation initialization),
- configuration (validate/capture app config),
- translations (await i18nReady),
- infrastructure (depends on configuration; start mock backend only when mock
  mode applies, otherwise resolve),
- session (depends on configuration and infrastructure; call the HTTP session
  port for authentication/session restoration/preferences and essential initial
  API request),
- workspace (depends on session; resolve active workspace, update runtime
  workspace scope, seed the session query cache with the validated response).

ApplicationStartup subscribes via `useSyncExternalStore`, passes snapshot-derived
ready/failed/progress/stage/retry props to StartupExperience, mounts App only
when completed, and triggers coordinator start after initial render. Startup
starts at 0% before work completes. StartupExperience maps the current operation
id to its localized stage message using startupMessages resources and passes
measured progress to SplashScreen/ProgressBar. Main composes providers, query
client, coordinator, and ApplicationStartup; pre-bootstrap remains
indeterminate. Nonessential envelope/attention requests remain post-startup
React Query work with skeletons.

## 12. Alternatives Considered

- Keep timer-based/staged percentages in main: rejected because progress would
  not reflect real operations and retries/parallelism would be inaccurate.
- Keep session splash in App and main splash separate: rejected because of
  duplicate surfaces, reset progress, and fragmented failure handling.
- Put orchestration in a React hook: rejected because initialization should be
  framework-independent and testable without rendering.
- Include envelope list/attention in blocking startup: rejected because it delays
  an interactive shell and violates the nonessential-background rule.
- Add real authentication/API work: rejected; existing session port already
  provides the boundary future backends can implement.

## 13. Technical Decisions

- Coordinator operation plan uses six required operations; progress uses
  operation counts only, never time or timers.
- Dependencies: preferences/configuration/translations independent;
  infrastructure after configuration; session after configuration and
  infrastructure; workspace after session. This runs sequential and parallel
  work and starts the real session request as soon as prerequisites exist.
- Per-operation timeout default 30 seconds with abort; retry preserves completed
  results and reruns failed/pending operations; terminal promise resolves
  completed or failed snapshots.
- `currentOperationId` selects the failed operation when failed, otherwise the
  first running operation in definition order; `failedOperationId` drives
  recovery.
- Session HTTP response is seeded into React Query using the exported session
  query key and active workspace id, so the app mount sees the restored session
  immediately.
- Stage-localized strings live in canonical locale `common.app.startupStages`
  and are exposed through `startupMessages.stages` for pre-i18n rendering.
- Indeterminate progress is used for pre-bootstrap and when coordinator has no
  measurable required operations; app startup uses measured task progress.

## 14. Implementation Strategy

1. Validate the updated plan and planned changelog entry.
2. Implement Nex UI ProgressBar/SplashScreen reliability and measured-progress
   props per IMP-0051, pack/update vendor artifact if needed, and verify tests.
3. Implement generic `InitializationCoordinator` and focused tests.
4. Implement `createApplicationInitialization` operations and tests with
   deferred/slow request scenarios and latency-based completion timing.
5. Add ApplicationStartup subscription/component and localized stage messages;
   update StartupExperience, main, App, query key/query client, and tests.
6. Update async feedback docs and any component inventory references.
7. Run focused tests, typecheck/lint/docs/quality; inspect rendered startup under
   normal, slow/mock-latency, failed, light/dark, and reduced-motion contexts.
8. Finalize record/changelog with root cause, architecture, and actual results;
   remove temporary inspection files; leave changes unstaged.

## 15. Atomic Commit Plan

- Coordinator boundary: generic coordinator module/tests.
- Application operations boundary: application initialization operations/tests
  and query cache/workspace integration.
- Presentation boundary: ApplicationStartup, StartupExperience/localization,
  main/App integration and tests.
- Package adoption boundary: Nex UI vendor tarball/lockfile update if required.
- Final traceability boundary: docs and record/changelog results.

The runtime prohibits Git staging/commits; all changes remain unstaged.

## 16. Detailed Implementation

Implementation has not started. Root cause, implemented architecture, test
results, and browser validation will be recorded after execution.

## 17. Affected Files and Modules

- `frontend/src/app/initialization/initialization-coordinator.ts` and test
- `frontend/src/app/initialization/application-initialization.ts` and test
- `frontend/src/app/components/ApplicationStartup.tsx` and test
- `frontend/src/app/components/StartupExperience.tsx` and test
- `frontend/src/app/query/application-query-client.ts`
- `frontend/src/app/hooks/use-current-session-query.ts` (export query key
  helper) and related tests
- `frontend/src/main.tsx`, `frontend/src/main.test.tsx`
- `frontend/src/App.tsx`, `frontend/src/App.session.test.tsx`
- `frontend/src/i18n/engine.ts`, `frontend/src/i18n.test.ts`,
  `frontend/src/locales/en/common.json`, `frontend/src/locales/pt-BR/common.json`
- `frontend/docs/engineering/ASYNC_FEEDBACK.md`
- `frontend/vendor/` artifact and `frontend/package.json`/lockfile if Nex UI
  package adoption requires it
- `frontend/docs/implementation-plan/0048-staged-splash-initialization-progress.md`
  and `frontend/CHANGELOG.md`
- cleanup of temporary browser inspection artifacts outside source ownership

## 18. Public API and Contract Changes

No public application or OpenAPI contract changes. New internal coordinator,
application initialization, and ApplicationStartup exports/modules; internal
component props for progress/stage/session feedback; Nex UI SplashScreen
additive props governed by IMP-0051.

## 19. Dependencies

Potential versioned local Nex UI tarball update to include the ProgressBar/
SplashScreen fix from IMP-0051; no new external dependencies. Verify frozen
lockfile and consumer package when updating vendor artifact.

## 20. Data and State Changes

No persistent storage schema changes. Coordinator state is transient; session
response is seeded into the existing React Query cache at the active workspace
key. Existing IndexedDB mock state and session preference updates remain.

## 21. Security Considerations

Session errors and operation errors are not exposed as raw internal details to
presentation; the splash shows localized generic recovery text. Workspace
content mounts only after session/workspace operations complete; failed access
never reveals cached workspace content. No credentials/tokens added. Query cache
seeding uses the same validated session response used by the existing session
port.

## 22. Performance Considerations

Startup runs independent operations in parallel according to dependencies;
progress updates only on real transitions; no polling/timers for progress.
Session request latency directly determines session/workspace completion time.
Each operation has a timeout timer for failure recovery only, cleared on
settlement. Query cache seeding avoids a duplicated session request on App
mount.

## 23. Accessibility Considerations

Splash keeps native progressbar semantics and accessible label; stage message
updates use localized status text; failure alert/retry remain accessible;
measured progress exposes real values; indeterminate fallback omits value.
Reduced motion is handled by Nex UI tokens and CSS selectors.

## 24. Internationalization Considerations

Add localized stage messages for all six operations in English and Brazilian
Portuguese under `common.app.startupStages`; expose via `startupMessages.stages`
for use before i18n completion. Existing startup/error/retry messages remain.
Tests assert both locales contain the stage messages.

## 25. Theme and UI/UX Considerations

Splash uses Nex UI SplashScreen/ProgressBar semantic tokens and theme-aware logo
from resolved theme; light/dark/system modes and reduced motion are preserved.
Single splash surface avoids reset/flicker between main and session phases;
shell mounts behind the exiting splash only when ready. Manual browser review
covers normal, slow/mock-latency, failed, both themes, and reduced motion.

## 26. Error Handling

Operation rejection/timeout marks the operation failed, aborts in-flight
operations, leaves dependents pending, and emits failed snapshot with
failedOperationId and error. StartupExperience shows localized startup error and
retry action; retry reruns failed/pending operations and can complete. Pre-
bootstrap timeout/module error behavior remains. Session API timeout and
operation timeout both prevent indefinite splash; errors remain recoverable via
retry. Failure never reaches 100%.

## 27. Edge Cases

- Initial snapshot before start is idle with 0% progress and all operations
  pending; ApplicationStartup starts after initial render so 0% is observable.
- Empty operation plan yields undefined/indeterminate progress.
- Duplicate task ids, unknown dependencies, and cycles are rejected when
  creating the coordinator.
- Faster parallel tasks may complete while slower independent tasks remain;
  progress never exceeds completed/total and current stage follows running work.
- Retry preserves completed results and does not re-run completed operations.
- Abort/timeout cleanup ignores stale attempts; late resolutions cannot
  overwrite failed or newer attempts.
- Production/http mode resolves infrastructure without starting mock backend.
- Nonessential envelope/attention queries remain non-blocking after ready.
- Language/theme preference behavior remains unchanged; session preference
  update behavior remains post-startup through the profile flow.

## 28. Unit Testing Strategy

Add focused Vitest tests using deferred promises and fake timers:

- Coordinator: initial snapshot, sequential dependencies, parallel independent
  operations, state transitions, progress calculation, result access,
  duplicate/dependency/cycle validation, empty-plan indeterminate progress,
  failure, timeout/abort, stale attempt protection, retry preserving completed
  work.
- Application initialization: normal completion, HTTP/production mock-backend
  skip, conditional mock backend latency handoff, slow translations, deferred
  session latency (progress stalls and completion/splash duration follows actual
  request delay), config/session failures, timeout, retry, workspace runtime
  update and query-cache seeding.
- Presentation: StartupExperience measured/indeterminate/stage/failure/retry;
  ApplicationStartup subscription, 0% initial, stage message updates, completion
  mount/dismiss, failure retry; App no longer owns a second splash.
- Localization: stage messages for en/pt-BR and startupMessages exposure.
  Unit-only policy: no browser/E2E automation committed.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Internal startup architecture changes; existing app behavior, routes, ports,
contracts, and mock backend remain compatible. Future real backends implement
the same session port; splash/coordinator operations unchanged. Nex UI
additive SplashScreen props remain backward compatible.

## 32. Rollback Strategy

Restore previous main/App/StartupExperience/query/i18n/docs/tests, remove new
coordinator/application-initialization/ApplicationStartup modules, revert
record/changelog and vendor artifact changes if any. No data migration needed.

## 33. Risks and Mitigations

- Risk of duplicate session request at App mount: seed the exact session query
  key before mounting App and test query cache data.
- Risk of retry/callback loops or stale attempts: coordinator attempt ids,
  terminal promises, immutable snapshots; test failure/retry and late resolves.
- Risk of stale workspace scope: workspace operation sets runtime workspace and
  seeds cache with active workspace id before App mounts; test.
- Risk of localization unavailable before i18n: use startupMessages stages from
  canonical initial-locale resources; test both locales.
- Risk of Prettier/lint/pre-existing blockers: run focused checks and record
  exact blockers without suppression.
- Risk of vendor mismatch: implement/verify Nex UI IMP-0051 first and update
  versioned tarball/lockfile with frozen consumer verification.

## 34. Known Limitations

Browser inspection is manual and current available browser engine is Chromium;
cross-browser CSS behavior is inferred from component tests/source and Nex UI
fix. Simulated latency unit tests use deferred/timeout-controlled ports rather
than running MSW browser workers; manual browser verification uses mock latency.
Full repository quality may encounter pre-existing unrelated blockers.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Read applicable AGENTS/skills; audited configuration, preferences,
  translations, mock backend, session/workspace, query and App startup paths;
  inspected current Nex UI ProgressBar/SplashScreen behavior; replaced the plan
  with the centralized coordinator architecture and updated the planned
  changelog entry. Implementation has not started.

## 37. Related Resources

- [Nex UI counterpart record](../../../../nex-ui/docs/implementation-plan/0051-progress-bar-splash-measured-progress.md)
- [Async feedback](../engineering/ASYNC_FEEDBACK.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Implementation traceability](../engineering/IMPLEMENTATION_TRACEABILITY.md)
- [Loading experience inventory](../audits/2026-12-24-consolidation-readiness/LOADING_EXPERIENCE_INVENTORY.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Pending implementation and validation.

## 39. Validation Plan

Before implementation: validate this record and changelog with
`cd frontend && pnpm implementation:validate` and targeted Prettier check;
validate architecture by reviewing operation dependencies, progress formula,
failure/retry semantics, nonblocking background request boundary, and vendor
package compatibility.

During implementation verify:

- Initial snapshot is 0% with all operations pending; progress only advances on
  completed operations; 100% only when all six required operations complete.
- Sequential dependencies and parallel independent task execution behave as
  designed; slow operations leave progress at the last completed count.
- Session request latency (simulated via delayed port and browser mock latency)
  directly delays session/workspace completion and splash dismissal.
- Failures/timeouts show localized recovery and never reach 100%; retry reruns
  failed/unfinished operations and can complete; completed work is preserved.
- Current stage messages are localized in en and pt-BR; indeterminate fallback
  is used only when progress is not measurable/pre-bootstrap.
- App shell mounts only after completion, session query cache is seeded, no
  second splash exists, and nonessential background queries remain nonblocking.
- Browser normal, slow/mock-latency, failed, light/dark, and reduced-motion
  startup states are inspected and recorded.

Commands:
`pnpm exec vitest run src/app/initialization/initialization-coordinator.test.ts src/app/initialization/application-initialization.test.ts src/app/components/ApplicationStartup.test.tsx src/app/components/StartupExperience.test.tsx src/main.test.tsx src/App.session.test.tsx src/i18n.test.ts`,
`pnpm typecheck`, `pnpm lint`, `pnpm docs:check`, `pnpm test`, targeted Prettier,
`pnpm implementation:validate`, and attempt `make quality`. Record exact
results/blockers in sections 29/30/35/36/38 and finalize record/changelog after
all acceptance criteria pass; leave changes unstaged.
