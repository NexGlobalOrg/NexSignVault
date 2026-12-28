# Documentation tag reference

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
