# Documentation review checklist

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
