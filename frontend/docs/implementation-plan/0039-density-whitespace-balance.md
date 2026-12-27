---
id: IMP-0039
title: "Balanced density and whitespace in NexSignVault layouts"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: COMPLETED
created: 2026-12-26
updated: 2026-12-26
completed: 2026-12-26
related_implementations: ["nex-ui:IMP-0032", "IMP-0038"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0039 — Balanced density and whitespace in NexSignVault layouts

## 1. Executive Summary

Reduce excessive vertical whitespace and oversized containers in NexSignVault
using existing spacing tokens and shared Nex UI defaults: compact top bar and
page padding, tighter collection/dashboard section gaps and toolbar padding,
denser metric/panel/detail spacing, compact upload spacing, and smaller empty
states. Preserve responsive behavior, 44px targets, accessibility, and all
business logic.

## 2. Background and Context

Audit findings in `src/styles.css`:

- `--app-topbar-height` is 64px; sidebar brand/topbar/detail header all inherit
  this generous height.
- `.page-content` uses 32px block padding; page grids use
  `--nex-layout-section-gap` 24px between header, upload, toolbar, results and
  footer; `.listing-toolbar` adds 12px block padding, creating large vertical
  bands before tables.
- Row height tokens add 12px to 44px targets (56px rows); dashboard metric cards
  use 20px padding; panel headers use 12px vertical padding; custom modal uses
  24px padding; detail sections use 24px top margin + 16px top padding.
- Document upload wrapper uses 16px gap plus a tall shared dropzone (Nex UI
  IMP-0032 compacts the shared default); legacy `.empty-state` is min-height
  180px/padding 24px.

## 3. Problem Statement

Collective spacing across shell, page grids, toolbars, cards, rows and modals
creates avoidable empty vertical areas and pushes primary content (tables and
actions) lower than necessary. Spacing does not consistently express
relationships; some gaps are larger than the content grouping warrants.

## 4. Motivation

A compact, dense professional workspace keeps primary work visible above the
fold and uses whitespace to separate groups rather than pad every container.
Token-based reductions improve scanability and align with the Resend-inspired
identity without crowding controls or shrinking targets.

## 5. Objectives

- Reduce shell height and page vertical padding using existing tokens.
- Tighten page grid gaps (collection 16px, dashboard 20px) and toolbar block
  padding (8px) so toolbars sit closer to their data.
- Compact dashboard metric/panel headers and dense row heights within 44–52px
  while preserving 44px interactive targets.
- Compact upload gap, custom modal padding/form spacing, detail sections and
  legacy empty state.
- Update Storybook? Not in this repo; update UX guidelines/visual-quality skill
  with measurable density ranges.
- Refresh Nex UI vendor artifact to inherit compact shared FileDropzone/
  EmptyState defaults; run focused tests, stylelint and available gates.

## 6. Non-Objectives

- Changing business logic, routes, API contracts, data or workflows.
- Redesigning page structures or changing component APIs/colors/typography.
- Shrinking interactive targets below 44px or breaking mobile wrapping.
- Creating new skills/docs; update existing guidance only.

## 7. Requirements

- `--app-topbar-height: 3.5rem` (56px); `.page-content` block padding
  `--nex-space-6` (24px).
- `.workspace-collection-page` gap `--nex-space-4` (16px); `.dashboard-page`
  gap `--nex-space-5` (20px).
- `.listing-toolbar` padding-block `--nex-space-2` (8px); desktop gaps unchanged.
- `--app-attention-row-height`/`--app-envelope-row-height` use target + space-2
  (52px); dense table envelopes entity rows align; targets remain 44px.
- `.metric-card` padding `--nex-space-4` (16px); `.panel-header` padding
  `--nex-space-2` vertical / `--nex-space-5` horizontal; `.modal` padding
  `--nex-space-5` (20px); `.modal form` margin-top `--nex-space-4`;
  `.eyebrow`/detail margins compacted to space-3/space-2; `.detail-section`
  margin-top `--nex-space-5`, padding-top `--nex-space-3`; `.empty-state`
  min-height 140px/padding `--nex-space-5`; `.document-upload` gap space-3.
- Shared FileDropzone/EmptyState defaults come from refreshed Nex UI vendor.
- No raw spacing/radius values; stylelint spacing/radius rules pass; no
  business/test behavior regressions in focused suites.

## 8. Acceptance Criteria

- Shell/page/toolbar/section/card/modal/detail/empty spacing follows compact
  token ranges; primary tables/metrics appear higher with clearer grouping.
- No controls below 44px target; mobile reflow and long content remain intact.
- Stylelint, design/agents/skills checks, focused tests and formatting pass;
  pre-existing unrelated failures/lint debt reported honestly.
- Docs/skill updated; plan/changelog updated with actual results.

## 9. Existing Implementation Analysis

- `src/styles.css` custom properties: `--app-topbar-height` 4rem, attention/
  envelope row heights 44+12, topbar/sidebar/detail headers inherit topbar height.
- Layout rules: `.page-content` 32px block padding; `.workspace-collection-page`
  and `.dashboard-page` gap `--nex-layout-section-gap`; `.listing-toolbar`
  padding-block 12px.
- Components: `.metric-card` padding 20px; `.panel-header` 12x20;
  `.modal` 24px; `.eyebrow` margin-top 20px; `.detail-section` 24/16;
  `.detail-content` 20px; `.empty-state` 180px/24px; `.document-upload` gap 16px.
- Nex UI IMP-0032 compacts shared FileDropzone/EmptyState defaults; vendor must
  be refreshed.

## 10. Impact Analysis

Affected files: `src/styles.css`, UX guidelines/visual-quality skill, vendor
tarball/lockfile, focused tests if needed, record/changelog. No TypeScript
component logic, APIs, routes, or data changes.

## 11. Architecture and Design

- All adjustments consume existing spacing tokens; no new tokens or page-level
  offsets.
- Grouping via grid gaps: header→toolbar/resources 16px collection; dashboard
  sections 20px; toolbar internal padding 8px keeps controls compact while
  controls remain 44px targets.
- Row heights remain target-safe: 52px = 44px target + 8px spacing.
- Shell height 56px stays above 44px target and preserves topbar actions.

## 12. Alternatives Considered

- Removing spacing in individual pages was rejected; shared CSS tokens/rules keep
  consistency.
- Shrinking controls below 44px was rejected for accessibility.
- Introducing a second compact density scale was rejected; existing spacing
  tokens cover compact values.
- Leaving layout gaps at 24px and only padding changes was rejected; page grid
  and toolbar gaps are the main contributors to vertical emptiness.

## 13. Technical Decisions

- Topbar/sidebar/detail header height 56px (`3.5rem`) while keeping target sizes.
- Page block padding 24px; collection gap 16px; dashboard gap 20px; toolbar
  padding-block 8px.
- Attention/envelope row heights 52px; metric card padding 16px; panel header
  vertical padding 8px; modal padding 20px; detail section gap/padding 20/12px;
  empty state 140px/20px; upload gap 12px.
- Responsive rules preserved; mobile padding overrides remain token-based.

## 14. Implementation Strategy

1. Create record and planned changelog entry; coordinate IMP-0032.
2. Rebuild/repack Nex UI after IMP-0032 and refresh vendor artifact.
3. Update app shell/layout/component spacing CSS.
4. Update UX guidelines/visual-quality skill density ranges; add/adjust focused
   tests if needed.
5. Run focused tests, stylelint, docs/agents/skills checks and available quality
   gates; update record/changelog with actual results/blockers.

## 15. Atomic Commit Plan

One NexSignVault density commit covering CSS, vendor refresh, docs/skills/tests,
record/changelog. Runtime Git mutation is prohibited; leave unstaged and report.

## 16. Detailed Implementation

Compacted shell/layout/component density with existing tokens: topbar/sidebar/
detail header height 56px; page block padding 24px; collection gap 16px and
dashboard gap 20px; listing toolbar block padding 8px; attention/envelope dense
row heights 52px; entity table header/cell block padding 4px with 52px row
height; metric cards 16px padding; panel headers 8px vertical/20px horizontal;
document upload gap 12px; custom modal padding 20px and form gap 16px; eyebrow
top margin 12px; detail section gap/padding 20/12px; legacy empty state
min-height 132px (three targets) and 20px padding. Refreshed the Nex UI vendor
artifact to inherit compact FileDropzone/EmptyState defaults, updated
UX guidelines and visual-quality skill density ranges, and preserved 44px
targets, mobile reflow, and business logic.

## 17. Affected Files and Modules

- `src/styles.css`
- `docs/ux/GUIDELINES.md`, `.github/skills/frontend-accessibility/SKILL.md`
- possible focused tests for layout class/structure
- `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`, `pnpm-lock.yaml`
- record/changelog

## 18. Public API and Contract Changes

None.

## 19. Dependencies

Refreshes existing local Nex UI vendor artifact; no new dependencies.

## 20. Data and State Changes

None.

## 21. Security Considerations

None.

## 22. Performance Considerations

No runtime complexity change; CSS geometry only.

## 23. Accessibility Considerations

Preserves 44px interactive targets, focus, keyboard/touch semantics, typography
legibility and contrast. Reduced whitespace does not reduce control hit areas or
overflow handling.

## 24. Internationalization Considerations

No copy changes. Long localized text wraps within existing max-widths/overflow
containers; reduced gaps/empty states do not clip labels.

## 25. Theme and UI/UX Considerations

Density changes use semantic spacing tokens across light/dark/system themes;
whitespace separates meaningful groups (header, toolbar, results, footer) while
compacting oversized empty bands.

## 26. Error Handling

No new error paths.

## 27. Edge Cases

- 44px buttons inside 52px envelope rows still fit with centered alignment.
- Sidebar brand row/topbar at 56px keeps buttons/avatar 44px targets.
- Mobile stacking rules override gaps/padding without overflow.
- Modals with long content keep scrollable body and footer spacing.
- Empty states with long copy wrap in reduced min-height; content can expand.
- Existing focused tests relying on class/structure remain valid.

## 28. Unit Testing Strategy

Run focused Documents/Contacts/Templates/Envelope/Dashboard tests and stylelint;
add source-level assertions if useful for compact spacing tokens. Rendered spacing
cannot be proven in jsdom; manual review required.

## 29. Actual Unit Test Results

Focused changed-surface tests passed: 4 files, 30 tests (`i18n`, DocumentUpload,
DocumentsPage, EnvelopeTable). Full repository unit/quality runs remain blocked
by pre-existing unrelated test/lint/typecheck debt noted below.

## 30. Quality Gate Results

`pnpm lint:styles` passed with token-only spacing/radius/typography rules and
no-uppercase rule. `pnpm design:check` validated 6 documents/17 quality
requirements; `pnpm agents:check` validated 19 AGENTS files/6 agent profiles and
boundaries; `pnpm skills:check` validated 9 skills/line limits; touched-file
Prettier passed. Full `pnpm quality` remains blocked by pre-existing unrelated
ESLint/TypeScript debt and earlier unrelated failing page tests; no gate was
suppressed.

## 31. Migration and Compatibility

No API/workflow changes; layout becomes more compact. Consumers retain existing
classes and tokens. Vendor refresh is additive shared-default compaction.

## 32. Rollback Strategy

Restore previous vendor/lockfile and revert CSS/docs/tests/record/changelog; no
data/API migration.

## 33. Risks and Mitigations

- Risk of crowding: preserve 16–24px group gaps and 8px control gaps; only remove
  excess container padding/gaps.
- Risk of target shrink: never reduce 44px control sizes; row height stays ≥44px.
- Risk of stale vendor defaults: repack/install after Nex UI IMP-0032.
- Risk of pre-existing test/lint debt: report blockers honestly without
  suppression.

## 34. Known Limitations

No browser screenshots in this headless session; rendered density and long-text
responsive behavior require manual visual review. Pre-existing lint/typecheck/
test debt may block full `pnpm quality`.

## 35. Implementation Deviations

No API, business logic, color, typography, or route changes. Shared Nex UI
defaults were refreshed in the vendor artifact. Pre-existing repository lint,
typecheck, and unrelated page test debt remains outside this density scope and
is reported without suppression. No browser screenshots were captured in this
headless session.

## 36. Implementation Progress

- 2026-12-26: Density/whitespace audit completed; record created.
- 2026-12-26: Compacted application CSS density, refreshed vendor artifact,
  updated docs/skill.
- 2026-12-26: Focused tests/stylelint/design/agents/skills passed with
  pre-existing blockers documented; record and changelog finalized.

## 37. Related Resources

- [Nex UI density record](../../../../nex-ui/docs/implementation-plan/0032-density-whitespace-balance.md)
- [NexSignVault typography record](./0038-typography-hierarchy.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)

## 38. Final Outcome

Completed for NexSignVault density/whitespace. Shell, page, toolbar, dashboard,
table rows, modal, detail and empty-state spacing are more compact and
relationship-driven while remaining token-based and preserving 44px targets,
responsive behavior and business rules. Focused tests and style/design/skill
checks pass; full repository quality remains blocked by pre-existing unrelated
debt documented in the record.

## 39. Validation Plan

Run focused Documents/Contacts/Templates/Envelope/Dashboard tests,
`pnpm lint:styles`, `pnpm design:check`, `pnpm agents:check`,
`pnpm skills:check`, typecheck/build where possible, and attempt `pnpm quality`/
`make quality`. Inspect CSS for compact token ranges and ensure no 44px targets
shrink. Manually review wide/narrow light/dark layouts and long copy if browser
inspection is available; otherwise record limitation. Update sections 29/30 and
changelog with actual results/blockers.
