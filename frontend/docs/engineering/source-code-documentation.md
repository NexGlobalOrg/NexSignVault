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
[source-code-documentation.md](./source-code-documentation.md). Shared ESLint configuration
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
contracts, and tests. See [source-code-documentation.md](./source-code-documentation.md).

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

See [source-code-documentation.md](./source-code-documentation.md), the
[frontend-source-documentation skill](../../../.agents/skills/frontend-source-documentation/SKILL.md),
and [quality-gates.md](./quality-gates.md).

## Documentation Tags

Use TypeScript types as the source of type information; do not repeat types in
`@param` or `@returns` unless a tool requires them.

| Tag                 | Requirement                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------- |
| Summary description | Required for every documented declaration.                                                   |
| `@remarks`          | Required for every declaration; explain motivation, behavior, constraints, and architecture. |
| `@param`            | Required for each function parameter, with a meaningful description.                         |
| `@returns`          | Required for functions and methods, including `void`; constructors are excluded.             |
| `@typeParam`        | Required for every generic parameter.                                                        |
| `@throws`           | Required when exceptions or promise rejections may propagate.                                |
| `@example`          | Required for public APIs and complex declarations.                                           |
| `@see`              | Required when related declarations provide important context.                                |
| `@sideEffects`      | Required when observable or external state changes.                                          |
| `@preconditions`    | Required when execution depends on specific conditions.                                      |
| `@postconditions`   | Required when meaningful guarantees are provided.                                            |
| `@invariants`       | Required when important invariants are maintained.                                           |
| `@security`         | Required when security behavior is relevant.                                                 |
| `@accessibility`    | Required when accessibility behavior is relevant.                                            |
| `@complexity`       | Required when computational complexity is significant.                                       |
| `@deprecated`       | Required when a declaration is deprecated.                                                   |
| `@defaultValue`     | Required when a meaningful default needs explanation.                                        |

Custom tags are registered in the centralized JSDoc/TSDoc configuration.
Only include conditionally relevant tags; irrelevant tags make documentation
less accurate rather than more complete.

## Documentation Examples

## Complete function

```ts
/**
 * Stores the supported language selected for the current browser session.
 *
 * @remarks
 * Updates the document language before persisting the preference. If storage
 * fails, the document attribute may already have changed.
 *
 * @param language - Requested locale identifier.
 * @returns Nothing; the browser state is updated as a side effect.
 * @throws DOMException - When browser storage rejects the write.
 * @sideEffects Updates the document language and local storage.
 * @preconditions Must be called in a browser environment.
 * @example
 * persistLanguage("pt-BR");
 */
function persistLanguage(language: string): void {
  // Implementation omitted.
}
```

The example's description is useful because it states the behavior and partial
failure ordering. The implementation comment is illustrative, not a required
source comment.

## Type contract

```ts
/**
 * Describes the normalized validation issue returned by provider adapters.
 *
 * @remarks
 * Keeps application callers independent of provider-specific validation
 * error shapes.
 */
interface ValidationIssue {
  /** Stable machine-readable identifier suitable for application handling. */
  code: string;

  /** Human-readable message intended for the current validation boundary. */
  message: string;
}
```

## Invalid patterns

Avoid name-only comments such as `/** Gets user. */`, placeholders such as
`/** TODO: document this. */`, type restatements such as `@param {string}
language`, and unsupported claims such as “atomic” when a partial update is
possible.

## Documentation Review

For each changed declaration, compare documentation with source, callers,
contracts, and tests:

- Does the summary state the actual responsibility and motivation?
- Do `@remarks` explain meaningful behavior and constraints?
- Are parameter names and descriptions accurate?
- Is the return description correct, including `void`?
- Are propagated errors and promise rejections documented?
- Are observable side effects and partial-failure ordering described?
- Are preconditions, postconditions, invariants, security, and accessibility
  documented when relevant?
- Do examples compile conceptually and represent supported use?
- Do `@see` references resolve to relevant declarations?
- Are comments in professional English and free of placeholders?
- Does a behavior or signature change update documentation in the same patch?

ESLint verifies syntax and structural requirements, not truth. A passing lint
run is not evidence that the documentation is semantically accurate.
