---
name: visual-quality
description: Audit and improve NexSignVault page composition, responsiveness, themes, motion, and interaction polish.
---

# Visual quality

## When to activate

Use this workflow for page redesign, cross-page consistency, screenshots,
responsive review, theme review, interaction polish, or visual defect audits.

## Implementation workflow

1. Read the application, dashboard, shared CSS, page modules, Nex UI public
   APIs, motion integration, and applicable `AGENTS.md` files.
2. Establish a shared page shell before patching individual screens. Inspect
   container width, minimum intrinsic sizing, fixed columns, overflow, text
   wrapping, breadcrumbs, toolbars, tables, cards, and action placement.
3. Prefer semantic design tokens and existing Nex UI layout, feedback, table,
   form, overlay, pagination, and motion primitives. Do not add page-specific
   offsets or global overflow suppression to hide structural defects.
4. Use hierarchy, whitespace, restrained color, stable control heights, and
   intentional density. Avoid decorative cards or repeated gradients when a
   neutral section can communicate the same state.
5. Inspect light and dark themes at desktop, tablet, and mobile widths,
   including narrow nested containers and expanded/collapsed navigation.
   Check empty, loading, error, selected, hover, focus, disabled, and open
   overlay states.
6. Preserve keyboard and touch behavior. Interactions must remain discoverable
   without hover, and controls should preserve native semantics.
7. Use MotionPresence and semantic motion tokens for entrances and exits.
   Keep business completion independent from visual transitions.
8. Require contextual skeletons for new asynchronous content unless another
   representation is explicitly justified. Compare their geometry with loaded
   content; check initial, refresh, success, empty and error states.

## Validation and remediation

- Run focused unit tests, lint, typecheck, build, and quality. Browser and
  viewport inspection is manual and must be reported separately from unit evidence.
- Inspect theme, viewport, loading, empty, error, selected, hover, focus,
  disabled, and open-overlay states.
- Fix root layout defects rather than hiding overflow. Keep tables that require
  scrolling inside a dedicated scroll container.
- Do not add or run E2E or visual-regression suites.

## Boundaries

This skill owns visual composition and interaction polish. Use
[frontend-architecture](../frontend-architecture/SKILL.md) for dependency,
state, and component ownership; use [motion-system](../motion-system/SKILL.md)
for transitions; use [mock-backend](../mock-backend/SKILL.md) for simulated
data and HTTP behavior.
