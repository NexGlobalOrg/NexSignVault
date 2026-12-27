---
id: IMP-0090
title: "Professional settings page redesign"
repository: nexsignvault/frontend
area: "settings-experience"
type: "feature"
status: IN_PROGRESS
created: 2026-12-27
updated: 2026-12-27
completed: null
related_implementations: ["IMP-0084", "IMP-0085"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0090 — Professional settings page redesign

## 1. Executive Summary

Redesign the `/settings` page into a restrained, dense, visually balanced settings composition with a page header, Appearance section, and Language and region section. Replace the isolated theme switcher icon with a labelled Light/Dark/System selector, align all configuration controls in one desktop column with consistent widths and spacing, stack rows naturally on mobile, keep the timezone preview compact and associated with its selector, and preserve all existing preference persistence, timezone architecture, and mocked HTTP behavior.

## 2. Background and Context

The current page composes `PageHeader` and registered sections in `src/modules/settings/presentation/`. Appearance renders only Nex UI `ThemeSwitcher` with an isolated theme icon and a control width different from the language/timezone rows. Language and timezone rows duplicate row markup, use differing control width constraints, and present the timezone preview as a multi-line block. `src/styles.css` owns the existing page/section/row rules, and `@nex-ui/react` is the frozen vendored Nex UI 0.13.0 package with `PageHeader`, `Select`, `AsyncSelect`, `useTheme`, and other public primitives.

## 3. Problem Statement

The settings page has inconsistent label/description/control alignment, control widths, section rhythm, and visual hierarchy; the isolated theme icon does not read as a labelled setting; and the timezone preview is visually heavy relative to the rest of the page. These defects make a small preference surface feel unpolished and harder to scan.

## 4. Motivation

A settings page should communicate preference scope and current values at a glance, align equivalent controls consistently, keep density calm and restrained, and remain usable and accessible on desktop and mobile in both themes. Resend is a reference for restraint and hierarchy, not for copied branding or layout.

## 5. Objectives

Provide a consistent two-column desktop settings layout with one shared control column; stack rows on mobile; use one labelled theme selector for Light/Dark/System; keep language and timezone rows consistent; present a compact live local-time preview associated with the timezone control; preserve page header and registry extension point; preserve accessibility, keyboard behavior, pending/error/success states, and theme support; add unit tests and permanent design/skill guidance with reliable automated enforcement.

## 6. Non-Objectives

Do not change routes, section registry extension behavior, session/HTTP contracts, mocked backend handlers, timezone preference architecture, supported languages/timezones, persistence, or unrelated business functionality. Do not introduce future/non-functional settings, browser/E2E tests, new dependencies, a second component library, or oversized cards and decorative effects.

## 7. Requirements

Create and validate the plan/changelog before edits. Keep page header, Appearance, and Language and region sections with clear hierarchy and subtle separators. Every setting row has a label, concise description when needed, and an appropriately sized control. Desktop controls share one horizontal column, width, height, padding, and alignment; mobile stacks naturally without overflow. Theme selection supports Light, Dark, and System with an immediately recognizable selected state and no isolated icon. Language and region includes language selector, searchable timezone selector with Automatic and Manual choices, and a compact live local-time preview visually associated with the timezone setting. Use semantic tokens, maintain light/dark themes, avoid excessive whitespace/cards/purple-blue accents/decorative elements, preserve accessibility and transitions, and keep existing persistence/error/pending behavior. Update applicable design/layout skills and docs with a reusable settings composition standard and enforceable checks.

## 8. Acceptance Criteria

- `/settings` renders a PageHeader, Appearance section, and Language and region section with consistent section spacing and subtle separators.
- Appearance, Language, and Time Zone rows use the same row structure, label/description hierarchy, and aligned desktop control column; all rows stack at mobile widths.
- Appearance provides a labelled Select supporting Light, Dark, and System with visible selected state and working theme persistence; no isolated theme icon remains.
- Language selection and searchable timezone selection preserve existing persistence, pending, error, saved, and preview behavior; preview is compact and associated with the timezone control.
- Existing settings, language, timezone, navigation, and app tests remain passing; new focused tests cover the redesigned layout, appearance selector, preview association/live refresh, and CSS/settings composition constraints.
- Design governance checks require the settings page composition standard and fail when removed.
- Lint, typecheck, affected tests, full `pnpm quality`, docs/design checks, and manual light/dark desktop/mobile visual review complete with honest recorded evidence.

## 9. Existing Implementation Analysis

`SettingsPage.tsx` renders `PageHeader` and maps `settingsSections`; `settings-sections.tsx` owns `SettingsSection`. `SettingsAppearanceSection.tsx` renders Nex UI `ThemeSwitcher` only. `SettingsLanguageSection.tsx` and `SettingsTimeZoneSection.tsx` each render `.settings-preference-row`, `.settings-preference-copy`, and `.settings-preference-control` markup. `SettingsLanguageRegionSection.tsx` stacks language and timezone sections. `src/styles.css` uses `.settings-page` max 62rem, `.settings-preference-row` grid `minmax(12rem,1fr) minmax(0,24rem)` with space-5 gap, `.settings-theme-switcher` max 28rem, and a 600px stacking rule. Existing tests cover page section headings, language persistence/error/same-value no-op, and timezone search/persistence/error/preview.

## 10. Impact Analysis

Affected frontend settings presentation components, settings CSS in `src/styles.css`, English/pt-BR settings/common locale keys if needed, settings tests, design governance docs/skills/checker and tests, `docs/ux/GUIDELINES.md`, `docs/ux/PAGE_ARCHETYPES.md`, visual-quality skill, implementation plan and changelog. No contracts, mock backend, adapter, routing, or other modules change.

## 11. Architecture and Design

Keep the settings feature boundary and registry. Compose a feature-local shared row layout inside settings presentation (label/description copy and control regions with common classes) used by Appearance, Language, and Timezone; reusable generic section/row primitives are not added to Nex UI because NexSignVault consumes the frozen vendored `@nex-ui/react` 0.13.0 package and repository instructions prohibit refreshing vendor archives; existing public Nex UI `PageHeader`, `Select`, `AsyncSelect`, `useTheme`, `Icon`, and feedback remain the generic control owners. Replace `ThemeSwitcher` usage in settings with a labelled Nex UI `Select` controlled by `useTheme()` so Light/Dark/System share the same selector pattern and selected-state treatment as language/timezone. Desktop layout uses a constrained settings container with one row grid: fluid copy column and fixed control column; mobile collapses to one column. Timezone preview sits directly under the timezone selector, receives an id and is referenced by the control's `aria-describedby`, updates from the current instant via a cleanup-safe interval, and uses compact tabular inline typography.

## 12. Alternatives Considered

Keeping `ThemeSwitcher` with CSS overrides was rejected because the isolated icon and independent control width cause the reported inconsistency. Adding SettingsSection/SettingsRow to Nex UI was rejected for this task because the product consumes a frozen vendor artifact and vendor refresh is explicitly prohibited; the feature-local composition is the smallest compatible change. Segmented buttons for theme were rejected in favor of the existing labelled Nex UI Select pattern so all three preference controls share interaction, keyboard, and visual behavior.

## 13. Technical Decisions

Use `Select` generic `ThemePreference` with `useTheme()` (`mode`, `setMode`) and localized existing `common:theme.*` labels. Use existing settings section registry and keep section title/description key contract. Introduce a settings-local row component or shared row markup helper to prevent three-way drift. Use existing tokens only; no raw spacing/radius declarations. Control column width is fixed at desktop and 100% at mobile. Compact timezone preview with label/time/zone-offset; timer 30–60 seconds with cleanup. No new dependencies.

## 14. Implementation Strategy

Create/validate record and changelog; update settings presentation composition and appearance selector; refine CSS layout/responsive/tokens/preview; update translations only where copy is clarified; add/update focused tests; update UX docs/skills and design-governance checker/tests; run focused lint/tests/typecheck and full quality; perform manual desktop/mobile light/dark inspection and record evidence.

## 15. Atomic Commit Plan

1. Settings layout/row composition, appearance selector, timezone preview, CSS and focused unit tests. 2) Design/skill governance standard and automated enforcement checks. 3) Plan/changelog evidence updates. Runtime prohibits Git mutation; provide exact files/messages for manual commits.

