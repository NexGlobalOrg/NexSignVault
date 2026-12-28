---
id: IMP-0084
title: "Language preference select control"
repository: nexsignvault/frontend
area: "settings-experience"
type: "feature"
status: COMPLETED
created: 2026-12-26
updated: 2026-12-26
completed: 2026-12-26
related_implementations: ["IMP-0077"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0084 — Language preference select control

## 1. Executive Summary

Replace the two language buttons in the `/settings` language section with a single Nex UI `Select` combobox that chooses the language used across NexSignVault. The control keeps the existing HTTP-backed preference update, applies the language only after success, blocks duplicate actions while pending, announces loading accessibly and keeps recoverable error feedback.

## 2. Background and Context

The modular settings page renders `SettingsLanguageSection`, which currently offers English and Português (Brasil) as two pressed-state `Button` controls using `common:language` copy. The user requested that the language preference be presented as a select box. Nex UI already exports a public `Select` combobox with keyboard navigation, collision-aware options, loading indicator and validation association.

## 3. Problem Statement

Two side-by-side choice buttons make a single persisted preference look like multiple independent actions and are harder to scale as languages grow. The requested select box should expose the current language as one labelled value and list the supported languages in an options popup.

## 4. Motivation

A select box communicates one preference with one value, scales to additional languages without crowding the settings card, and reuses the shared Nex UI accessible combobox while preserving the existing persistence workflow.

## 5. Objectives

Create and validate an implementation record and changelog entry before changes; replace the buttons with Nex UI `Select`; preserve the updateLanguage-then-changeLanguage success order, pending state, duplicate blocking, error alert and localization; update unit tests, styles and documentation; run lint, typecheck, tests, build and quality; record rendered visual evidence or state its limitation.

## 6. Non-Objectives

Do not change session or HTTP contracts, change supported languages, add new translation namespaces or keys unless necessary, alter theme behavior, add dependencies, add automated browser tests, or modify unrelated settings/modules.

## 7. Requirements

Follow the implementation record and Validation Plan; consume the public `@nex-ui/react` Select; keep visible/accessible label, keyboard and focus behavior; preserve pending feedback and error recovery; preserve tests and add coverage for select interaction; run `pnpm quality`; leave Git changes unstaged because runtime prohibits git add/commit.

## 8. Acceptance Criteria

`SettingsLanguageSection` renders one labelled `Select` combobox with English and Português (Brasil) options; selecting a language calls `updateLanguage` once before `changeLanguage`; pending state disables the combobox, exposes `aria-busy` and an accessible updating status; failure renders the localized alert and re-enables the control; existing page navigation/settings tests pass; lint, typecheck, unit tests, production build and `pnpm quality` pass; record and changelog validated.

## 9. Existing Implementation Analysis

`SettingsLanguageSection.tsx` defines `SettingsSectionProps`, `LanguageChoiceProps`, `LanguageChoiceButton`, `SettingsLanguageControls` and the exported section. It imports `Button` from `@nex-ui/react`, uses `usePendingAction` for serialized pending state and calls `updateLanguage(nextLanguage)` then `changeLanguage(nextLanguage)` only on success. `src/styles.css` owns `.settings-language-controls` flex styles and mobile column rules. `SettingsPage.test.tsx` asserts English is disabled and Portuguese enabled; `SettingsLanguageSection.test.tsx` selects the Portuguese button and checks pending/error recovery. Nex UI 0.13.0 exports `Select`, `SelectOption` and `SelectItem`; the trigger is a `role="combobox"` button with `aria-labelledby` combining label and current value, `loading` renders a pending indicator with `aria-busy`, and `errorMessage` renders `role="alert"` associated through `aria-describedby`.

## 10. Impact Analysis

Affected files: `src/modules/settings/presentation/SettingsLanguageSection.tsx`, `src/modules/settings/presentation/SettingsLanguageSection.test.tsx`, `src/modules/settings/presentation/SettingsPage.test.tsx`, `src/styles.css`, the implementation record `docs/implementation-plan/0084-settings-language-select-control.md` and `CHANGELOG.md`. No contracts, routes, or other modules are expected to change.

## 11. Architecture and Design

Keep the existing module boundary: `SettingsPage` passes `updateLanguage`, `SettingsLanguageSection` owns pending/error behavior, and the presentation layer composes the public Nex UI `Select` instead of custom buttons. The wrapper group is removed; the select receives a localized label, typed options and controlled value. A visually hidden status element announces the pending update, and Select's `errorMessage` owns error presentation and association.

## 12. Alternatives Considered

A native select element was rejected because NexSignVault uses public Nex UI controls and semantic tokens; a custom combobox was rejected as a generic reimplementation; keeping buttons was rejected by the request; a `RadioGroup`/segmented control would still present multiple choice actions rather than one select value. Keeping existing translation keys avoids unnecessary locale churn.

## 13. Technical Decisions

Use the public Nex UI `Select` component typed to `NexSignVaultLanguage` with options `en` and `pt-BR` labelled by `common:language.english` and `common:language.portugueseBrazil`; label from `common:language.label`; controlled `value={language}`; `onValueChange` ignores empty/same-language values and delegates to `setLanguage`; `loading={isPending}` plus `disabled={isPending}`; `errorMessage` from `common:toast.languageChangeFailed`; a `role="status"` sr-only node with `aria-label={loadingLabel}` announces `common:language.updating`. Remove obsolete button components and CSS rules, keep token-backed layout.

## 14. Implementation Strategy

Create/validate record and changelog; implement the select and status/error wiring; update CSS; update section/page tests; run focused tests, lint, typecheck, build and `pnpm quality`; inspect rendered `/settings` if browser inspection is available; record actual evidence and mark complete.

## 15. Atomic Commit Plan

Runtime prohibits git add/commit. Proposed human commit: `feat(settings): use select control for language preference`, containing the record, changelog entry, `SettingsLanguageSection.tsx`, its tests, `SettingsPage.test.tsx`, and `src/styles.css`, with trailer `Implementation: IMP-0084`.

## 16. Detailed Implementation

`SettingsLanguageSection.tsx` now composes the public Nex UI `Select` component typed to `NexSignVaultLanguage` with a controlled `value={language}`, localized `label` from `common:language.label`, options labelled `common:language.english` (`en`) and `common:language.portugueseBrazil` (`pt-BR`), `loading={isPending}`, `disabled={isPending}` and conditional `errorMessage` from `common:toast.languageChangeFailed` (omitted when there is no error to satisfy `exactOptionalPropertyTypes`). `onValueChange` ignores empty or unchanged values before calling `setLanguage`. The former `LanguageChoiceButton`/button group and the `.settings-language-controls` button layout rules were removed; `src/styles.css` keeps only `.settings-language-select { width: 100%; }` inside the existing token-based settings section. While pending, a visually hidden `role="status"` node with `aria-label={loadingLabel}` announces `common:language.updating`; the Nex UI trigger shows its decorative loading indicator and `aria-busy`. Tests were updated to drive the shared combobox and cover success, same-language no-op, duplicate blocking, pending status, error recovery and page-level presence/absence.

Manual rendered inspection (Playwright MCP against `http://localhost:5174/settings`): combobox `Idioma Português (Brasil)` renders with options `English` and `Português (Brasil)` (selected); open/closed states inspected in dark and light themes at 1440×900 and 375×812; mobile `document.documentElement.scrollWidth === clientWidth === 375` in dark and light; screenshots saved under `.playwright-mcp/settings-language-select-*.png` (local evidence, ignored by Git).

## 17. Affected Files and Modules

`src/modules/settings/presentation/SettingsLanguageSection.tsx`; `src/modules/settings/presentation/SettingsLanguageSection.test.tsx`; `src/modules/settings/presentation/SettingsPage.test.tsx`; `src/styles.css`; `docs/implementation-plan/0084-settings-language-select-control.md`; `CHANGELOG.md`.

## 18. Public API and Contract Changes

No exported application contract or HTTP contract changes. `SettingsLanguageSection` keeps the same `SettingsSectionProps`; internal button helper components are removed.

## 19. Dependencies

Reuse existing `@nex-ui/react` 0.13.0 `Select` export; no dependency changes.

## 20. Data and State Changes

No persistence changes. The current language remains the session preference updated through `updateLanguage`; the local pending/error state continues to use `usePendingAction` and a boolean error flag.

## 21. Security Considerations

No new inputs or network surfaces. Preference updates keep using the existing session adapter and validation.

## 22. Performance Considerations

One Select with two options replaces two Buttons; no new requests or heavy dependencies. Option labels are built from existing translation lookups during render.

## 23. Accessibility Considerations

The Select exposes a labelled combobox with current value in its accessible name, keyboard support inherited from Nex UI, `aria-expanded`, `aria-busy` while loading and associated error text. A `role="status"` sr-only announcement retains the existing pending-language message; disabling during pending prevents duplicate submissions while preserving focus semantics from the shared control.

## 24. Internationalization Considerations

Reuse existing keys `common:language.label`, `common:language.english`, `common:language.portugueseBrazil`, `common:language.updating`, and `common:toast.languageChangeFailed` in `en` and `pt-BR`; no new keys required.

## 25. Theme and UI/UX Considerations

Use the public Nex UI Select with semantic tokens, semantic section layout and existing max-width container; remove local button flex/column styles and any raw spacing so the control follows the shared token-based geometry in light, dark and system themes and at narrow widths.

## 26. Error Handling

If `updateLanguage` resolves false or `changeLanguage` rejects, set the error flag; Select renders the localized `role="alert"` and re-enables the control after pending clears. Subsequent selections clear the error before retrying.

## 27. Edge Cases

Selecting the already active language is ignored; empty values from the shared clearable contract (not enabled here) are ignored; pending updates block reopening/duplicate selection; failure restores enabled state; long labels remain handled by the shared select trigger truncation.

## 28. Unit Testing Strategy

Update `SettingsLanguageSection.test.tsx` to open the combobox, choose Português (Brasil), verify updateLanguage before changeLanguage, verify duplicate blocking/pending status/error recovery, and add a same-value no-op assertion. Update `SettingsPage.test.tsx` to assert the language combobox with selected English value and absence in custom section lists. Run focused vitest files, then `pnpm quality`.

## 29. Actual Unit Test Results

Focused tests after the final implementation: `pnpm exec vitest run src/modules/settings/presentation/SettingsLanguageSection.test.tsx src/modules/settings/presentation/SettingsPage.test.tsx src/app/components/AppMenuPopovers.test.tsx` → 3 test files / 12 tests passed. Full canonical suite: contracts 6 files/23 tests, validation 7/45, mock-backend 18/92, eslint-plugin 14/183, web 96 files/585 tests; web coverage 93.48% statements, 85.12% branches, 94.73% functions, 94.02% lines.

## 30. Quality Gate Results

`pnpm quality` exited 0 on 2026-12-26 after the implementation: quality integrity/no-suppressions, docs/lint/agents/design checks, Prettier, typecheck (after making the error message conditional to satisfy `exactOptionalPropertyTypes`), dependency-cruiser, jscpd, knip, all coverage suites (contracts 6 files/23 tests, validation 7/45, mock-backend 18/92, eslint-plugin 14/183, web 96 files/585 tests; web coverage 93.48% / 85.12% / 94.73% / 94.02%), production build and mock-isolation check all pass. Focused ESLint/Stylelint on the changed files also passed. The production build still prints the two documented harmless upstream Zod 4.6.7 comment warnings (IMP-0082). `pnpm implementation:validate` passes for this completed record and CHANGELOG entry.

## 31. Migration and Compatibility

No migration required. Existing settings route, section registry and language persistence API remain compatible.

## 32. Rollback Strategy

Revert the affected files to the previous button implementation; no data or schema changes require rollback.

## 33. Risks and Mitigations

Risk: pending status announcement regresses -> retain a role=status node and add/keep test. Risk: controlled Select fails to reflect language changes -> value derives from translation hook state like the previous pressed state. Risk: error association regresses -> use Select errorMessage and assert alert text. Risk: CSS leftovers alter spacing -> remove obsolete button rules and validate layout.

## 34. Known Limitations

Visual inspection covered dark and light themes at desktop (1440×900) and mobile (375×812), open and closed select states, and horizontal overflow metrics; keyboard operation beyond Escape is inherited from the shared Nex UI `Select` and covered by Nex UI unit tests rather than a new automated browser test. Screenshot artifacts under `.playwright-mcp/` are local evidence and are not committed.

## 35. Implementation Deviations

No implementation deviation. Browser inspection used the existing manual Playwright MCP session, not an automated browser test suite; runtime policy prohibits Git add/commit, so changes remain unstaged/untracked for human commit.

## 36. Implementation Progress

2026-12-26: Created record/changelog; replaced language buttons with public Nex UI Select; updated styles and page/section tests; targeted ESLint/Stylelint passed; focused tests passed (3 files/12 tests); fixed conditional errorMessage for `exactOptionalPropertyTypes` after initial quality typecheck failure; full `pnpm quality` exited 0 (web 96 files/585 tests; coverage 93.48/85.12/94.73/94.02; production build + mock-isolation pass); manual Playwright inspection completed for dark/light desktop (1440×900) and mobile (375×812) open/closed states with no horizontal overflow and screenshots saved; record/changelog finalized and validated.

## 37. Related Resources

`docs/ux/README.md`, `docs/ux/GUIDELINES.md`, `.github/skills/frontend-accessibility/SKILL.md`, `src/modules/settings/presentation/SettingsLanguageSection.tsx`, Nex UI `Select` public types, records IMP-0077 and IMP-0083.

## 38. Final Outcome

Completed: `/settings` language preference now renders one labelled Nex UI `Select` combobox offering English and Português (Brasil), preserving HTTP-first persistence, pending feedback/duplicate blocking and recoverable error association. Focused tests, full `pnpm quality`, documentation/implementation validation and rendered dark/light desktop/mobile visual inspection pass. Changes remain unstaged/untracked for human commit because runtime policy prohibits Git mutation.

## 39. Validation Plan

Before editing, record and changelog exist and `pnpm implementation:validate` passes (planning entry). After implementation: run `pnpm exec vitest run src/modules/settings/presentation/SettingsLanguageSection.test.tsx src/modules/settings/presentation/SettingsPage.test.tsx`, `pnpm lint`, `pnpm typecheck`, `pnpm --filter @nexsignvault/web build`, `pnpm quality` and `pnpm implementation:validate`; inspect `/settings` at desktop and mobile widths in light/dark if browser inspection is available and record evidence; acceptance requires all commands passing, select keyboard/selection behavior working, pending/error states accessible, and record/changelog marked complete with actual results.
