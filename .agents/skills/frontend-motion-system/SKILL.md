---
name: frontend-motion-system
description: Integrate accessible frontend motion in NexSignVault through Nex UI tokens and presence primitives.
---

# Frontend motion system

## When to activate

Use this workflow when adding, changing, reviewing, or auditing UI transitions,
presence, reduced-motion behavior, or motion tokens in NexSignVault or Nex UI.

## Prerequisites

Read `frontend/docs/engineering/motion-system.md`, Nex UI motion guidance, and affected providers/components.

## Implementation workflow

1. Read `frontend/docs/engineering/motion-system.md`, the
   [integration checklist](../../../frontend/docs/engineering/motion-system.md#motion-integration-checklist-and-surface-matrix), the
   relevant source, and the applicable `AGENTS.md` chain.
2. Keep generic motion behavior in public `@nex-ui/react` APIs. Keep product
   state, translations, request lifecycle, and decisions about which surfaces
   animate in the frontend.
   Use the package Popover placement contract for anchored menus; do not add
   frontend-specific offsets, portals, or collision workarounds.
3. Use semantic `--nex-motion-*` tokens. Do not add `transition: all`,
   arbitrary per-component durations, a separate animation library, or local
   reduced-motion policy that duplicates the provider.
4. Use `MotionPresence` for mounted exits. Keep exits reversible, hide and
   inert non-modal content immediately, and opt into accessible blocking exits
   only for dialogs that must retain semantics through the transition.
5. Keep business completion independent: never wait for animation before
   settling a mutation, changing data, or reporting its result. Reserve
   `onExitComplete` for visual cleanup.
   Keep loading feedback contextual and avoid duplicate banners; reserve the
   content region rather than placing both states in document flow. Loading
   indicators must follow the mandatory loading-state standard in
   `docs/engineering/async-feedback.md`: actual request promises drive state,
   cached rows remain mounted during revalidation, and no frontend timer
   fabricates progress or completion.
6. Preserve keyboard, focus, screen-reader, and responsive behavior. Update
   the component/tela matrix with separate implementation, automated-test,
   and visual-inspection states. Verify sidebar-anchored menus near viewport
   edges after packaging a Nex UI change.

## Prohibited patterns

Do not use `transition: all`, ad-hoc durations, fake progress, timer-based business completion, reduced-motion bypasses, or browser/E2E-only validation.

## Related skills

`frontend-accessibility`, `frontend-architecture`, `frontend-development`, `frontend-component-testing`.

## Validation and remediation

- Run focused tests for the changed primitive or application surface.
- From `frontend/`, run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and
  `pnpm build`; run Nex UI tests with coverage and its package verification
  when the package API changes.
- Keep coverage thresholds at or above 90% statements, 90% lines, 90%
  functions, and 85% branches. Fix root causes rather than lowering thresholds.
- Do not add or run E2E/browser suites. Do not describe a unit test or
  production build as visual evidence.
- Do not add E2E/browser automation or publish, commit, or push without
  explicit user authorization.

Validation scripts: `frontend/scripts/documentation/validate-design-governance.mjs`, `frontend/scripts/design/validate-css-semantic-colors.mjs`.
Configuration files: `frontend/.stylelintrc.json`, `frontend/vitest.config.ts`.
Regression tests: `frontend/scripts/design/validate-css-semantic-colors.test.mjs`, `frontend/src/app/components/AppOverlayLayers.test.tsx`.

## Boundaries

This skill owns motion integration only. Use
[frontend-architecture](../frontend-architecture/SKILL.md) for broader
presentation and dependency boundaries, and
[frontend-source-documentation](../frontend-source-documentation/SKILL.md) when source
contracts or declarations change.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record focused motion/reduced-motion test results, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, and `pnpm quality` outcomes.
