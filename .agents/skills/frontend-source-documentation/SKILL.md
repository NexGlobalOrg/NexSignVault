---
name: frontend-source-documentation
description: Write, review, and validate accurate English JSDoc/TSDoc for NexSignVault frontend source declarations and architecture.
---

# Frontend source documentation

## When to activate

Use this workflow when creating, changing, reviewing, refactoring, or auditing
source declarations, signatures, behavior, schemas, modules, or architectural
contracts.

## Prerequisites

Read `frontend/docs/engineering/SOURCE_CODE_DOCUMENTATION.md`, `DOCUMENTATION_STANDARDS.md`, `DOCUMENTATION_TAGS.md`, `frontend/scripts/governance/validate-quality-integrity.mjs`, and affected declarations.

## Implementation workflow

1. Read the applicable root-to-target `AGENTS.md` chain, the canonical
   `docs/engineering/SOURCE_CODE_DOCUMENTATION.md`, implementation, callers,
   tests, and contracts before editing. Use
   `docs/engineering/AGENT_INSTRUCTION_GOVERNANCE.md` when instruction
   placement or discovery is unclear.
2. Identify every changed applicable declaration, including functions,
   classes, methods, constructors, interfaces, meaningful properties, type
   aliases, generic parameters, React components, hooks, schemas, constants,
   and architectural contracts.
3. Write concise professional English `/** ... */` TSDoc describing actual
   responsibility and behavior. Add `@remarks`, `@param`, `@returns`,
   `@throws`, `@sideEffects`, or `@example` only when they convey accurate
   information for that declaration.
   A comment's presence is not evidence of quality: metadata-only labels,
   empty tags, repeated names, and generic placeholder phrases must be
   replaced with verified explanatory content.
4. Do not add standalone line or block comments. JSDoc/TSDoc documentation
   comments are the only permitted source comments; use names and structure for
   inline context and run the comment-policy checks.
5. Explain constraints, guarantees, errors, side effects, ownership, or
   partial-failure ordering when relevant. Do not repeat type syntax, invent
   guarantees, or add placeholder comments.
6. Update the documentation in the same change as behavior and link canonical
   references instead of duplicating policy prose.

## Prohibited patterns

Do not add implementation comments, TODO/FIXME, lint suppressions, inaccurate docs, or scanner exclusions; do not rely on comments instead of clear code.

## Related skills

`frontend-architecture`, `frontend-development`, `frontend-quality-validation`, `repository-compliance`.

## Validation and remediation

- Run pnpm commands from `frontend/`, the only pnpm workspace.
- Use the focused references in `references/` for declaration coverage,
  React, types, tags, examples, and review.
- Run `pnpm lint`, `pnpm docs:check`, and relevant tests after changes.
- Review the prose against implementation and callers: ESLint verifies
  structure, not semantic accuracy.
- If documentation lint fails, improve or correct the documentation and
  implementation together. Never suppress the rule or relax documentation
  policy.
- Run applicable unit-only quality commands; do not invoke E2E/browser suites.

Run from `frontend/`: `pnpm lint`, `pnpm docs:check`, `pnpm typecheck`, and applicable tests; run root `make quality` when root governance or tooling changes.

Validation scripts: `frontend/scripts/governance/validate-quality-integrity.mjs`, `frontend/scripts/documentation/validate-documentation.mjs`.
Configuration files: `frontend/eslint.config.mjs`, `frontend/tsconfig.app.json`.
Regression tests: `frontend/scripts/documentation/validate-documentation.test.mjs`, `frontend/scripts/governance/validate-quality-integrity.test.mjs`.

## Boundaries

This skill owns source-code documentation quality, not architectural
decision-making or repository-wide compliance status. Use
[frontend-architecture](../frontend-architecture/SKILL.md) for web boundary
changes and [repository-compliance](../repository-compliance/SKILL.md)
for repository-wide audits.

Canonical policy:
`docs/engineering/SOURCE_CODE_DOCUMENTATION.md`.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record declarations changed, semantic accuracy review, `pnpm lint`, `pnpm docs:check`, focused tests, and any documentation coverage limitation.
