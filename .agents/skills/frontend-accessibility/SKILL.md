---
name: frontend-accessibility
description: Audit and improve NexSignVault accessibility, page composition, responsiveness, themes, motion, and interaction polish.
---

# Frontend accessibility

## When to activate

Use this workflow for **any visible UI/style change**: new or edited pages,
components, forms, dialogs, tables, pagination, upload areas, spacing/radius/
color/theme tokens, CSS, layouts, or copy that changes what users see. Read and
apply steps 1–3 and record the chosen archetype/composition before editing; do
not begin UI implementation while treating this skill as optional. It is also
mandatory before declaring any UI implementation complete.

## Prerequisites

Read `frontend/docs/ux/guidelines.md`, `frontend/docs/ux/page-archetypes.md`, `frontend/docs/ux/anti-patterns.md`, `frontend/docs/engineering/async-feedback.md`, applicable design-system guidance, and the owning feature code.

## Implementation workflow

1. Read [NexSignVault UX governance](../../../frontend/docs/ux/README.md), its
   [guidelines](../../../frontend/docs/ux/guidelines.md) including the canonical
   [design quality requirements](../../../frontend/docs/ux/guidelines.md#design-quality-requirements),
   [page archetypes](../../../frontend/docs/ux/page-archetypes.md), and
   [anti-pattern catalog](../../../frontend/docs/ux/anti-patterns.md), plus the
   application, shared CSS, affected modules, Nex UI public APIs, motion
   integration, and applicable `AGENTS.md` files.
2. Inspect existing design patterns before composing a screen: neighboring
   pages, shared page frame and CSS tokens, the chosen archetype, and the
   [concrete composition examples](../../../frontend/docs/ux/anti-patterns.md#concrete-composition-examples).
   Reuse what already establishes the product's density, hierarchy, and
   container conventions instead of inventing a new layout language.
3. Choose the documented page archetype and interaction scope before styling:
   table for comparable fields, compact list for ordered entries, cards only
   for a few resource-specific facts. Keep one primary command action per
   context, make cancel subordinate, and group/wrap secondary actions.
   Persisted entity edits use dedicated Dialogs or pages, never inline editors
   inside listing rows or cards.
4. Consume public `@nex-ui/react` components for buttons, inputs, selection,
   tables, pagination, dialogs, popovers, feedback, and skeletons. Do not
   recreate generic primitives in application CSS or add a second library.
   Standard dialogs use the shared header, scrolling body, and footer
   composition with cancel before the trailing primary action; do not build a
   page-specific dialog layout. Secondary entity actions belong in the shared
   DropdownMenu three-dot trigger; keep visible labels free of entity names,
   separate destructive items, and keep only a justified primary action visible.
5. Establish a shared page shell before patching individual screens. Inspect
   container width, minimum intrinsic sizing, fixed columns, overflow, text
   wrapping, breadcrumbs, toolbars, tables, cards, and action placement.
6. Use semantic tokens for spacing, radius, typography, and color according to
   the measurable visual standards in `docs/ux/guidelines.md`: 4px spacing
   scale, 6/8/12px role-based radii, product page titles capped at 24px,
   border-only neutral content surfaces, no static card shadows, and accent
   reserved for the primary task or a meaningful selected state. Reject
   AI-generated anti-patterns: card walls, nested padded containers, decorative
   gradients/glows, over-rounding, redundant eyebrow/title/subtitle repetition,
   multiple primary buttons, badge noise, and generic empty/loading filler. Do
   not add page-specific offsets or global overflow suppression to hide
   structural defects.
7. Apply intentional density and stable dimensions: no oversized cards or dead
   whitespace; consistent padding, gaps, alignment, and type scale; reserved
   action slots; control heights that hold across rest, hover, focus, loading,
   selected, and disabled states. Typography uses token-backed roles: semibold
   only for titles/headings; medium for form labels, table headers, group
   legends and selected indicators; normal for values, body and secondary
   metadata; compact 24px max page titles; no decorative uppercase transforms,
   all-bold text walls, or oversized headings. Keep density compact and
   intentional: page/collection gaps 16–24px, dense toolbar padding 8px,
   table/list rows 44–52px, card/panel padding 16–20px, modal 20px, empty state
   20–24px, compact dropzone 88–104px; whitespace must express grouping and
   must not replace target sizes or push primary work below the fold.
   Keep decoration restrained: subtle 1px borders and neutral surfaces; no
   gradients/backdrop filters; `--nex-shadow-md` only on overlays (modals,
   popovers, toasts, mobile drawer), never static cards/thumb/inset borders;
   `--nex-radius-md` for menus/anchored popovers/toasts/upload cards,
   `--nex-radius-lg` only for dialogs; keep semantic status/selected/invalid
   colors and accessible focus indicators.
   For tables, configure each column once with
   `DataTableColumn.alignment` and the shared `dataTableColumnAlignments`
   defaults; header, cells, sortable controls, composite groups and skeletons
   inherit it. Keep header/cell horizontal padding equal, center action/status
   columns, right-align numeric columns, and remove page CSS that overrides
   table alignment or stretches composite controls.
   Settings pages follow the Settings page composition standard: one concise
   `PageHeader`, compact bordered sections, shared label/description/control
   rows, one aligned desktop control column with consistent dimensions,
   naturally stacked mobile rows, labelled selectors instead of isolated theme
   icons, and compact previews visually associated with their selector. Pagination footers inherit
   shared padding, spacing, minimum height and target dimensions from
   `@nex-ui/react`; never add page-level pagination padding or margins to push
   controls away from a table separator, and keep loading placeholders on the
   same footer geometry.
8. Require contextual skeletons whose geometry matches loaded content. Compare
   skeleton geometry with loaded layout; check initial loading, background
   refresh, search pending, button pending, success, empty, and error states.
   Keep cached content and filters during refresh; never expose placeholder
   rows as controls or show skeletons for settled errors. Reserve the shared
   splash for blocking application bootstrap and use component-level loading
   feedback for individual actions through public Nex UI props without
   fabricated progress or artificial delays. Follow the mandatory loading-state
   standard in `docs/engineering/async-feedback.md`.
9. Before declaring any UI-related implementation complete, inspect the
   rendered interface and verify compliance with the approved Resend-inspired
   visual identity across typography, spacing, alignment, component
   proportions, visual hierarchy, color usage, responsiveness, interactive
   states, loading states, and light and dark themes. Inspect desktop, tablet,
   and mobile widths, including narrow nested containers and expanded/collapsed
   navigation; check empty, loading, error, selected, hover, focus, disabled,
   and open overlay states. When browser inspection capabilities are available,
   capture and record before-and-after screenshots and compare rendered
   components against approved Nex UI Storybook examples.
10. Preserve keyboard and touch behavior. Interactions must remain discoverable
    without hover and controls must preserve native semantics.
11. Proactively identify and correct component padding and internal spacing
    defects during every visual review without waiting for the user to report
    them individually. Inspect content-bearing components for: intentional
    token-based horizontal/vertical padding; clear separation between text,
    icons, avatars, actions and component boundaries/neighbours; graceful
    truncation or wrapping of long localized text without overlapping actions;
    and stable padding, dimensions and alignment across desktop/mobile,
    light/dark themes and interactive/loading states. Fix root defects directly
    and fix shared defaults in Nex UI when the issue originates there; never
    use raw spacing values or page-specific workarounds.

## Prohibited patterns

Do not remove keyboard access or focus visibility, hide semantics with ARIA, use raw visual constants, add fake loading progress, invoke browser automation, or claim visual verification without recorded evidence.

## Related skills

`frontend-development`, `frontend-architecture`, `frontend-motion-system`, `frontend-component-testing`, `frontend-source-documentation`.

## Validation and remediation

The rendered visual quality gate is mandatory; lint, TypeScript, build, or unit
tests alone never prove visual quality. Complete this binary gate before
declaring UI work complete and record its result in the plan/changelog:

- [ ] Measure tokens only: 4px spacing scale, 6/8/12px radius roles, <=24px
      product title, border-only neutral surfaces, no static card shadows, no raw
      spacing/radius declarations.
- [ ] Approved patterns follow the measurable visual standards; none of the
      AI-generated UI anti-patterns remain (card walls, nested padded containers,
      over-rounding, gradients/glows, redundant eyebrow/title/subtitle, multiple
      primary actions, badge noise, generic empty/loading filler).
- [ ] Shared `@nex-ui/react` components are used; tables/pagination/forms/dialogs
      inherit alignment, padding, and geometry without local overrides.
- [ ] Every content-bearing component has intentional token-based internal
      padding, adequate separation from boundaries and neighbours, graceful
      long-text truncation without overlapping actions, and stable padding and
      dimensions across sizes, states, themes and viewports; shared-default
      padding defects were corrected at source.
- [ ] Rendered interface inspected against the approved Resend-inspired visual
      identity for typography, spacing, alignment, component proportions, visual
      hierarchy, color usage, responsiveness, interactive states, loading
      states, and light and dark themes, including long content, wide/narrow
      layouts, keyboard/touch/screen-reader behavior, and populated action groups.
- [ ] When browser inspection capabilities are available, before-and-after
      screenshots were captured and recorded, and rendered components were
      compared against approved Nex UI Storybook examples.
- [ ] Record the inspected screen, viewport, theme, states, and evidence or
      screenshot references. If visual inspection cannot be performed or browser
      inspection is unavailable, explicitly report the implementation as
      visually unverified using
      `Visual gate: NOT VERIFIED — browser inspection unavailable` and list
      uninspected states; never claim PASS. Passing lint, typecheck, build, or
      unit tests never substitutes for this visual self-review.

- Run focused unit tests, lint, typecheck, build, and quality. `pnpm design:check`
  must confirm the canonical requirements remain present.
- Perform and record a **visual self-review** against measurable standards,
  approved Storybook examples and anti-patterns before declaring UI work
  complete; lint/types/build/tests are not visual proof. Check one primary
  action, consistent geometry, restrained accent, recovery, root layout fixes,
  bounded table scrolling, no E2E/visual-regression suites, and explicit
  inspected viewport/theme/state evidence or limitations.

Run from `frontend/`: `pnpm design:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm quality`; record the rendered visual quality gate outcome and any uninspected state.

Validation scripts: `frontend/scripts/documentation/validate-design-governance.mjs`.
Configuration files: `frontend/eslint.config.mjs`, `frontend/.stylelintrc.json`, `frontend/vitest.config.ts`.
Regression tests: `frontend/scripts/documentation/validate-design-governance.test.mjs`, `frontend/scripts/design/validate-css-semantic-colors.test.mjs`.

## Boundaries

This skill owns visual composition and interaction polish. Use
[frontend-architecture](../frontend-architecture/SKILL.md) for dependency,
state, and component ownership; use [motion-system](../frontend-motion-system/SKILL.md)
for transitions; use [mock-backend](../frontend-mock-backend/SKILL.md) for simulated
data and HTTP behavior.

## Definition of done

Applicable checks, tests, documentation, and traceability evidence pass with thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record inspected screen, viewport, theme, states, keyboard/focus checks, test and quality results, and either visual evidence references or the explicit visual-unverified limitation.
