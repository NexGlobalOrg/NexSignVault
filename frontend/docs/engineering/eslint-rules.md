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

See [eslint-rules.md](./eslint-rules.md) and
[zero-validation-suppression.md](./zero-validation-suppression.md).

## Custom plugin and rule inventory

## Ownership and execution

`frontend/packages/eslint-plugin-nexsignvault` is the single canonical
implementation of NexSignVault-specific JavaScript and TypeScript source
rules. `frontend/packages/eslint-config` composes standard ESLint rules,
maintained plugins, and the custom plugin into the only Flat Config.
`pnpm lint` builds workspace dependencies and the plugin, then runs the full
configuration with zero tolerated warnings. A successful frontend `prepare`
build makes the plugin resolvable by editor integrations after installation;
run ESLint from the repo root or `frontend/` workspace. Editor-specific settings
are not stored in the repository.

The plugin package is private and workspace-owned. Do not create another
plugin, duplicate a rule under an alias, or add a frontend-specific package to
the NexSignVault repository root.

## Rule inventory and ownership

- `nexsignvault/documentation-remarks` requires a meaningful declaration
  summary and explanatory `@remarks`, and rejects metadata-only blocks and
  known placeholder descriptions. Maintained `eslint-plugin-jsdoc` rules own
  declaration coverage, applicable tag descriptions, and return documentation.
  The documentation rules run through `pnpm lint` across maintained source,
  tests, scripts, and root-level JavaScript/TypeScript tooling. They enforce
  structural and objectively recognizable issues; semantic accuracy still
  requires source review.
- `nexsignvault/no-non-documentation-comments` rejects ordinary comments in
  ESLint-managed JavaScript and TypeScript. The repository integrity scanner
  retains broader coverage for generated/excluded files and CSS or shell
  comments.
- `nexsignvault/no-relative-imports` covers only dynamic imports, TypeScript
  import types, and CommonJS `require`. ESLint core `no-restricted-imports`
  owns static imports and re-exports, preventing duplicate diagnostics.
- `nexsignvault/no-cross-feature-private-imports` protects application feature
  ownership and public feature indexes, a NexSignVault-specific boundary not
  represented by the existing import plugins.
- `nexsignvault/no-redundant-jsdoc-types` allows truthful `{void}` return tags;
  TypeScript additionally uses `jsdoc/no-types` to reject redundant types.
- `nexsignvault/semantic-conditions` requires a named predicate for
  boolean-valued conditions and JSX logical rendering. The maintained
  `@typescript-eslint/strict-boolean-expressions` rule owns non-boolean
  condition types so one finding does not produce duplicate diagnostics.
- `nexsignvault/no-unauthorized-native-controls` rejects direct native control
  JSX and React `createElement` calls in application code, including local
  string aliases. Reusable controls must come from the public `@nex-ui/react`
  package.
- `nexsignvault/no-browser-native-validation` requires JSX forms to use
  `noValidate` and rejects `reportValidity`, `setCustomValidity`, and global
  browser alert/confirm/prompt interfaces.
- `nexsignvault/no-direct-external-ui-imports` rejects static, re-exported,
  dynamic-literal, and CommonJS imports from known generic component-library
  packages while allowing low-level positioning and icon adapters.
- `nexsignvault/no-native-title-tooltips` rejects `title` props on native and
  Nex UI interactive controls without restricting semantic dialog or content
  titles.
- `nexsignvault/no-unauthorized-test-frameworks` rejects imports from browser
  automation frameworks; isolated unit runners and component-testing tools
  remain permitted.
- `nexsignvault/no-simulated-async-delay` rejects `setTimeout` and `setInterval`
  inside inline Promise executors in frontend source. Loading state must come
  from real API promises; UI debounce, toast, URL-cleanup, and timeout timers
  outside Promise executors remain allowed.
- `nexsignvault/no-inline-style-overrides` rejects inline `style` attributes and
  hardcoded color literals on application JSX elements so visual values remain
  in semantic tokens or public Nex UI component APIs.
- `nexsignvault/no-unsupported-component-variants` validates static variant,
  size, and status values against the public Nex UI component contract for
  named, aliased, and namespace imports.
- `nexsignvault/no-timezone-bypass` rejects direct host-local `Date` accessors
  and formatting methods (`getHours`, `toLocaleString`, `toLocaleDateString`,
  explicit local setters) plus `toISOString`/`toJSON` serialization and direct
  `Intl.DateTimeFormat` construction outside approved shared formatting,
  timezone-calculation, and UTC-serialization files. Epoch/UTC arithmetic and
  approved shared modules remain valid. The rule's narrow allowlist lives in
  `packages/eslint-plugin-nexsignvault/src/rules/no-timezone-bypass.ts` and is
  documented in [UTC and timezone policy](./utc-and-timezone.md).
- `nexsignvault/no-timezone-offset-identifier` rejects numeric UTC offset
  literals assigned to object properties named `timeZone` or `zone`; offsets
  remain valid as arithmetic, search, and display metadata. IANA names are not
  affected.

The rules are separate modules in `packages/eslint-plugin-nexsignvault/src/rules/`.
Shared JSDoc parsing and return-behavior analysis live in focused support
modules, not in the rule registry.

## Adding or changing a rule

1. Inspect the active Flat Config and evaluate ESLint core,
   TypeScript-ESLint, `eslint-plugin-jsdoc`, React and other installed plugins.
   Implement a custom rule only for a requirement they cannot reliably cover.
2. Use the TypeScript ESLint rule API and AST nodes. Use parser services and
   the type checker only for rules that require actual TypeScript types.
3. Give each rule metadata, documentation URL, schema, stable message IDs and
   actionable diagnostics. Avoid semantic fixes and suggestions unless their
   safety is provable.
4. Register the rule once in `src/index.ts`, enable it as an error in the
   appropriate canonical Flat Config scope, and document its boundary here and
   in the package README.
5. Add valid, invalid, edge and regression cases to its RuleTester suite.
   Plugin integrity tests verify implementation, suite, docs and activation
   inventories remain aligned.
6. Run the focused RuleTester suite, `pnpm lint`, and `pnpm quality`. Use a
   temporary invalid source fixture to verify an ordinary lint diagnostic;
   remove the fixture before finishing.

## Standalone checks and boundaries

Do not add a separate script for JavaScript or TypeScript source checks already
expressible through ESLint. Core Flat Config options and custom rules report
inline configuration and source violations during `pnpm lint`. The
`quality:no-suppressions` repository-governance scanner remains because it
also checks filesystem ownership, non-ESLint languages and excluded/generated
source. Stylelint owns CSS checks; Dependency Cruiser owns repository-wide
dependency graphs; TypeScript, Knip, Vitest, package verification, and Graphify
retain their respective responsibilities.

Future Nex JavaScript and TypeScript projects should maintain one
project-owned custom plugin when project-specific rules are needed, reuse
maintained rules first, test and document each custom rule, and execute all
applicable rules through the project's standard lint command. Do not create a
shared external ESLint repository as part of this standard.