## 16. Detailed Implementation

Replace ThemeSwitcher in appearance with labelled Select row bound to theme context. Centralize row markup for appearance/language/timezone. Adjust settings page/section/row CSS for consistent columns, width, gaps, separators, typography, responsive stacking, and compact preview. Ensure language/timezone error/loading/success semantics remain. Update locale copy if needed. Update tests and design docs/checker.

## 17. Affected Files and Modules

`src/modules/settings/presentation/SettingsPage.tsx`, `settings-sections.tsx`, `SettingsAppearanceSection.tsx`, `SettingsLanguageSection.tsx`, `SettingsLanguageRegionSection.tsx`, `SettingsTimeZoneSection.tsx`, settings tests, `src/locales/en/settings.json`, `src/locales/pt-BR/settings.json`, `src/styles.css`, `docs/ux/GUIDELINES.md`, `docs/ux/PAGE_ARCHETYPES.md`, `.github/skills/frontend-accessibility/SKILL.md`, `scripts/documentation/validate-design-governance.mjs`, `scripts/documentation/validate-design-governance.test.mjs`, possibly `scripts/design/component-padding-contract.test.mjs`, plan/changelog.

## 18. Public API and Contract Changes

No exported application/package contract changes except existing `SettingsSectionProps` unchanged. Internal settings presentation composition may add non-exported or feature-local row helper; no session/HTTP/timezone contract changes.

## 19. Dependencies

No dependency changes; reuse public `@nex-ui/react` 0.13.0 exports only.

## 20. Data and State Changes

No persistence schema or mock data changes. Existing user-scoped `{language, timeZone}` preference behavior retained.

## 21. Security Considerations

No auth/credential changes; settings remain user-scoped through existing session port. No new external URLs or data exposure.

## 22. Performance Considerations

Layout-only CSS and existing controls; live preview interval is lightweight, updates at most once per minute, and clears on unmount. No added network requests beyond existing preference PATCH behavior.

