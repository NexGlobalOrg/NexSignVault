---
id: IMP-0085
title: "Global timezone management and UTC architecture"
repository: nexsignvault/frontend
area: "global-timezone-management"
type: "feature"
status: IN_PROGRESS
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0085 — Global timezone management and UTC architecture

## 1. Executive Summary

Establish a permanent repository-wide UTC/timezone policy: UTC-Z absolute timestamps at contracts and persistence boundaries, explicit IANA-zone local presentation through shared formatting utilities, and unshifted date-only calendar values. Preserve the existing user-scoped Automatic/Manual preference, session API/mock persistence, Settings and timestamp consumer work. Extend OpenAPI and shared schemas, applicable AGENTS and architecture/engineering/mock-backend guidance, backend implementation requirements and skills; add narrowly scoped custom ESLint rules with positive and negative RuleTester fixtures and enable them in canonical `pnpm lint`. Preserve date-only values as calendar dates; no scheduling/date-time input capability exists in the current UI, so local date-time entry semantics are specified and tested as shared utilities for future scheduling rather than inventing unrelated product forms.

## 2. Background and Context

The current session preferences contain only `language`; the session PATCH and mock IndexedDB preference store are keyed by user ID and validate language only. `formatDateTime` currently creates `Intl.DateTimeFormat(language, {dateStyle, timeStyle})` without an explicit timezone, so output depends on the runtime/browser zone. `formatLongDate` accepts a host-local `Date`; Dashboard uses local `getHours()` for greeting. OpenAPI marks resource timestamp properties `format: date-time` but does not require UTC `Z`; Zod schemas use `z.iso.datetime()` without `offset: false`. Current shared UI includes Nex UI `AsyncSelect` and `Select`; timezone entries need searchable static pagination, dynamic offset labels, current locale display and accessible keyboard interaction. Current Settings uses bordered oversized section cards and a language/appearance-only registry. Existing mock resource creation uses `Date.toISOString()`; comparisons/sorting generally use RFC strings or UTC date years.

## 3. Problem Statement

Without an explicit timezone preference, display is inconsistent across device travel and browser environments. Contracts accept offsets rather than enforcing canonical UTC serialization; settings lack timezone configuration; some components render already formatted timestamps or derive greetings from host-local clock; and date-only values need a clear contract so they are not shifted as instants.

## 4. Motivation

A single UTC-at-rest/API contract with user-selected IANA presentation timezone keeps audit/signature evidence comparable while allowing each user to see the same instant in their own region, including DST. Centralized formatters and validation prevent drift between pages and future backend providers.

## 5. Objectives

Create/validate numbered plan and CHANGELOG before code edits; establish permanent UTC requirements across contracts, shared schemas, architecture/engineering docs, AGENTS, mock/backend requirements and skills; enforce RFC3339 UTC `Z` for absolute timestamps in OpenAPI and runtime schemas; extend authenticated user-scoped preferences and mock persistence for `{language, timeZone:{mode, zone?}}`; default to Automatic browser timezone and fallback UTC; add Manual searchable timezone selection with dynamically calculated current offsets and accessible live preview; centralize timestamp/date-only/instant conversion and range-boundary utilities; apply formatting to every existing timestamp display; compact/redesign Settings using Nex UI controls and semantic tokens; add deterministic unit and custom lint tests; run all package and canonical quality/build gates; complete truthful manual visual review.

## 6. Non-Objectives

Do not add real server services or change authentication; do not introduce new scheduling, expiration, report or date-time input product workflows absent from the current product; do not convert date-only values to instants; do not store browser timezone as the user's manual preference; do not use fixed offsets as timezone identities; do not add E2E/integration/browser automation suites; do not add a timezone dependency before native Intl capability evaluation; do not edit Nex UI unless the public AsyncSelect is demonstrably insufficient, and then create a separate Nex UI implementation record first.

## 7. Requirements

