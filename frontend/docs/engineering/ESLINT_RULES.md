# ESLint policy

The repository uses a composed ESLint Flat Config from
`frontend/packages/eslint-config/index.js`, with focused policy modules in
`frontend/packages/eslint-config/src/configurations/`. Run ESLint with zero tolerated warnings:
`eslint . --max-warnings=0`.

Inline configuration is prohibited. Flat Config must keep `noInlineConfig`,
`reportUnusedDisableDirectives: "error"`, and
`reportUnusedInlineConfigs: "error"`. The independent source-comment scanner
is mandatory because ESLint does not inspect every repository file.

The shared file scopes include `frontend/src`,
`frontend/packages/contracts/src`, and `frontend/packages/*/src`;
project-aware rules must remain aligned with their
TypeScript configurations.

Shared JSDoc rules validate documentation syntax, names, descriptions, tags,
parameters, returns, and applicable exceptions. The NexSignVault custom plugin
enforces declaration coverage and required project-specific tags. Fix findings
in source; do not suppress a rule or weaken centralized configuration.

`jsdoc/require-returns` and the NexSignVault documentation rule require meaningful
return descriptions, including for void functions. With explicit approval,
`jsdoc/require-returns-check` is disabled because it treats the mandated
documentation of a void return as a missing JavaScript return expression. The
upstream `jsdoc/no-types` rule rejects parameter and return annotations in
TypeScript. The complementary `nexsignvault/no-redundant-jsdoc-types` rule
permits `{void}` only when a JavaScript declaration has void return behavior.
Unit tests cover effective language-specific configurations and invalid
annotations.

TypeScript import resolution uses `createTypeScriptImportResolver` from the
direct `eslint-import-resolver-typescript` dependency in
`frontend/packages/eslint-config/src/configurations/application.js`, registered under
`import-x/resolver-next`. Keep the dependency with the ESLint config package
that imports it; do not hide Knip findings with ignored dependencies. The
resolver factory is documented for `eslint-plugin-import-x` 4.5 and newer in
the [official resolver README](https://github.com/import-js/eslint-import-resolver-typescript/blob/v4.4.6/README.md#eslintconfigjs).

See [CUSTOM_ESLINT_RULES.md](./CUSTOM_ESLINT_RULES.md) and
[ZERO_VALIDATION_SUPPRESSION.md](./ZERO_VALIDATION_SUPPRESSION.md).
