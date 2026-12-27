---
id: IMP-0042
title: "Strengthen automated design-system enforcement"
repository: nexsignvault/frontend
area: "governance"
type: "tooling"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations:
  ["IMP-0038", "IMP-0039", "IMP-0040", "IMP-0041", "nex-ui:IMP-0033"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0042 — Strengthen automated design-system enforcement

## 1. Executive Summary

Audit the existing automated UI/UX validations, close objectively measurable
gaps in the shared NexSignVault lint contract, and document the boundary
between automatic enforcement and visual inspection. Add two custom ESLint
rules (inline style overrides/hardcoded color attributes and unsupported
Nex UI component variants), extend external UI import blocking to icon vendors
and styling systems, and tighten Stylelint for spacing offsets, important
overrides, and local Nex UI token redeclaration. Keep existing rules active,
prefer the current custom plugin and Stylelint tooling, and add valid/invalid
unit examples. No business logic or application markup changes.

## 2. Background and Context

Existing UI/UX enforcement in `frontend/`:

- Custom ESLint plugin `@nexsignvault/eslint-plugin-nexsignvault` owns
  NexSignVault-specific JavaScript/TypeScript rules, including
  `no-unauthorized-native-controls`, `no-direct-external-ui-imports`, and
  `no-native-title-tooltips`, all enabled through
  `packages/eslint-config/src/configurations/application.js`.
- Stylelint runs `nexsignvault/semantic-color-contract` for hardcoded CSS
  colors, undefined `--nex-color-*` tokens and theme-specific selectors, plus
  `declaration-property-value-disallowed-list` for raw padding/margin/gap,
  radius, typography and uppercase transforms.
- Governance checks (`design:check`, `agents:check`, `skills:check`,
  `quality:no-suppressions`) protect documentation presence and self-review
  boundaries rather than rendering quality.
- Nex UI owns typed component contracts (for example `ButtonVariant`,
  `BadgeVariant`, `ToastVariant`, `FileUploadStatus`) and semantic tokens.

## 3. Problem Statement

Inconsistent visual implementations can still pass automated checks because:

- JSX inline `style` props and hardcoded styling attributes such as SVG
  `fill`/`stroke` colors are not inspected by ESLint or Stylelint, so colors,
  spacing and component geometry can be overridden inside TSX.
- Literal `variant`/`size`/`status` values on Nex UI components rely only on
  TypeScript prop unions at compile time; there is no lint-level contract that
  rejects unsupported literal variants with an actionable design-system
  message.
- `no-direct-external-ui-imports` blocks generic component libraries but not
  common icon vendors or CSS-in-JS/styling frameworks, allowing a second
  visual layer alongside Nex UI.
- Stylelint allows `!important`, local redeclaration of `--nex-*` tokens, and
  raw spacing values in offset properties (`inset`, `top`, `right`, `bottom`,
  `left`, scroll spacing) even though padding/margin/gap are protected.

## 4. Motivation

Objectively measurable rules should fail during `pnpm lint`/`pnpm lint:styles`
instead of being discovered in visual review. Stronger automated guardrails
keep color, spacing, typography, variant and library ownership consistent while
leaving subjective aesthetic review to the documented visual self-review.

## 5. Objectives

- Audit and document existing automated UI/UX enforcement and its remaining
  blind spots.
- Add a custom ESLint rule that rejects inline style overrides and hardcoded
  color literals in JSX styling attributes.
- Add a custom ESLint rule that rejects static unsupported variant, size and
  status values on public Nex UI components.
- Expand external UI package blocking to icon vendors and styling systems.
- Tighten Stylelint with `declaration-no-important`, raw offset-spacing
  validation and a custom rule rejecting local `--nex-*` token redeclaration.
- Add RuleTester and Stylelint unit tests with valid and invalid examples.
- Update the objective-enforcement/human-review documentation and quality-gate
  documentation so automatic versus visual responsibilities are explicit.
- Keep existing rules enabled, avoid new validation tools, and avoid rules that
  claim to measure aesthetic quality.

## 6. Non-Objectives

- Changing application components, pages, CSS geometry or business logic.
- Redesigning Nex UI components or public APIs; existing TypeScript prop
  unions remain the source of truth for component contracts.
- Adding another linter, scanner, CI framework or browser/visual automation.
- Enforcing subjective hierarchy, density or aesthetic judgments
  automatically; those remain visual self-review responsibilities.
- Modifying unrelated ESLint rules, suppressions or governance scripts.

## 7. Requirements

- New rule `nexsignvault/no-inline-style-overrides` reports JSX `style`
  attributes and hardcoded color literals in JSX styling attributes
  (`color`, `backgroundColor`, `borderColor`, `fill`, `stroke`).
- New rule `nexsignvault/no-unsupported-component-variants` validates static
  string literal `variant`, `size` and `status` values for known
  `@nex-ui/react` components (including import aliases and namespace imports).
- `nexsignvault/no-direct-external-ui-imports` rejects common icon vendor and
  CSS-in-JS/styling system packages in addition to existing generic component
  libraries; low-level utilities and positioning packages remain allowed.
- Stylelint adds `declaration-no-important: true`, covers raw spacing units in
  offset properties (`inset`, `top`, `right`, `bottom`, `left`,
  `scroll-padding`, `scroll-margin`, `border-spacing`), and rejects
  declarations whose property starts with `--nex-`.
- Existing raw offset values in `src/styles.css` are replaced with tokens.
- Every new rule is registered in the plugin, enabled as an error in the
  canonical Flat Config, documented in the plugin README and
  `docs/engineering/CUSTOM_ESLINT_RULES.md`, and covered by RuleTester cases.
- New Stylelint behavior is covered by unit tests using valid and invalid CSS
  examples through the existing test setup.
- `docs/ux/GUIDELINES.md` objective-enforcement table and
  `docs/engineering/QUALITY_GATES.md`/`ESLINT_RULES.md` distinguish automatic
  enforcement from visual inspection.
- Existing rules remain enabled; no suppressions or rule disables are added.

## 8. Acceptance Criteria

- Invalid examples fail with the new rules; valid examples pass.
- `pnpm lint` and `pnpm lint:styles` pass on the current workspace.
- Plugin integrity tests pass for rule implementation, tests, docs and
  activation alignment.
- Style rules reject inline style/color overrides, unsupported variants,
  blocked icon/styling imports, important overrides, local Nex UI token
  redeclaration and raw offset spacing while accepting token-based alternatives.
- Documentation states what is automatically enforceable and what requires
  visual inspection.
- Plan/changelog updated with actual results; pre-existing quality debt reported
  honestly.

## 9. Existing Implementation Analysis

- `packages/eslint-plugin-nexsignvault/src/index.ts` registers 11 rules;
  `packages/eslint-config/src/configurations/application.js` enables each as an
  error over `handwrittenFiles`.
- `scripts/governance/eslint-plugin-integrity.test.mjs` requires every rule to have
  source, a RuleTester suite, README reference and CUSTOM_ESLINT_RULES
  reference, and error activation on `src/main.tsx`.
- `packages/eslint-plugin-nexsignvault/tests/no-native-title-tooltips.test.ts`
  shows the established RuleTester and import-alias/namespace testing pattern;
  `no-direct-external-ui-imports.ts` holds the external package list.
- `.stylelintrc.json` composes `stylelint-config-standard` with
  `semantic-color-stylelint-plugin.mjs`; `scripts/design/validate-css-semantic-colors.test.mjs`
  tests its scanner functions.
- `src/styles.css` has no inline styles in TSX, no `!important`, no local
  `--nex-*` declarations, and three raw offset values in
  `.detail-timeline:not(:last-child)::after` (`top`, `bottom`, `left`) to
  tokenize.
- `src/theme/nexsignvault-theme.ts` is the authorized brand color configuration
  location; CSS declarations remain semantic-token-only.
- App code uses only valid Button/Badge variants and sizes at present.

## 10. Impact Analysis

Affected: new rule modules and tests, plugin `index.ts`, ESLint application
config, `no-direct-external-ui-imports.ts` and its tests, `.stylelintrc.json`,
`scripts/design/semantic-color-stylelint-plugin.mjs` and its tests, `src/styles.css`
(three offset token replacements), documentation files, record/changelog. No
runtime application behavior or public package API changes.

## 11. Architecture and Design

- Keep enforcement in the existing custom ESLint plugin and Stylelint setup;
  add rules to existing configuration instead of creating a parallel validator.
- `no-inline-style-overrides` visits JSX opening elements, reports explicit
  `style` attributes and static color literals in styling attributes.
- `no-unsupported-component-variants` collects public Nex UI imports (named,
  aliased, namespace), maps canonical component names to allowed static prop
  values, and reports unsupported literal values with allowed alternatives.
- Extend the existing external package list for direct icon/styling libraries.
- Extend the existing Stylelint plugin module to also export a
  `nexsignvault/design-token-overrides` rule that rejects local `--nex-*`
  declarations; Stylelint config handles important/spacing rules.
- Add pure scanner helpers for new custom Stylelint logic so existing
  semantic-color tests can cover valid and invalid cases without new tools.

## 12. Alternatives Considered

- Adding new standalone validation scripts was rejected; ESLint and Stylelint
  already own JavaScript/TypeScript and CSS checks respectively.
- Relying only on TypeScript for component variants was rejected because the
  task requires an explicit lint-level contract for literal variants and
  handles import aliases/namespace usage uniformly; TypeScript remains the
  authoritative type contract.
- Banning all `style` attributes in Nex UI components was rejected because
  internal positioning and dynamic custom-property layers legitimately use
  them; the rule applies to application source.
- Banning all raw length units globally was rejected because app layout custom
  properties and component geometry use documented values outside spacing
  properties; the rule targets spacing/offset declarations.

## 13. Technical Decisions

- Rule names: `no-inline-style-overrides` and
  `no-unsupported-component-variants`.
- Variant contract map mirrors public Nex UI unions: Button variant/size,
  Badge variant, Toast variant, FileUpload status; aliases and namespace
  imports are resolved.
- Stylelint rule name: `nexsignvault/design-token-overrides`; config adds
  important ban and offset-spacing patterns.
- Color literal detection in JSX reuses the same syntax families as CSS checks
  (hex, functional color, named color).
- Raw offsets in `.detail-timeline` become `var(--nex-space-3)`,
  `var(--nex-border-width)` and `var(--nex-space-1)`.

## 14. Implementation Strategy

1. Create and validate this record and planned changelog entry.
2. Add `no-inline-style-overrides` rule and RuleTester suite.
3. Add `no-unsupported-component-variants` rule and RuleTester suite.
4. Extend external UI package list and tests.
5. Register/enable new rules; update plugin README and CUSTOM_ESLINT_RULES.
6. Extend Stylelint plugin/rules and tests; replace raw offsets in app CSS.
7. Update GUIDELINES enforcement table and quality/eslint docs.
8. Run focused plugin/style tests, `pnpm lint`, `pnpm lint:styles`,
   `pnpm test:semantic-colors`, plugin integrity test, docs checks, formatting
   and `pnpm quality` (reporting pre-existing blockers honestly).
9. Update sections 16/29/30/35/36/38 and changelog with actual results.

## 15. Atomic Commit Plan

One governance/tooling commit covering new rules, config, tests, CSS offset
tokenization, documentation, record and changelog. Runtime Git mutation is
prohibited; leave changes unstaged and report the boundary.

## 16. Detailed Implementation

Planned; record verified outcomes after implementation.

## 17. Affected Files and Modules

- `packages/eslint-plugin-nexsignvault/src/rules/no-inline-style-overrides.ts`
- `packages/eslint-plugin-nexsignvault/src/rules/no-unsupported-component-variants.ts`
- `packages/eslint-plugin-nexsignvault/src/rules/no-direct-external-ui-imports.ts`
- `packages/eslint-plugin-nexsignvault/src/index.ts`,
  `packages/eslint-plugin-nexsignvault/README.md`
- `packages/eslint-plugin-nexsignvault/tests/*.test.ts`
- `packages/eslint-config/src/configurations/application.js`
- `.stylelintrc.json`, `scripts/design/semantic-color-stylelint-plugin.mjs`,
  `scripts/design/validate-css-semantic-colors.test.mjs`
- `src/styles.css`
- `docs/ux/GUIDELINES.md`, `docs/engineering/CUSTOM_ESLINT_RULES.md`,
  `docs/engineering/QUALITY_GATES.md`, `docs/engineering/ESLINT_RULES.md`
- record and `CHANGELOG.md`

## 18. Public API and Contract Changes

None to the web application or Nex UI. The private ESLint plugin exports two
additional rules; the existing public application contracts are unchanged.

## 19. Dependencies

None.

## 20. Data and State Changes

None.

## 21. Security Considerations

None.

## 22. Performance Considerations

Two additional AST visitors and Stylelint declaration checks add negligible
lint overhead; stylelint config unchanged in complexity.

## 23. Accessibility Considerations

No accessibility behavior changes. Rules protect semantic color/state usage by
rejecting raw styling; interactive semantics remain owned by Nex UI components.

## 24. Internationalization Considerations

None; rules inspect code/styling syntax rather than copy.

## 25. Theme and UI/UX Considerations

Automatic rules reinforce theme parity by preventing raw colors, inline
overrides, unreviewed token redeclaration and unsupported component variants.
Visual quality review still covers hierarchy, density, responsive reflow,
accent restraint and rendered theme contrast.

## 26. Error Handling

Each new rule reports actionable messages with allowed values or approved
alternatives; malformed/dynamic syntax is skipped rather than guessed.

## 27. Edge Cases

- JSX expressions with dynamic style or variant variables are not statically
  evaluated; only explicit style attributes and static literals are reported.
- Namespace and aliased Nex UI imports are resolved for variant checks.
- `style` props inside Nex UI package source remain allowed because the rule
  config scope is the application and workspace source where applicable; tests
  cover app source behavior.
- Non-Nex UI components with a `variant` prop are not classified.
- App-scoped `--app-*`/`--workspace-*` custom properties remain allowed.
- `currentColor` and semantic `var(...)` references are valid.

## 28. Unit Testing Strategy

RuleTester valid/invalid/edge cases for both new ESLint rules; extend
`no-direct-external-ui-imports.test.ts` with icon/styling packages; add pure
scanner + Stylelint config integration tests in
`scripts/design/validate-css-semantic-colors.test.mjs` (or the existing semantic-color
suite) covering valid and invalid CSS; keep plugin integrity tests green.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

No application migration. Existing valid code passes; new rules could flag
future inline styles, unsupported variants, icon/styling library imports,
important overrides, token redeclaration and raw offsets.

## 32. Rollback Strategy

Revert the new rules, config entries, tests, CSS offset changes, docs, record
and changelog; no data migration.

## 33. Risks and Mitigations

- Risk of false positives: scope rules to JSX style attributes, static literals
  and known public component imports; include valid examples in tests.
- Risk of duplicate diagnostics with core rules: keep `lucide-react` in core
  `no-restricted-imports` and add non-overlapping icon/styling vendors to the
  custom rule.
- Risk of plugin integrity failures: update index, config, README and
  CUSTOM_ESLINT_RULES for each registered rule.
- Risk of pre-existing repository quality debt: report blockers honestly, do
  not suppress rules.

## 34. Known Limitations

Automated rules cannot judge visual hierarchy, whitespace balance, accent
restraint, responsive composition, rendered theme contrast or action emphasis;
those require the documented visual self-review. TypeScript prop unions remain
the authoritative component contract and the variant rule mirrors them for
literal syntax. No browser inspection is available in this headless session.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Enforcement audit completed; record created; implementation not
  started.

## 37. Related Resources

- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)
- [UX guidelines](../ux/GUIDELINES.md#objective-enforcement-and-human-review)
- [Custom ESLint rules](../engineering/CUSTOM_ESLINT_RULES.md)
- [Quality gates](../engineering/QUALITY_GATES.md)

## 38. Final Outcome

Pending implementation.

## 39. Validation Plan

Run focused plugin rule tests:
`pnpm --filter @nexsignvault/eslint-plugin-nexsignvault test` and the plugin
integrity test `pnpm exec vitest run scripts/governance/eslint-plugin-integrity.test.mjs`.
Run Stylelint tests `pnpm test:semantic-colors`, then `pnpm lint:styles` and
`pnpm lint` over the workspace. Confirm new rules report valid/invalid examples
and existing application code passes. Run `pnpm design:check`,
`pnpm agents:check`, `pnpm skills:check`, touched-file Prettier, and attempt
`pnpm typecheck` and `pnpm quality`; record known pre-existing blockers honestly.
Verify documentation states what is automatically enforceable versus what
requires visual inspection. Update sections 29/30 and changelog with actual
results.