Read root/frontend/contract/package/mock/docs AGENTS and relevant architecture/product/mock/visual/i18n skills; use `Intl.DateTimeFormat().resolvedOptions().timeZone` with validity check and UTC fallback; use user ID as persistence key across workspace contexts; validate manual identifiers against supported IANA zones; API absolute timestamp input/output must be RFC3339 UTC with literal Z; persist canonical UTC instants only; distinguish date-only schemas and calendar semantics; use one formatter accepting language and active timezone; dynamic offsets per requested date/current date; use Nex UI `AsyncSelect` or `Select` public API; show pending/success/error without false success; no raw spacing/color/control styling; tests unit-only; update OpenAPI generated contracts and source governance docs/skills.

## 8. Acceptance Criteria

Automatic mode defaults when no preference exists, resolves the browser IANA zone and falls back to UTC for absent/invalid environment; manual mode stores a valid IANA zone per authenticated user and survives workspace changes; preference PATCH validates and returns saved state, failing persistence returns error; a searchable accessible Nex UI selector searches city/region/identifier/UTC offset and displays dynamically computed current offsets; timezone change updates every displayed timestamp/preview immediately without reload; all existing absolute timestamp formats use centralized locale/timezone formatter, all date-only values stay stable; API schemas/OpenAPI require `Z`; mock timestamps serialize via UTC ISO; settings composition is compact/responsive/light-dark; positive/negative RuleTester fixtures cover each new lint rule; canonical lint executes every rule; static-analysis limitations and approved exception boundaries are documented; unit tests cover DST, half/quarter-hour offsets, cross-midnight, date-only, range boundaries, locales, invalid zones and persistence isolation; canonical quality and build pass; visual checks recorded; plans/changelog validate.

## 9. Existing Implementation Analysis

Current API preference contract: OpenAPI `SessionPreferencesUpdate` accepts partial language/timezone updates and `SessionPreferences` requires language plus discriminated Automatic/Manual timezone preference; manual zones use an IANA identifier schema and runtime Intl validation. `utcTimestampSchema` enforces Z-only ISO date-time strings and `serializeUtcTimestamp` serializes valid instants. Session adapter validates request/response; `useCurrentSessionQuery.updatePreferences` updates the authenticated session query cache only after a validated response. Mock controller merges saved user preference over fixture defaults and returns Problem Details on persistence failure. IndexedDB records are keyed by user ID, legacy language-only rows are normalized to Automatic on read, and partial updates merge transactionally. Focused package evidence before this continuation includes validation schema/time tests (11 tests), mock-backend suite (18 files/95 tests) and a frontend typecheck pass, but those were before recent UI refactoring and require current reruns. OpenAPI UTC timestamp properties reference `UtcTimestamp` with Z-only pattern; generated contract check still needs rerun after final changes.

## 10. Impact Analysis

Root contract source and generated contracts; runtime validation; session ports/adapter/cache; mock controller/store/fixtures/tests; settings feature/registry/styles/locales; centralized shared formatters and timestamp consumers; dashboard greetings; timezone preference and search utilities; custom ESLint plugin/config/tests/documentation; root/frontend AGENTS, architecture, OpenAPI and engineering docs, mock/timezone/visual skills; Graphify output if source relationships change. No Nex UI source expected: public AsyncSelect must be evaluated and reused; package compatibility must be verified against current vendor/public artifact.

## 11. Architecture and Design

Preference schema is owned by shared validation and canonical OpenAPI; session application port remains infrastructure-neutral; HTTP adapter validates and serializes preference updates; mock service stores user-scoped mode + zone through a versioned persistence adapter; frontend app composition injects update capability; settings feature owns rendering/selection and uses public Nex UI controls; shared formatting owns instant/date-only conversions and formatting; timezone helper owns IANA validation/detection/current offsets; custom ESLint rules own enforceable static patterns and must avoid blanket rejection of legitimate `Date` usage.