## 23. Accessibility Considerations

Visible labels and descriptions remain associated or present; Select/AsyncSelect keyboard navigation, focus states, pending busy/status, error alerts, and saved statuses remain. Row controls share consistent touch targets and responsive stacking. Preview is associated with timezone control via `aria-describedby` and uses semantic `<time>`.

## 24. Internationalization Considerations

Preserve en/pt-BR keys and existing language/timezone copy. If copy is refined, update both locales symmetrically; option labels and preview formatting remain locale-aware.

## 25. Theme and UI/UX Considerations

Use semantic tokens only; inspect light/dark/system themes; restrained neutral surfaces with subtle separators; no purple/blue decorative accents; no oversized cards/empty whitespace; stable control dimensions; restrained hover/focus transitions; reduced-motion compatibility inherited from Nex UI.

## 26. Error Handling

Existing language/timezone failure alerts and retry/recovery remain; pending disables duplicate actions; failed writes preserve current values and do not show success. Preview remains available even when a save fails.

## 27. Edge Cases

Long language/timezone labels, long IANA identifiers, narrow mobile width, 600px stack boundary, Automatic vs Manual mode, timezone offset changes (DST), pending save status, error state, missing ThemeProvider in isolated tests (tests wrap provider or mock hook), and section registry overrides.

## 28. Unit Testing Strategy

Unit-only tests: default settings page headings/rows/controls and responsive/composition class invariants; appearance selector supports Light/Dark/System and updates theme context; language tests remain; timezone tests include preview metadata/association and live clock update with cleanup; design-governance check tests require settings composition standard. No E2E/browser suites.

## 29. Actual Unit Test Results

Pending implementation; record exact commands and outcomes after execution.

## 30. Quality Gate Results

Pending implementation; record focused tests, lint, typecheck, design/docs/format checks, production build, full `pnpm quality`, and manual desktop/mobile light/dark inspection evidence.

## 31. Migration and Compatibility

Existing `/settings` route, section registry, preference fields, and mock/session persistence remain compatible; no user migration required. Theme selection continues through existing ThemeProvider persistence.

## 32. Rollback Strategy

Revert settings presentation/CSS/tests and governance docs/checker changes together; no data migration.

## 33. Risks and Mitigations

Risk: replacing ThemeSwitcher breaks theme persistence — bind to `useTheme().setMode` and test via ThemeProvider; risk: duplicated row logic drifts — centralize row composition and test all rows; risk: mobile overflow — stack at 600px and inspect 375px/desktop; risk: design governance drift — add required doc section and checker tests.

## 34. Known Limitations

Rendered visual acceptance requires manual browser inspection; unit/jsdom tests and design governance checks cannot prove visual balance. Live preview updates on an interval and is not a precision clock; timezone architecture remains unchanged.

## 35. Implementation Deviations

None yet; record deviations during implementation.

## 36. Implementation Progress

2026-12-27: Audited settings presentation, styles, translations, tests, Nex UI 0.13.0 exports, UX governance, and design checker; created plan and changelog entry before edits.

## 37. Related Resources

`docs/ux/README.md`, `docs/ux/GUIDELINES.md`, `docs/ux/PAGE_ARCHETYPES.md`, `docs/ux/ANTI_PATTERNS.md`, `.github/skills/frontend-accessibility/SKILL.md`, `.github/skills/frontend-architecture/SKILL.md`, `docs/engineering/UTC_AND_TIMEZONE.md`, IMP-0084, IMP-0085.

## 38. Final Outcome

In progress. Do not mark complete until implementation, tests, full canonical quality, and manual desktop/mobile light/dark visual validation are recorded.

## 39. Validation Plan

Before edits validate plan/changelog with `pnpm implementation:validate`. After implementation run focused settings tests, `pnpm lint`, `pnpm typecheck`, `pnpm design:check`, `pnpm docs:check`, `pnpm format:check`, `pnpm --filter @nexsignvault/web build`, `pnpm quality`, and `pnpm implementation:validate`. Manually inspect `/settings` at representative desktop (~1440px) and mobile (~375px) viewports in light and dark themes for typography, alignment, control widths/heights, section separators, appearance selector selected state, language/timezone controls, compact preview association, pending/error states, keyboard navigation, and no horizontal overflow. Record exact commands/outcomes and inspected viewports/themes in sections 29-30; mark complete only after acceptance criteria pass.

## 40. Mandatory Implementation Workflow

- [x] 1. Read applicable AGENTS.md files and skills.
- [x] 2. Create and validate this numbered plan and its CHANGELOG entry before edits.
- [ ] 3. Implement the changes.
- [ ] 4. Add or update relevant unit tests.
- [ ] 5. Execute applicable skills.
- [ ] 6. Execute relevant standard and custom lint validations.
- [ ] 7. Execute affected unit tests.
- [ ] 8. Execute applicable type checking.
- [ ] 9. Execute applicable build and architecture validations.
- [ ] 10. Correct all introduced or affected violations.
- [ ] 11. Record actual validation results.
- [ ] 12. Create atomic Conventional Commits.
