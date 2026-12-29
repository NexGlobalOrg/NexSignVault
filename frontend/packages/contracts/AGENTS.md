# Generated contracts package

- Treat repository-root `contracts/` OpenAPI and error-code files as the only
  canonical API sources.
- Generate TypeScript artifacts from those sources; do not duplicate or edit
  generated definitions manually or add manual OpenAPI/error-code copies here.
- Keep generation deterministic and verify checked-in outputs with
  `pnpm --filter @nexsignvault/contracts generate:check`.
- Preserve strict type-checking and contract tests.
- Keep this package in the `frontend/` workspace; root `contracts/` remains
  language-independent.

- Keep OpenAPI timestamp references UTC RFC 3339 with literal `Z`, calendar
  dates separate, and IANA timezone identities as named strings. Follow the
  [UTC and timezone policy](../../docs/engineering/utc-and-timezone.md).
