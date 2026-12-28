# UTC, timezone, and date-only policy

This policy is the canonical engineering contract for time values across
NexSignVault frontend, shared packages, mock APIs, and future production backend
modules. Use the shared schemas and utilities rather than reimplementing these
rules per feature.

## Core distinctions

- **Absolute instant** — a moment in time crossing API or persistence
  boundaries. The wire and stored representation is an RFC 3339 UTC timestamp
  with a literal `Z` (`UtcTimestamp` in
  [`contracts/openapi/envelopes.yaml`](../../../contracts/openapi/envelopes.yaml)).
  Numeric offsets and timezone-less date-times are invalid outside previews.
  Runtime validation uses `@nexsignvault/validation/time` `utcTimestampSchema`
  and serialization uses `serializeUtcTimestamp`.
- **Local presentation time** — an absolute instant rendered for a user in their
  active interface language and effective IANA timezone. This is display output
  only and is never persisted or sent back as an identity. Formatting runs
  through `src/shared/formatting/presentation-formatters.ts`; the effective zone
  comes from the session preference and `src/shared/timezone/`.
- **Date-only value** — a Gregorian calendar date such as a birthday or date
  filter, encoded as `YYYY-MM-DD`. It has no time, instant, or timezone and must
  not be shifted by timezone conversion. Validate with `dateOnlySchema` and
  format with `formatDateOnly`.

## Timezone preference rules

- Automatic mode follows a validated browser IANA timezone and falls back to
  `UTC` when the runtime reports no valid zone.
- Manual mode persists a validated canonical IANA identifier, never a fixed
  offset. `UTC` is valid; strings such as `-03:00` and `UTC+03:00` are not.
- Preferences are scoped to the authenticated user and merged without replacing
  unrelated language or timezone fields. Failed persistence must surface an
  error and must not update visible saved state.
- A changed preference updates every displayed timestamp and preview without a
  reload while cached API records retain their original UTC values.

## Backend and mock implementation requirements

- OpenAPI timestamp properties reference `UtcTimestamp`; calendar dates
  reference `CalendarDate`; timezone preferences reference
  `IanaTimeZoneIdentifier`. Do not widen timestamp properties to unrestricted
  `date-time` values that accept numeric offsets.
- Validate every untrusted request and generated mock response at the API
  boundary with the shared schemas. Reject offset or timezone-less timestamps.
- Generate and persist absolute timestamps in UTC and serialize them with `Z`.
  Do not send local formatted strings or rely on the client clock for stored
  timestamps. Keep date-only values as unshifted calendar strings in storage and
  responses.
- Compare, sort, and range-filter absolute instants in UTC. Convert a local
  calendar-day range to explicit UTC bounds at the presentation/query boundary
  using the user's IANA timezone, including DST transitions.
- Mock IndexedDB stores keep the user key and migrate legacy records without
  data loss. Do not store fixed offsets as timezone identities.

## Frontend implementation rules

- Do not call host-local `Date` accessors or formatting methods
  (`getHours`, `toLocaleString`, `toLocaleDateString`, `toISOString`, and
  similar) outside the approved shared timezone, formatter, and UTC-serializer
  modules.
- Do not construct `Intl.DateTimeFormat` directly outside shared helpers. The
  formatter owns explicit locale + IANA timezone options and cached instances.
- Do not use numeric offsets as `timeZone` or `zone` identities. Offsets remain
  valid for arithmetic, range calculation, offset labels, and search metadata.
- Legitimate UTC math (`Date.UTC`, epoch arithmetic, UTC `getUTC*`/`setUTC*`,
  timezone-offset calculations) remains allowed. The policy prohibits bypasses,
  not absolute-time calculations.

## Automated enforcement

Custom rules live in `packages/eslint-plugin-nexsignvault` and run through
canonical `pnpm lint`:

- `nexsignvault/no-timezone-bypass` rejects direct local `Date` accessors,
  `toISOString`/`toJSON`-style serialization, and `Intl.DateTimeFormat`
  construction outside the approved shared helper files.
- `nexsignvault/no-timezone-offset-identifier` rejects numeric offset literals
  assigned to `timeZone` or `zone` object properties.

RuleTester suites cover valid utility/arithmetic cases and invalid bypasses.
The plugin README and
[CUSTOM_ESLINT_RULES.md](./CUSTOM_ESLINT_RULES.md) record the inventory and
boundaries. Do not add inline suppression directives.

## Static-analysis limits

Rules use TypeScript AST nodes and cannot prove the semantic meaning of
arbitrary timestamps through wrappers, aliases, dynamic property access,
generated code, environment values, or external packages. The approved shared
modules necessarily contain native `Date` and `Intl` calls. Runtime schema
validation and code review remain authoritative for wire guarantees; a clean
lint result verifies covered patterns only. Keep the file allowlist narrow and
review any addition.

## Validation

Run repository checks from `frontend/`: `pnpm lint`, `pnpm typecheck`,
`pnpm test:coverage`, `pnpm docs:check`, `pnpm format:check`,
`pnpm --filter @nexsignvault/contracts generate:check`, and the package
validation/mock-backend tests. Use the canonical `pnpm quality` pipeline before
declaring implementation complete and record manual visual evidence for visible
timezone UI changes.
