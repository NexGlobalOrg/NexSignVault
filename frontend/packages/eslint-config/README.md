# `@nexsignvault/eslint-config`

Shared ESLint Flat Config for NexSignVault source and tests. The configuration
centralizes type-aware TypeScript checks, semantic conditions, absolute import
enforcement, React/a11y rules, complexity limits, and architecture boundaries.

`index.js` is the canonical composition entry point. The modules in
`src/configurations/` own application/import, documentation, React, and
TypeScript policies; shared file scopes live in `src/configuration-scope.js`.
Keep rule severity and file ownership in these modules rather than duplicating
policy in application configs.

ESLint is pinned to 9.39.5 because the supported React and JSX accessibility
plugins declare ESLint 9 peer ranges. Unicorn 65.0.0 is selected because it
supports ESLint 9.38 and later. SonarJS is a development-only LGPL-3.0 tool and
is not bundled into the application.
