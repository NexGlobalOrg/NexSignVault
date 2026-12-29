# NexSignVault UX governance

This is the product's authoritative UI/UX entry point. Follow it before
creating or changing a page, workflow, form, collection, or interactive
component. NexSignVault owns product decisions and page composition; Nex UI
owns generic controls, tokens, themes, and shared patterns.

## Authority

1. [UX guidelines](./guidelines.md) define decision criteria, action hierarchy,
   information disclosure, states, responsiveness, accessibility, the
   canonical [design quality requirements](./guidelines.md#design-quality-requirements),
   and the limits of static enforcement.
2. [Page archetypes](./page-archetypes.md) define the reusable NexSignVault
   page and resource-management structures.
3. [Visual anti-patterns](./anti-patterns.md) capture recurring defects with
   concrete incorrect/correct examples and review checks.
4. [Nex UI design governance](../../../../nex-ui/docs/design/README.md) and
   [shared composition patterns](../../../../nex-ui/docs/design/composition-patterns.md)
   define public design-system and application-independent contracts.
5. Implementation workflows: [visual quality](../../../.github/skills/frontend-accessibility/SKILL.md),
   [product completeness](../../../.github/skills/frontend-development/SKILL.md),
   [frontend architecture](../../../.github/skills/frontend-architecture/SKILL.md),
   [motion system](../../../.github/skills/frontend-motion-system/SKILL.md), and
   [accessibility](../../../../nex-ui/.github/skills/accessibility-visual-quality/SKILL.md).

The guidelines are the decision source; skills operationalize them; page
archetypes define composition; the anti-pattern catalog shows what review must
catch. Update this hierarchy instead of creating parallel design documents.

## Completion gate

Automated checks prove only their stated source and unit contracts. `pnpm
design:check` verifies that the canonical design quality requirements,
examples, and self-review guidance remain present and discoverable.

Any visible UI/style edit requires consulting the
[frontend-accessibility skill](../../../.github/skills/frontend-accessibility/SKILL.md) before
implementation. The rendered visual quality gate is mandatory before declaring
any UI-related implementation complete: inspect the rendered interface and
verify compliance with the approved Resend-inspired visual identity across
typography, spacing, alignment, component proportions, visual hierarchy, color
usage, responsiveness, interactive states, loading states, and light and dark
themes. Complete the binary visual quality gate and
[visual self-review](./guidelines.md#visual-self-review) at representative wide
and narrow widths, reviewing loading, empty, error, long-content, focus, and
pending states as relevant. When browser inspection capabilities are available,
capture and record before-and-after screenshots and compare rendered components
against approved Nex UI Storybook examples. Passing lint, TypeScript
compilation, build, or unit tests alone is not sufficient evidence of visual
quality. Record what was actually inspected and state remaining gaps plainly;
never describe uninspected visuals as verified. If visual inspection cannot be
performed, explicitly report the implementation as visually unverified and
record `Visual gate: NOT VERIFIED — browser inspection unavailable`. The
repository authorizes unit tests only, not browser/E2E automation.