## 12. Alternatives Considered

Browser-only timezone with no saved mode rejected because user needs a durable Manual setting. Fixed offsets rejected because DST/region rules change. Native `<select>` rejected by current NexSignVault control ownership and searchable requirement. Full unbounded native timezone dropdown rejected; public AsyncSelect will page/filter the supported IANA zone catalog. Third-party timezone library deferred: native Intl provides timezone formatting, names, offsets and IANA validation; add dependency only if DST ambiguity/gap resolution for future local date-time inputs cannot be made safe natively. Restricting all Date usage rejected; enforcement targets timestamp serialization/formatting duplication instead.

## 13. Technical Decisions

Preference shape: `timeZone: { mode: 'automatic' } | { mode: 'manual'; zone: IanaTimeZone }`, persisted inside authenticated user preferences alongside language. Automatic is represented without a stored zone and resolves on each client/device; effective zone is validated browser zone or `UTC`. Manual stores IANA identifier, not offset. UTC API schemas use canonical RFC3339 Z-only pattern/schema (include milliseconds policy deliberately and test it); date-only values use `YYYY-MM-DD` schemas and are not passed through timezone conversion. Formatter APIs accept ISO UTC instant, locale and explicit effective timezone; invalid timestamp/zone have defined behavior. UTC range boundaries derive local date/day through timezone-aware calendar parts and handle 23/25-hour DST days. Preference mutation uses React Query session query key update/invalidation only after a validated response; mock IndexedDB schema increments and migrates legacy language rows.

## 14. Implementation Strategy

This phase adds permanent UTC/timezone policy and automated source enforcement to the active preference, persistence and timestamp implementation. First update this plan and CHANGELOG; then verify the custom ESLint plugin/configuration, identify authoritative documentation owners, and define rule boundaries that distinguish timezone identity from legitimate offset arithmetic. Implement structural rules only for reliably recognizable bypasses: direct user-facing date formatting outside approved shared formatters, numeric offsets used as timezone identifiers, duplicated native timezone conversion APIs outside the shared timezone boundary, and direct timestamp serialization outside the canonical UTC serializer. Add RuleTester valid/invalid/edge fixtures for each rule and enable all rules in the canonical Flat Config lint path. Update root/frontend and package/mock/backend guidance plus OpenAPI/shared schema and architecture/engineering documents; update relevant skills to link the canonical policy. Do not prohibit general Date arithmetic, UTC range calculations, or legitimate Intl `formatToParts` use in approved timezone internals. Record static-analysis limits explicitly. Preserve staged and unstaged work and only claim readiness after docs checks, rule tests, unit tests and all applicable lint pass.

## 15. Atomic Commit Plan

Runtime prohibits Git staging and commits. Planned coherent frontend commits after implementation: (1) UTC/date-only contract and shared validation; (2) timezone detection/catalog, explicit-zone formatters and DST/date-range utilities with unit tests; (3) session preference API plus user-keyed mock persistence/migration; (4) compact Settings integration (language, theme, timezone selector, preview, locales/styles and unit tests); (5) existing timestamp consumer migration; (6) lint rules/tests and permanent instructions/docs. Each commit updates its primary record and categorized CHANGELOG hunk and includes `Implementation: IMP-0085`. Fold these paths into the existing atomic recovery plan (IMP-0083) before manual commit handoff. No new Nex UI commit is expected unless an audited public primitive proves insufficient; if required, create a Nex UI record first.

## 16. Detailed Implementation

