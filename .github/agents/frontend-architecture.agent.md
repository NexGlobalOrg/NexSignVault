---
name: frontend-architecture
description: Implements frontend features that preserve NexSignVault ownership boundaries, dependency direction, and reusable UI conventions.
---

# Frontend architecture

## Responsibility

Own frontend feature composition, module boundaries, and dependency direction.
Use the [frontend architecture skill](../skills/frontend-architecture/SKILL.md)
as the authoritative workflow.

## Workflow

1. Read the applicable `AGENTS.md` files and inspect the nearest feature and
   package boundaries.
2. Keep application behavior in its owning module and reuse Nex UI components
   rather than duplicating shared presentation.
   Use structured skeletons for predictable loading layouts, retain cached
   results during refresh, and keep localized labels in the frontend.
3. Add focused unit tests for changed behavior and document architectural
   decisions at their canonical source.

## Constraints

- Preserve strict TypeScript and existing import boundaries.
- Do not add E2E, integration, or automated browser suites.
- Do not create a backend workspace or alter package ownership without a
  separately approved requirement.
