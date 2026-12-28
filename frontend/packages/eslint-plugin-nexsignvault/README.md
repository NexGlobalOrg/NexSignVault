# `@nexsignvault/eslint-plugin-nexsignvault`

Internal rules that enforce NexSignVault source conventions not fully covered by
maintained ESLint plugins:

- `nexsignvault/documentation-remarks`: requires meaningful declaration
  summaries and explanatory `@remarks`, and rejects metadata-only blocks and
  known placeholder descriptions not covered by maintained JSDoc rules.
- `nexsignvault/no-non-documentation-comments`: permits documentation comments
  while rejecting ordinary source comments.
- `nexsignvault/no-relative-imports`: complements core `no-restricted-imports`
  for dynamic, type-only, and CommonJS imports. Core ESLint owns static imports
  and re-exports to avoid duplicate diagnostics.
- `nexsignvault/no-cross-feature-private-imports`: requires public feature
  indexes for cross-feature imports and permits adapter bindings only in app
  composition.
- `nexsignvault/no-redundant-jsdoc-types`: rejects parameter and value-return
  types while permitting accurate `{void}` return annotations; the shared
  TypeScript configuration additionally rejects that redundant annotation.
- `nexsignvault/semantic-conditions`: requires named predicates for boolean
  conditions. `@typescript-eslint/strict-boolean-expressions` owns conditions
  whose types are not boolean, avoiding duplicate diagnostics.
- `nexsignvault/no-unauthorized-native-controls`: rejects application JSX and
  React element-factory calls that create native interactive controls; use
  public Nex UI components instead.
- `nexsignvault/no-browser-native-validation`: requires `noValidate` on forms
  and rejects native validity APIs and browser-owned alert/confirm/prompt UI.
- `nexsignvault/no-direct-external-ui-imports`: keeps reusable generic controls
  in Nex UI by rejecting direct imports from other component libraries.
- `nexsignvault/no-native-title-tooltips`: prevents browser-managed title
  popovers on native and Nex UI interactive controls.
- `nexsignvault/no-unauthorized-test-frameworks`: rejects browser automation
  framework imports so source and tests remain within the unit-test-only policy.
- `nexsignvault/no-simulated-async-delay`: rejects setTimeout or setInterval
  inside inline Promise executors so loading and request completion are not
  fabricated with frontend timers.
- `nexsignvault/no-inline-style-overrides`: rejects inline `style` overrides and
  hardcoded color literals in application JSX so visual values stay in semantic
  tokens or Nex UI component APIs.
- `nexsignvault/no-unsupported-component-variants`: rejects static variant,
  size, and status values that are outside the public Nex UI component
  contract across named and namespace imports.
- `nexsignvault/no-timezone-bypass`: rejects host-local `Date` accessors,
  formatting/serialization methods, and direct `Intl.DateTimeFormat`
  construction outside approved shared UTC, formatting, and timezone
  modules; legitimate UTC arithmetic remains allowed.
- `nexsignvault/no-timezone-offset-identifier`: rejects numeric offset literals
  used as `timeZone` or `zone` object properties. Offsets in arithmetic,
  search, and display metadata remain permitted; IANA identities are required.

Every registered rule has one RuleTester suite and is enabled in the canonical
Flat Config. `pnpm lint` builds the plugin and workspace dependencies before
running ESLint. The frontend `prepare` step builds the plugin after clean
installation so VS Code's ESLint integration can resolve it without a
preliminary lint run.

The rules do not provide automatic fixes because changing conditions or module
resolution without semantic analysis could alter behavior. Future JavaScript
and TypeScript Nex projects should follow this one-plugin, one-lint-command
standard while reusing maintained rules first; do not create a shared external
plugin repository without demonstrated cross-project duplication.
