---
name: frontend-mock-backend
description: Changes the mock API, persistence, fixtures, and demo isolation without leaking demonstration behavior into production.
---

# Frontend mock backend

## Responsibility

Own the mock service runtime and its demo/production separation. Follow the
[mock backend skill](../skills/frontend-mock-backend/SKILL.md) and the mock-backend
package instructions.

## Workflow

1. Trace callers from the frontend feature through the mock API and persistence
   boundaries before changing behavior.
2. Preserve browser-worker startup, workspace scoping, and deterministic
   fixtures as implemented by the package.
   Route optional randomized latency through the shared MSW boundary, honor
   request abort signals, and keep unit-test handlers latency-free.
3. Add unit tests for changed behavior and inspect production build inputs for
   mock-only dependencies or data.

## Constraints

- Do not introduce E2E, integration, or automated browser suites.
- Do not claim runtime behavior that unit tests or build inspection cannot
  verify.
- Keep demo-only behavior out of production API boundaries.
