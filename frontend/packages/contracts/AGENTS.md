# Generated contracts package

- Treat repository-root `contracts/` OpenAPI and error-code files as the only
  canonical API sources.
- Generate TypeScript artifacts from those sources; do not duplicate or edit
  generated definitions manually.
- Keep generation deterministic and verify checked-in outputs with
  `pnpm --filter @nexsignvault/contracts generate:check`.
- Preserve strict type-checking and contract tests.
- Keep this package in the `frontend/` workspace; root `contracts/` remains
  language-independent.