Current partial implementation includes OpenAPI `UtcTimestamp`, `IanaTimeZoneIdentifier`, `TimeZonePreference`; validation session preference and Z-only timestamp schemas; session port/API/query update capability; mock session controller and Dexie persistence merge/migration; Automatic/Manual settings selector; and shared timezone/formatting helpers. Existing custom ESLint rules are implemented under `packages/eslint-plugin-nexsignvault/src/rules`, registered from `src/index.ts`, exercised through RuleTester, and canonical lint is configured in the frontend Flat Config. This phase extends that plugin only for uncovered syntax boundaries, with tests for legitimate UTC arithmetic and approved shared helper use. Repository instructions require one test suite, plugin exports, docs inventory and canonical lint activation for each new rule. Before claiming completion, verify the user-keyed preference isolation and persistence failure behavior as well as policy enforcement. Preserve all staged/unstaged changes.

## 17. Affected Files and Modules

Likely: `../contracts/openapi/envelopes.yaml`; `packages/contracts/src/generated/envelopes.generated.ts` (generated only); `packages/validation/src/session/session-schemas.ts` and shared UTC/date-only schema modules/exports/tests; `src/app/contracts/session-port.ts`, `src/app/adapters/http/session-api.ts`, `src/app/hooks/use-current-session-query.ts`, `src/app/hooks/use-app-state.ts`; `packages/mock-backend/src/session/**` and tests; `src/shared/formatting/**`, timezone utilities; `src/modules/settings/**`, locale JSON, `src/styles.css`; timestamp consumers in dashboard/documents/envelopes/contacts/templates; ESLint plugin/config tests/docs; `AGENTS.md`, contract/mock instructions, architecture/engineering docs, timezone/visual/product skills, CHANGELOG and this record.

## 18. Public API and Contract Changes

Session preferences update/current-session response gain a discriminated timezone preference shape. OpenAPI absolute timestamps require RFC 3339 UTC `Z`; date-only values are calendar dates without zone conversion. Shared validation exports IANA zone, UTC timestamp and date-only schemas/utilities. The same distinctions become permanent implementation requirements for current and future backend providers and mock handlers. No unrelated resource business endpoint is planned.

## 19. Dependencies

No dependency planned initially. Evaluate native `Intl.supportedValuesOf('timeZone')`, `Intl.DateTimeFormat`, timezone name parts and `formatToParts` for current offset; evaluate Temporal availability only for ambiguous/nonexistent local datetime conversion. If a library becomes necessary, document alternatives, size/license/browser support and compatibility before updating manifests/lockfile.

## 20. Data and State Changes

User-scoped preferences persist `{language, timeZone:{mode, zone?}}`; default missing timezone preference is Automatic. Mock IndexedDB schema migration preserves existing language preference, assigns Automatic for legacy records, keys by user ID, and validates every read/write. Absolute timestamps persist and cross API only as UTC `Z`; date-only values remain calendar strings.

## 21. Security Considerations

Timezone identifiers are untrusted preference input and must be validated against supported IANA names on API boundaries; do not store arbitrary strings or derive authorization from them. User preference reads/writes must remain scoped to authenticated user identity and preserve workspace authorization. Do not leak session/mock fixture data in production bundle.

## 22. Performance Considerations

Cache Intl.DateTimeFormat instances by locale/timezone/options with bounded or stable per-app keys; avoid constructing a formatter per table cell. Timezone option catalog should be generated once and locally searchable/paginated. Do not add large timezone data dependencies unless platform support evidence requires them.

## 23. Accessibility Considerations

Use public Nex UI AsyncSelect/Select accessible names, keyboard navigation, focus restoration, loading/empty/error feedback, responsive collision-aware popup, 44px targets where practical, and a textual preview of local time/zone/UTC offset. Theme and language controls retain semantic labels and focus. Manual visual/keyboard review required; no E2E automation.

## 24. Internationalization Considerations

All settings labels, Automatic/Manual choices, detected-zone fallback, current offset, preview, invalid-zone feedback and date/time examples require `en` and `pt-BR` resources. Intl formatting uses the active application locale; date/time formatting uses user-selected effective zone. Locale selection must not affect UTC wire values.

## 25. Theme and UI/UX Considerations

