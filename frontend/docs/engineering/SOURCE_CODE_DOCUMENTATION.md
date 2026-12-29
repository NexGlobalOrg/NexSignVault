# Source code documentation standard

## Scope and language

All author-maintained declarations covered by this policy require accurate,
professional English JSDoc/TSDoc. Generated files, third-party code, imports,
re-exports, JSX elements, trivial local variables, and simple anonymous
callbacks without independent responsibility are excluded. Complex anonymous
behavior must be extracted into a named, documented function.

A comment's presence does not satisfy this standard. Documentation must explain
the declaration's actual purpose, responsibility, behavior, or constraints;
format labels, tag-only blocks, name repetition, and generic placeholder prose
are not meaningful documentation.

Document functions and methods (including private helpers and named arrow
functions), classes and members, constructors, interfaces and meaningful
properties, type aliases and generic parameters, enums, React components and
hooks, schemas, validators, adapters, meaningful constants, configuration
contracts, and domain/application boundaries.

## Required content

Every declaration needs a concise description and `@remarks` explaining its
purpose, responsibility, behavior, constraints, and architectural context.
For functions, describe every parameter and return value, including `void`.
Document propagated errors, observable side effects, preconditions,
postconditions, invariants, security and accessibility concerns, and relevant
complexity when applicable. Public APIs and complex declarations require an
example and useful `@see` references where related declarations provide
important context.

Do not duplicate TypeScript types in prose, repeat declaration names, use
placeholder wording, or claim guarantees unsupported by the implementation.
For a function with no returned value, use `@returns {void}` with an accurate
description; the explicit tag type distinguishes a valid void return from a
missing return expression. Read the implementation and relevant callers
before documenting behavior.

## Syntax and enforcement

Use `/** ... */` comments and the approved tags in
[DOCUMENTATION_TAGS.md](./DOCUMENTATION_TAGS.md). Shared ESLint configuration
uses `eslint-plugin-jsdoc` and the NexSignVault `documentation-remarks` rule
across maintained JavaScript and TypeScript, including tests and root tooling.
The custom rule requires a meaningful summary and populated `@remarks`, and
rejects metadata-only blocks and known placeholder phrases. Maintained JSDoc
rules validate declaration coverage and descriptions for applicable tags.
`jsdoc/require-returns` and `jsdoc/require-returns-description` enforce
meaningful return tags and descriptions, including for `void` functions. All
documentation violations are errors; lint runs with `--max-warnings=0`.

OpenAPI remains the canonical API documentation source. Contract generation
normalizes generator comments through the TypeScript AST, removing redundant
format and enum labels while preserving schema validation metadata and types.
The contract tests compare regenerated output and assert required OpenAPI
descriptions, so manual edits to generated TypeScript are not a supported fix.

JSDoc/TSDoc documentation comments are the only comments permitted in source
code. Standalone `//`, `/* ... */`, and other non-documentation comments are
prohibited; express necessary context through precise names and structure, or
document the relevant declaration. ESLint enforces this with
`nexsignvault/no-non-documentation-comments`. The independent quality-integrity
scanner checks actual comments in repository source, including files excluded
from ESLint, while ignoring comment-like text inside strings and templates.

The static checks validate presence, syntax, tags, parameter coverage, return
documentation, and common placeholders. They cannot establish semantic
accuracy; reviewers must compare comments with implementation, callers,
contracts, and tests. See [DOCUMENTATION_REVIEW.md](./DOCUMENTATION_REVIEW.md).

`jsdoc/require-returns-check` is intentionally disabled with explicit approval
because it treats mandatory no-value return descriptions as missing JavaScript
return expressions. In TypeScript, the upstream `jsdoc/no-types` rule rejects
redundant parameter and return types, including `{void}`. The complementary
`nexsignvault/no-redundant-jsdoc-types` rule permits an accurate `{void}` in
JavaScript, where the annotation is not duplicated by a TypeScript signature.

## Maintenance

Update documentation in the same change as behavior, signatures, constraints,
returns, errors, side effects, or architecture. Never use ESLint suppression
comments to silence documentation findings. Fix the source or report a genuine
tooling blocker and request approval before changing centralized enforcement.

See [DOCUMENTATION_EXAMPLES.md](./DOCUMENTATION_EXAMPLES.md), the
[frontend-source-documentation skill](../../../.agents/skills/frontend-source-documentation/SKILL.md),
and [QUALITY_GATES.md](./QUALITY_GATES.md).
