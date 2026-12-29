---
name: frontend-mock-backend
description: Implement and validate NexSignVault's frontend mock API, persistence, fixtures, and production isolation.
---

# Frontend mock backend

## When to activate

Use this workflow when changing `frontend/packages/mock-backend`, demo fixtures,
browser-worker startup, mock persistence, mock API contracts, or the boundary
between the web app and mock services.

## Prerequisites

Read `frontend/AGENTS.md`, `frontend/packages/mock-backend`, `frontend/scripts/build/verify-mock-isolation.mjs`, `frontend/package.json`, and API contracts under `contracts/`.

## Implementation workflow

1. Read `frontend/packages/mock-backend/AGENTS.md`,
   `docs/architecture/architectural-contracts.md`, the compliance matrix, and
   the owning code and tests.
2. Keep handlers and transport concerns in adapters, business operations in
   application use cases, and state access behind application-owned ports.
   Compose these pieces in the mock package entry point, not in web features.
3. Reuse public `@nexsignvault/contracts` and `@nexsignvault/validation` exports for API
   shapes. Validate untrusted requests and generated responses at the boundary;
   never copy shared schemas into the mock package.
   Validate timestamps as UTC RFC 3339 with `Z`, serialize with
   `serializeUtcTimestamp`, preserve date-only calendar values, and store IANA
   timezone preferences instead of offsets. Follow the
   [UTC and timezone policy](../../../frontend/docs/engineering/utc-and-timezone.md).
4. Keep deterministic in-memory persistence for tests and workspace-scoped
   browser persistence in versioned IndexedDB. Migrate legacy local-storage
   state only after the IndexedDB transaction commits; retain the old value on
   parse, validation, storage, or transaction failure.
5. Start `@nexsignvault/mock-backend/browser` only for mock API mode in development
   or explicit demo builds. Keep fixtures and MSW out of the production
   application bundle.
   Apply configured randomized latency and failure simulation only at the
   shared MSW handler boundary, validate mock-mode settings, honor request
   cancellation, and disable simulation in the deterministic test entry point.
   Mock latency must reach the UI only through real pending API promises; never
   mirror it with frontend timers or fabricated loading state.
6. Add focused tests for request validation, stable errors, list/query
   behavior, persistence, and state isolation when the changed behavior
   affects those concerns, including UTC/date-only timezone behavior.

## Prohibited patterns

Do not leak mock workers, fixtures, markers, or dependencies into production assets, weaken isolation checks, use real services, or invoke browser/E2E suites.

## Related skills

`frontend-architecture`, `frontend-development`, `frontend-component-testing`, `frontend-quality-validation`.

## Validation and remediation

- Run these pnpm commands from `frontend/`.
- Run `pnpm --filter @nexsignvault/mock-backend typecheck` and
  `pnpm --filter @nexsignvault/mock-backend test`.
- Run `pnpm --filter @nexsignvault/web build` and
  `pnpm --filter @nexsignvault/web build:demo`.
- Inspect production assets for mock package, worker, and fixture markers;
  confirm the demo output includes the worker. Do not add or run E2E/browser
  suites; report runtime behavior that unit tests cannot verify.
- Run `pnpm lint:architecture`, `pnpm lint:dead-code`, and `pnpm quality`.
- Resolve findings at their source. Do not hide mock dependencies or weaken
  production/demo boundaries to satisfy a checker.

Validation scripts: `frontend/scripts/build/verify-mock-isolation.mjs`, `frontend/scripts/governance/validate-quality-integrity.mjs`.
Configuration files: `frontend/package.json`, `frontend/vite.config.ts`.
Regression tests: `frontend/scripts/build/verify-mock-isolation.test.mjs`, `frontend/scripts/governance/validate-quality-integrity.test.mjs`.

## Boundaries

This skill owns the mock service and its runtime isolation. Use
[frontend-architecture](../frontend-architecture/SKILL.md) for application
ports and web feature composition, and
[frontend-quality-validation](../frontend-quality-validation/SKILL.md) for check
remediation.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record mock behavior changes, `pnpm --filter @nexsignvault/mock-backend typecheck`, its tests, web production/demo builds, isolation output, `pnpm lint:architecture`, `pnpm lint:dead-code`, and `pnpm quality`.