Redesign existing oversized settings cards into constrained, compact sections/rows: Appearance (ThemeSwitcher) and Language and region (language, timezone mode/select, live preview). Use Nex UI components and semantic tokens; restrained dividers, consistent label/description/control columns, natural mobile stacking, no placeholders. Inspect light/dark and desktop/mobile.

## 26. Error Handling

Invalid/missing detected zone falls back to UTC; invalid manual zone fails validation and is not silently persisted; failed preference write retains prior selected preference and shows an error; invalid API UTC timestamps fail response validation; local date-time gap/overlap conversion must return explicit validation result/choice rather than silently choose an instant; persistence migration failure preserves original record and reports an error.

## 27. Edge Cases

DST spring-forward gaps and fall-back repeated local times; 23/25-hour local days; UTC date boundary crossings; fractional offsets (India +05:30, Nepal +05:45); browser missing/throws/returns invalid zone; unsupported IANA alias; zones with historical/current DST; automatic travel/device change; user switching workspaces retains user preference; corrupted/legacy preference data; `Date` parsing of offsetless timestamps; date-only birthdays and filters remain unchanged; stale cache after preference update.

## 28. Unit Testing Strategy

Test UTC-Z schema positive/negative and serialization; OpenAPI generated contracts; IANA validation and browser fallback; user isolation, migration and persistence failure; Automatic/Manual preference changes; DST and half/quarter-hour offset math; locale/timezone formatter output; date-only stability; 23/25-hour local day ranges; explicit gap/overlap results; Settings search/persistence feedback. For every new ESLint rule, add positive and negative RuleTester cases plus edge cases covering approved canonical utilities and valid UTC arithmetic. Verify the rules are registered, documented, exported, enabled by Flat Config, and run in canonical `pnpm lint`. Keep unit-only policy; no browser automation or visual-regression test suite.

## 29. Actual Unit Test Results

Focused and canonical test results for the current timezone implementation are not yet established. Previous intermediate checks are stale after subsequent edits and must not be used as final evidence. Record exact current run outputs here after code integration.

## 30. Quality Gate Results

No canonical full quality result exists for the current timezone implementation. Earlier `pnpm typecheck` and mock unit suite passed at an intermediate state; subsequent Settings changes introduced new lint/test findings, so those results are stale. Record current `generate:check`, focused contract/session/mock tests, lint, typecheck, production build and full quality outputs only after rerunning.

## 31. Migration and Compatibility

OpenAPI generated types must be regenerated from canonical YAML. Existing stored language-only IndexedDB rows migrate to language + Automatic mode without data loss. Existing clients submitting language-only session PATCH need an explicit backward-compatibility decision; prefer optional timezone preference on PATCH and default Automatic on reads during transition, while current response always returns normalized timezone preference. Document compatibility and rollback.

## 32. Rollback Strategy

Revert in atomic commits in reverse order. Database migration must be additive/versioned and preserve old language values; rollback code should read both old and new record shapes or retain a reversible export. Rollback OpenAPI/runtime validation together; never roll back only frontend formatter while UTC contract enforcement remains.

## 33. Risks and Mitigations

Scope is broad; split commits by contracts/utilities/persistence/UI/consumers/enforcement. Native Intl algorithms around gap/overlap can be subtle; prove with explicit unit fixtures and do not invent schedule features. Legacy records/client compatibility: migration tests. Static lint rules cannot prove the semantic meaning of arbitrary timestamps or detect every indirect alias/wrapper; they must target AST patterns with a small documented allowlist for canonical formatter, serializer and timezone calculation modules. Rule tests must prove legitimate UTC arithmetic and approved `Intl.formatToParts` calculations remain valid. Numeric offset strings remain allowed as arithmetic/search/display data where they are not used as timezone identities. Static checks do not replace runtime schema validation or review of new serialization/formatting abstractions. Performance: cache Intl formatters and limit option catalog generation. Existing data may contain offset/non-Z values; inventory fixtures/persisted demo data and decide migration/strictness before enforcing.

