# Documentation examples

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
