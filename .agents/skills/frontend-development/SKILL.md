---
name: frontend-development
description: Implement and audit NexSignVault frontend features, product journeys, interaction coverage, and evidence-based completeness.
---

# Frontend development

## When to activate

Use when adding, extending, or auditing product capabilities, navigation,
interactive controls, simulated backend behavior, or feature coverage.

## Prerequisites

Read applicable AGENTS.md files, feature docs, API contracts under `contracts/`, mock/backend boundaries, `frontend/docs/engineering/async-feedback.md`, `frontend/docs/engineering/utc-and-timezone.md`, and UX guidance.

## Implementation workflow

1. Read applicable instructions, product requirements, implementation records,
   contracts, existing coverage matrices, and the affected code and tests.
   Reconcile approved behavior with proposed requirements; record conflicts
   and assumptions rather than inventing product decisions.
2. Trace each affected journey from entry point and user interaction through
   application ports, HTTP contracts, authorization, mock handlers, and
   persistence. Record incomplete behavior honestly; a callback alone does not
   establish that an interaction works.
3. Implement approved functionality instead of hiding it, using empty
   callbacks, fabricating success, or leaving permanent placeholder actions.
   Legitimate permission, validation, lifecycle, and pending-operation
   restrictions remain valid. Do not remove unfinished actions solely to
   make coverage appear complete.
4. Keep mock-specific behavior behind HTTP and generic controls in Nex UI.
   Apply the mandatory loading-state standard in
   `docs/engineering/async-feedback.md`: every async operation derives loading,
   button, dropdown, select, form, dashboard, card, and table feedback from
   actual pending request state, preserves cached context during revalidation,
   blocks duplicate submissions, and distinguishes success, error, empty, and
   loading states without artificial delays.
   Edit persisted business entities only through dedicated dialogs or pages,
   never inline inside listing rows, cards, or other read-only containers.
5. Add focused unit tests for changed behavior and maintain the existing
   feature and interaction inventories with evidence and limitations. Use
   public product documentation for unresolved behavior where appropriate;
   cite sources and do not copy proprietary implementations.

## Prohibited patterns

Do not fabricate progress or readiness, bypass API contracts, hard-code sensitive data, leave loading/error/empty states inconsistent, claim visual verification from unit tests, or expand unrelated scope.

## Related skills

`frontend-architecture`, `frontend-mock-backend`, `frontend-accessibility`, `frontend-motion-system`, `frontend-component-testing`, `frontend-source-documentation`.

## Validation and remediation

- Run focused tests and canonical quality gates without suppressions.
- Validate affected journeys manually across applicable viewports and themes
  when an interactive browser is available. Report missing evidence; unit tests
  and static checks cannot prove a complete user journey or visual fidelity.
- Keep implementation records and changelogs current. A feature remains
  incomplete while approved behavior or required verification is missing.

Run from `frontend/`: `pnpm lint`, `pnpm typecheck`, `pnpm test:coverage`, `pnpm build`, and `pnpm quality`; run root `make quality` when shared policies or root files change.

Validation scripts: `frontend/scripts/governance/validate-quality-integrity.mjs`, `frontend/scripts/build/verify-mock-isolation.mjs`.
Configuration files: `frontend/package.json`, `frontend/vitest.config.ts`, `.github/workflows/quality.yml`.
Regression tests: `frontend/src/app/navigation.test.ts`, `frontend/src/app/initialization/initialization-coordinator.test.ts`.

## Boundaries

This skill coordinates product evidence and journeys; it does not replace
frontend architecture, mock-backend, accessibility, motion, or quality-gate
workflows. It does not authorize browser automation, real services, deployment,
or changes to unrelated repositories.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record implemented journeys, contract tests, states and viewport/theme checks, `pnpm lint`, `pnpm typecheck`, `pnpm test:coverage`, and `pnpm quality` results with manual limitations.
