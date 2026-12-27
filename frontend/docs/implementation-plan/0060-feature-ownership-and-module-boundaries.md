---
id: IMP-0060
title: "Feature ownership and architectural module boundaries"
repository: nexsignvault/frontend
area: "architecture"
type: "refactor"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["IMP-0059"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0060 — Feature ownership and architectural module boundaries

## 1. Executive Summary

Move remaining business-specific state, query keys, React Query hooks, and
presentation feedback into their owning feature modules; remove feature code
from the application shell and shared utilities; give notifications and
dashboard explicit ownership; and strengthen dependency-cruiser and custom
ESLint boundary rules.

## 2. Background and Context

The application shell currently owns envelope query keys and state hooks,
dashboard attention logic, and the envelope query status component. Contacts
and templates import query infrastructure from `src/app/query`. The
notifications module exists as empty directories while its popover is rendered
by the app shell. Shared HTTP response normalization imports a Problem Details
schema from the envelope validation export.

## 3. Problem Statement

Feature-specific behavior is scattered across `src/app` and shared code, making
module ownership incomplete and allowing feature modules to depend on the
application shell. Existing enforcement covers UI-to-adapter and private
cross-feature imports but not module-to-shell or shared-to-feature boundaries.

## 4. Motivation

A clear ownership boundary keeps the shell responsible for composition,
startup, routing, providers, and cross-module coordination while feature
modules own their business rules, state, queries, and presentation.

## 5. Objectives

- Move envelope hooks, query keys, and query status UI into the envelope module.
- Move dashboard attention loading into the dashboard module.
- Move contact, document, and template query keys into their owning modules.
- Give notifications a real presentation module and remove it from the shell.
- Move document-specific formatting out of generic shared formatting.
- Move generic Problem Details validation out of envelope validation.
- Remove feature-module imports from `src/app`.
- Add dependency-cruiser and custom ESLint enforcement for the resulting layers.
- Preserve React Query invalidation, real loading states, URL state, filters,
  pagination, MSW behavior, and the Nex UI package boundary.

## 6. Non-Objectives

- Do not create repositories, global services, or speculative abstractions.
- Do not add layers where no meaningful responsibility exists.
- Do not alter product behavior, API contracts, or visual composition.
- Do not add browser, integration, or visual test infrastructure.
- Do not weaken quality, lint, architecture, or security gates.

## 7. Requirements

- Feature-specific hooks and business rules live under their owning module.
- The shell composes modules and does not own feature queries or business rules.
- Modules never import the application shell.
- Cross-feature imports use public module indexes.
- Shared utilities remain business-neutral and do not depend on feature modules.
- Dependency-cruiser and custom ESLint rules fail on boundary violations.
- Existing feature tests and complete quality checks pass after the moves.

## 8. Acceptance Criteria

1. `src/app` contains no envelope-specific query keys, query hooks, dashboard
   attention hook, or envelope query status component.
2. Contacts, templates, documents, envelopes, global search, dashboard, and
   notifications have explicit module public APIs and documented ownership.
3. Shared HTTP response validation uses a feature-neutral Problem Details
   schema export.
4. Dependency-cruiser and custom ESLint reject module-to-shell, shared-to-
   feature, and private cross-feature imports.
5. All affected unit tests pass and the complete quality pipeline is reported.

## 9. Existing Implementation Analysis

- `src/app/hooks/use-envelope-*.ts` owns envelope create, list, pagination, and
  aggregate state behavior.
- `src/app/hooks/use-dashboard-attention.ts` owns dashboard attention loading.
- `src/app/query/envelope-query-keys.ts` owns envelope cache keys.
- `src/app/query/server-query-keys.ts` owns contact, document, template, and
  envelope keys, and contact/template hooks import it from modules.
- `src/app/components/EnvelopeQueryStatus.tsx` owns envelope query feedback.
- `src/app/components/AppMenuPopovers.tsx` owns the notifications popover while
  `src/modules/notifications` has no source files.
- `src/shared/formatting/presentation-formatters.ts` owns document-specific file
  size and MIME-label formatting.
- `src/shared/http/api-response.ts` imports `clientProblemDetailsSchema` from
  `@nexsignvault/validation/envelopes`.
- Dependency-cruiser currently enforces UI/application/domain adapter direction
  and cross-feature private imports through ESLint, but not module-to-shell or
  shared-to-feature direction.

## 10. Impact Analysis

Affected areas: application hooks, query keys and tests, envelope presentation,
dashboard presentation, notifications presentation, shared formatting and HTTP
validation, validation package Problem Details export, module AGENTS/index
files, component inventory, architecture compliance docs, dependency-cruiser,
custom ESLint plugin/config/tests/docs, and changelog.

## 11. Architecture and Design

- Envelope module owns `application/envelope-query-keys.ts`,
  `presentation/hooks/use-envelope-*.ts`, and
  `presentation/components/EnvelopeQueryStatus.tsx`.
- Dashboard owns `presentation/use-dashboard-attention.ts` and consumes the
  public envelope list query hook.
- Notifications owns its `presentation/NotificationPopover.tsx` and receives
  shell navigation through callbacks.
- Each feature application index exports its ports and query keys; presentation
  indexes export cross-feature hooks and components required by the shell.
- Shared query error handling becomes business-neutral; active query
  invalidation remains in feature hooks.
- Dependency-cruiser forbids module-to-app and shared-to-module/app imports;
  ESLint rejects feature-to-shell imports and private cross-feature imports.

## 12. Alternatives Considered

- Keep feature hooks in `src/app` and document exceptions: rejected; violates
  feature ownership.
- Move all query state into one shared service: rejected; couples unrelated
  features and hides ownership.
- Create new domain or application layers without responsibilities: rejected;
  only meaningful layers are added.
- Rely only on folder conventions: rejected; dependency-cruiser and ESLint must
  enforce the rules.

## 13. Technical Decisions

- Move existing hooks without changing their request, cache, or UI behavior.
- Use module public indexes for shell and cross-feature imports.
- Move generic Problem Details schemas to a validation-level module.
- Keep session and cross-module revalidation policy in the app shell.

## 14. Implementation Strategy

1. Create and validate this plan and changelog entry.
2. Move query keys to modules and update imports/tests.
3. Move envelope hooks/status and dashboard attention hook; add notifications
   presentation.
4. Extract document formatting and generic Problem Details validation.
5. Add dependency-cruiser and ESLint rules with tests and docs.
6. Run focused tests, lint, architecture validation, typecheck, and quality.

## 15. Atomic Commit Plan

No staging or commits in runtime; moves, docs, rules, and tests remain unstaged
for human review in coherent units.

## 16. Detailed Implementation

Implementation has not started. Actual edits and validation results are recorded
after execution.

## 17. Affected Files and Modules

`src/app/**`, `src/modules/**`, `src/shared/**`, `packages/validation/**`,
`packages/eslint-plugin-nexsignvault/**`, `packages/eslint-config/**`,
`.dependency-cruiser.mjs`, architecture/module docs, tests, and this record.

## 18. Public API and Contract Changes

No product API changes. Module public indexes gain query-key and hook exports;
generic Problem Details validation gets a feature-neutral public export.

## 19. Dependencies

No new packages are required.

## 20. Data and State Changes

No persisted data changes. React Query keys and invalidation behavior remain
compatible.

## 21. Security Considerations

No credential, transport, or authentication changes. Error normalization keeps
safe validated failures.

## 22. Performance Considerations

No runtime performance regression; moved hooks retain existing queries and
memoization behavior.

## 23. Accessibility Considerations

Envelope query feedback and notification presentation retain existing labels,
roles, and focus behavior.

## 24. Internationalization Considerations

Existing localized resources and translation keys remain unchanged.

## 25. Theme and UI/UX Considerations

No visual changes. Existing Nex UI component boundaries and motion behavior
remain unchanged.

## 26. Error Handling

Moved hooks retain normalized error codes and retry behavior; generic Problem
Details validation preserves safe malformed-response handling.

## 27. Edge Cases

- Query keys must retain workspace and query identity.
- URL-backed envelope pagination and filters must remain compatible.
- Cross-module dashboard attention must continue using the envelope list port.
- Notifications remains presentation-only until a real notification contract
  exists.

## 28. Unit Testing Strategy

Move affected tests with their modules, update import paths, add focused tests
for new boundary rules, and retain all existing query and presentation
coverage.

## 29. Actual Unit Test Results

Pending execution.

## 30. Quality Gate Results

Pending execution.

## 31. Migration and Compatibility

Internal refactor only; existing feature behavior and public routes remain
compatible.

## 32. Rollback Strategy

Restore moved files and configuration; no persisted data migration is involved.

## 33. Risks and Mitigations

- Risk of import path drift: run typecheck, lint, and dependency-cruiser.
- Risk of query-key behavior change: keep key structures and move tests.
- Risk of circular imports: enforce module public API and shell direction rules.

## 34. Known Limitations

Pre-existing frontend type/build failures outside this refactor may still block
the complete quality pipeline and must be reported separately without
weakening gates.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Audited application, shared, module, validation, and boundary
  configuration files; created planned record.

## 37. Related Resources

- [Architectural contracts](../architecture/ARCHITECTURAL_CONTRACTS.md)
- [Frontend architecture skill](../../../.github/skills/frontend-architecture/SKILL.md)
- [Custom ESLint rules](../engineering/CUSTOM_ESLINT_RULES.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Pending implementation and validation.

## 39. Validation Plan

Run focused unit tests for moved modules and boundary rules, then
`pnpm implementation:validate`, `pnpm lint`, `pnpm lint:architecture`,
`pnpm typecheck`, and the complete `pnpm quality` pipeline; verify no feature
module imports `src/app`, no app code owns moved feature logic, and report exact
results and any pre-existing blockers.
