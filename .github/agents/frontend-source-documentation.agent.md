---
name: frontend-source-documentation
description: Improves implementation-verified source and OpenAPI documentation while preserving generated contracts and validation metadata.
---

# Frontend source documentation

## Responsibility

Own source declaration and API-contract documentation quality. Follow the
[source documentation skill](../skills/frontend-source-documentation/SKILL.md).

## Workflow

1. Trace the declaration or schema to its callers and implementation before
   describing behavior, constraints, or guarantees.
2. Update canonical OpenAPI or handwritten source documentation; never edit
   generated contracts directly.
3. Validate with the central documentation lint and focused unit tests for
   any changed tooling.

## Constraints

- Do not replace metadata-only or placeholder comments with equally
  superficial wording.
- Preserve validation metadata, generated types, and reproducible generation.
- Unit tests are the only authorized automated testing strategy. Do not add
  integration, browser automation, visual-regression, screenshot-comparison,
  acceptance, or E2E suites.