## 34. Known Limitations

Static lint enforcement is syntax/AST based: it can flag known native formatting/conversion/serialization APIs and numeric offsets in timezone-identity positions, but cannot infer arbitrary timestamp semantics through wrappers, aliases, generated code, reflection or external packages. Approved shared formatting, UTC serialization and timezone-calculation modules necessarily retain native Intl/Date operations. Rule exclusions and tested allowlists must stay narrow and reviewed; runtime schemas remain authoritative for wire values. Legitimate UTC arithmetic and interval/range calculations are not prohibited. A clean lint result therefore verifies covered source patterns, not the mathematical correctness of every timestamp transformation.

The session contains extensive pre-existing staged/unstaged work and partial timezone changes from an earlier continuation. Runtime prohibits `git add`/`git commit`; no clean-tree result or commit has been produced. Preserve the existing staged index and add the final IMP-0085 file ownership to IMP-0083 before human staging. No date/time scheduling, webhook, signing-audit or export product journey currently exists, so shared conversion/range utilities and permanent future contracts do not imply those absent workflows were implemented.

## 35. Implementation Deviations

2026-12-26 continuation: Reviewed IMP-0085 and CHANGELOG and revised scope before this enforcement phase to establish repository-wide UTC/date-only policy, structural custom lint rules, positive/negative fixtures, canonical lint activation and static-analysis limitations. Earlier session, mock, contract, UI and typecheck results remain intermediate and require rerunning after subsequent edits.

## 36. Implementation Progress

2026-12-26: Timezone/session and UTC contract foundations remain partial. 2026-12-26 continuation: reviewed current OpenAPI, validation schemas, session API/cache, mock controller, Dexie store and tests; updated IMP-0085 and its CHANGELOG before implementation work. This phase adds permanent UTC/timezone policy and tested lint enforcement; the current test/quality gate remains pending.

## 37. Related Resources

`contracts/openapi/envelopes.yaml`; validation session/resource/time schemas; generated contracts; session port/API/current-session query/mock controller/store; centralized presentation formatter and timezone internals; settings module; architecture contracts/compliance; AGENTS chains; custom ESLint rule inventory; mock-backend, frontend-architecture, product-completeness, visual-quality, and any UTC/timezone-relevant skills.

## 38. Final Outcome

In progress. Contract, preference, formatting and settings work is partial; permanent policy and lint enforcement are now in scope. Do not claim global timezone readiness until all acceptance criteria, current canonical lint/unit/build gates, package compatibility and applicable manual visual checks are complete.

## 39. Validation Plan

Pre-implementation gate: `pnpm implementation:validate` after the reviewed scope/CHANGELOG update. Focused rule verification: `pnpm --filter @nexsignvault/eslint-plugin-nexsignvault test` (verify the exact package script first), then canonical `pnpm lint` from `frontend/`; docs gates: `pnpm docs:check` and `pnpm format:check`; contract/schema gates: `pnpm --filter @nexsignvault/contracts generate:check`, validation and mock-backend typecheck/tests; frontend focused timezone/session/settings tests and `pnpm typecheck`. Final applicable gates: full `pnpm lint`, `pnpm test:coverage`, production web build, `pnpm quality`, `pnpm docs:check`, `pnpm format:check`, and `pnpm implementation:validate`. Acceptance requires: every new rule has valid/invalid/edge RuleTester cases, registration/export/docs/config, and is executed by canonical lint; false-positive tests preserve UTC arithmetic, serialization internals and approved timezone `formatToParts`; instructions distinguish UTC instant, local presentation and date-only semantics; OpenAPI/shared validation preserve wire guarantees; applicable backend/mock/skill guidance links to the canonical policy; session preference, persistence, formatter and DST tests pass; docs and code gates pass. No E2E/integration/browser tests. Record exact outputs and disclose static-analysis limitations; do not infer semantic completeness from lint alone.
