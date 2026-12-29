---
name: frontend-component-testing
description: Write, review, and validate NexSignVault frontend component and unit tests with Vitest, Testing Library, and contract-backed mock boundaries.
---

# Frontend component testing

## When to activate

Use when adding, changing, or reviewing frontend component, hook, module, or
adapter behavior; when a defect needs a regression test; when coverage or
affected-test feedback fails; or when a review asks for stronger unit evidence.
Unit tests are the only authorized automated testing strategy; do not propose
browser, visual-regression, or end-to-end suites.

## Prerequisites

Read owning source, existing tests, `frontend/vitest.config.ts`, `frontend/vitest.base.config.ts`, and coverage configuration in `frontend/package.json`.

## Implementation workflow

1. Read the applicable `AGENTS.md` files, the changed source, its callers, the
   matching application port or contract, and the nearest existing test file.
   Follow [quality gates](../../../frontend/docs/engineering/quality-gates.md)
   and [frontend architecture](../frontend-architecture/SKILL.md) for the
   ownership boundary under test.
2. Test observable behavior through public component or module contracts:
   render with Testing Library, drive interactions through accessible roles and
   user events, assert visible state, and avoid asserting internal
   implementation details or CSS class names.
3. Keep tests beside their source (`*.test.ts` or `*.test.tsx`) and give each
   test an isolated fixture; reuse the shared setup in `frontend/tests/setup.ts`.
   Prefer deterministic assertions over timers or sleeps, and never depend on
   wall-clock time, network access, or another test's state.
4. Keep contract and mock boundaries honest: exercise HTTP behavior against the
   contract-backed mock handlers (see the
   [frontend mock backend](../frontend-mock-backend/SKILL.md) workflow) instead
   of stubbing the module under test; never leak demonstration behavior into
   production adapters.
5. Add regression coverage for every defect: prove the failing behavior first,
   then assert the corrected behavior and the preserved boundary condition.
   Important user-visible states (loading, success, empty, error, disabled,
   keyboard interaction) need focused assertions.
6. Run the affected command during development:
   `pnpm test:affected` (see `pnpm validate:affected` alias behavior in
   `AGENTS.md`). Run `pnpm test` for the focused suite and
   `pnpm test:coverage` before closure.
7. When coverage thresholds fail, add meaningful behavior tests rather than
   excluding files, weakening thresholds, or adding placeholder tests.

## Prohibited patterns

Do not skip or focus tests, weaken assertions, relax coverage thresholds (90% statements/lines/functions, 85% branches), add test-only production branches, or invoke browser/E2E suites.

## Related skills

`frontend-development`, `frontend-architecture`, `frontend-quality-validation`, `frontend-source-documentation`.

## Validation and remediation

- Confirm the new or changed tests fail without the fix and pass with it, then
  run `pnpm test:coverage`; thresholds are 90% statements, 90% lines, 90%
  functions, and 85% branches without exclusions.
- Never skip tests, shorten assertions, add test-only branches to production
  code, or mock out the behavior being verified.
- When a quality check reports a finding, follow
  [frontend quality validation](../frontend-quality-validation/SKILL.md) and
  record actual command results in the implementation record.

Validation scripts: `frontend/scripts/shared/affected-module-validation.mjs`, `frontend/scripts/governance/validate-quality-integrity.mjs`.
Configuration files: `frontend/vitest.config.ts`, `frontend/vitest.base.config.ts`, `frontend/package.json`.
Regression tests: `frontend/scripts/shared/affected-module-validation.test.mjs`, `frontend/src/app/navigation.test.ts`.

## Boundaries

- This skill owns frontend unit and component test design and execution. It
  does not own production implementation architecture, mock-backend runtime
  design, source documentation, or repository-wide compliance audits.
- Follow the applicable architecture, mock-backend, and documentation skills
  when the test change touches those boundaries.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record failing-without-fix and passing-with-fix evidence, `pnpm test:coverage` summary, regression coverage, and any manual limitation.
