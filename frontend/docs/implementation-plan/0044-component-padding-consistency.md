---
id: IMP-0044
title: "Fix component internal padding and spacing consistency"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations:
  ["IMP-0038", "IMP-0039", "IMP-0040", "IMP-0043", "nex-ui:IMP-0036"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0044 — Fix component internal padding and spacing consistency

## 1. Executive Summary

Fix insufficient and inconsistent internal padding in NexSignVault components,
starting with the sidebar profile switcher where the email address and overflow
menu sit too close to the component boundary. Establish and document mandatory
component padding rules: content-bearing components use intentional token-based
internal padding, text/icons/actions keep boundary and neighbour separation,
long text truncates without overlapping actions, states preserve dimensions,
and spacing stays consistent across desktop, mobile, light and dark themes.
Correct similar occurrences (attention/activity rows, workspace switcher and
workspace options), add objective regression tests, update the visual-quality
skill to require proactive spacing-defect discovery, consume the Nex UI shared
default fixes (IMP-0036), and record actual validation with unavailable visual
checks reported explicitly.

## 2. Background and Context

Audit of `src/styles.css` and affected components found:

- `.profile-switcher` (sidebar profile button) uses
  `padding: var(--nex-space-2) var(--nex-space-1)` (4px horizontal), placing
  the avatar and the trailing `more-horizontal` overflow menu too close to the
  button boundary. `.profile-copy small` (email) has no overflow/ellipsis
  rules, so long addresses can crowd or overlap the action icon. `.profile-copy`
  also adds extra left padding on top of the flex gap.
- `.workspace-switcher` uses 8px horizontal padding and relies on
  `.workspace-copy` left padding rather than a gap; `.workspace-copy small` and
  `.workspace-option strong/small` lack truncation rules.
- `.attention-item` and `.activity-item` are interactive rows inside lists
  that already carry horizontal padding; loaded `Button` elements inherit the
  shared Button padding while placeholder `div` rows do not, causing mismatched
  internal geometry and hover/content offsets relative to panel headings.
- `.profile-menu-heading` truncates name/email correctly; popover sections
  already use 12–16px token padding.
- Nex UI IMP-0036 corrects shared DropdownMenu, CommandSearch and MultiSelect
  padding defaults; NexSignVault will refresh the vendor artifact.
- Cell-contained buttons (`.document-file-button`, `.document-cell-button`)
  intentionally use zero inline padding because the shared DataTable cell owns
  horizontal spacing and alignment; they are recorded as intentional exceptions
  rather than page-specific workarounds.

## 3. Problem Statement

Several application components do not own adequate internal padding or long-text
truncation. Resulting defects (clipped-looking boundaries, email/action crowd,
placeholder/loaded row misalignment) are visible only through rendered review
or source audit, and the visual-quality skill does not instruct agents to find
and fix them proactively.

## 4. Motivation

Resend-inspired restraint depends on consistent internal spacing: content must
breathe away from boundaries, actions stay separated from text, long
localized labels truncate gracefully, and rows remain aligned across states,
themes and viewport widths.

## 5. Objectives

- Fix `.profile-switcher` padding (token-based horizontal/vertical), remove
  double spacing between avatar and copy, keep the overflow action from
  shrinking, and truncate long name/email text.
- Apply equivalent padding/truncation consistency to `.workspace-switcher`,
  `.workspace-option`, `.attention-item` and `.activity-item`, including
  placeholder parity and mobile overrides.
- Ensure all padding values remain semantic spacing tokens; no raw spacing
  values or page-specific workarounds.
- Refresh the Nex UI vendor artifact after IMP-0036 to inherit shared padding
  fixes.
- Add objective regression tests for application padding/truncation contracts
  in the existing test suite.
- Update the visual-quality skill to require proactive spacing/padding defect
  identification and correction during visual reviews without waiting for user
  reports.
- Document the mandatory component padding rules in the UI/UX guidance.
- Preserve all behavior, accessibility, responsiveness, i18n and theme support.

## 6. Non-Objectives

- Changing application workflows, ports, contracts, data or unrelated visuals.
- Redesigning pages or components beyond internal padding/truncation.
- Adding E2E, screenshot or visual-regression tooling.
- Modifying unrelated in-progress implementation work or suppressing lint
  errors.

## 7. Requirements

- `.profile-switcher` uses horizontal `var(--nex-space-3)` and vertical
  `var(--nex-space-2)` padding; `.profile-switcher > svg` cannot shrink;
  `.profile-copy small` and `.workspace-copy small` truncate with ellipsis.
- `.workspace-switcher` uses token horizontal padding, an explicit gap, and no
  duplicate `.workspace-copy` left padding; `.workspace-option strong/small`
  truncate safely.
- `.attention-item` and `.activity-item` own explicit token padding including
  vertical separation; list containers stop adding duplicate horizontal
  padding; placeholder and loaded rows share geometry; mobile padding overrides
  align consistently.
- All padding declarations use approved spacing tokens; no raw px/rem/em values.
- Stats/theme/state behavior remains unchanged; controls retain stable
  dimensions and 44px targets.
- Vendor refresh includes Nex UI IMP-0036 defaults.
- Focused regression test asserts the padding/truncation contracts (valid and
  invalid-style regressions).
- Visual-quality skill and UX guidance require proactive padding/spacing defect
  review, including long content, sizes, states, responsiveness and themes.

## 8. Acceptance Criteria

- Profile email and overflow action have clear boundary separation, long
  content truncates, and the control keeps its dimensions across states.
- Similar row/switcher padding issues are corrected with token values; no
  double padding or placeholder mismatch remains.
- Automated tests and Stylelint/design/agents/skills checks pass; full quality
  attempts are reported honestly.
- Storybook/shared defaults from Nex UI IMP-0036 are consumed through the
  refreshed vendor artifact.
- Plan/changelog updated; unavailable visual checks explicitly listed.

## 9. Existing Implementation Analysis

- `src/styles.css` `.profile-switcher`: `padding: var(--nex-space-2)
var(--nex-space-1)`, `gap: var(--nex-space-2)`; `.profile-copy` has
  `padding-left: var(--nex-space-2)`; `.profile-copy strong` truncates but
  `small` lacks overflow handling; `.profile-switcher > svg` only sets color.
- `.workspace-switcher`: margin 12px horizontal, padding space-2, no gap;
  `.workspace-copy` provides left padding; `.workspace-copy small` lacks
  truncation; `.workspace-option` has padding space-2 space-4 but strong/small
  lack truncation.
- `.attention-list`/`.activity-list` add horizontal space-5; `.attention-item`
  (Button or placeholder div) and `.activity-item` (Button or placeholder div)
  set no padding; loaded Buttons inherit Button padding while placeholders do
  not.
- Mobile rules override `.attention-list`/`.activity-list` padding to space-4;
  `.attention-footer` margin matches.
- Existing tests: component behavior tests (AppChrome, AppMenuPopovers,
  Dashboard, Documents) do not assert CSS geometry; Stylelint enforces token
  spacing/no raw units; scripts tests cover quality governance.
- Nex UI IMP-0036 fixes shared DropdownMenu/CommandSearch/MultiSelect padding;
  vendor artifact refresh is required.

## 10. Impact Analysis

Affected: `src/styles.css`, new regression test (e.g.,
`scripts/design/component-padding-contract.test.mjs`), `.github/skills/frontend-accessibility/SKILL.md`,
`docs/ux/GUIDELINES.md`, vendor artifact/lockfile, record and changelog. No
TypeScript component/port/API changes expected.

## 11. Architecture and Design

- Keep spacing ownership with the component that renders the content boundary:
  interactive rows own their internal padding; list containers do not double
  pad; switchers own consistent padding and gap; long text uses min-width 0 +
  truncation.
- Use existing tokens and mobile token overrides. Placeholders reuse the same
  row class so geometry matches loaded states.
- Document component padding rules in existing UX guidance and skill rather
  than new docs; add source-level regression test to existing test suite.

## 12. Alternatives Considered

- Applying page-specific wrappers/margins was rejected by the rule against
  page-specific workarounds; fix component classes directly.
- Adding new spacing tokens was rejected; existing tokens cover the values.
- Adding E2E/screenshot tooling was rejected by policy; use source contract
  tests and explicit visual-review limitation reporting.

## 13. Technical Decisions

- Profile switcher padding: `var(--nex-space-2) var(--nex-space-3)`; remove
  shared `.workspace-copy, .profile-copy` padding-left and add `gap:
var(--nex-space-2)` to workspace switcher; truncate both copy small text
  lines; mark trailing icons `flex: 0 0 auto`.
- Workspace switcher padding: `var(--nex-space-2) var(--nex-space-3)`.
- Attention/activity rows: `padding: var(--nex-space-1)
var(--nex-space-5)` (vertical space-1, horizontal space-5); list padding 0;
  mobile rows use inline space-4; placeholders share same class rules.
- `.workspace-option strong/small` truncate with ellipsis.
- Add focused regression test asserting these CSS contracts.
- Refresh vendor artifact from Nex UI IMP-0036.

## 14. Implementation Strategy

1. Create and validate this record and planned changelog entry; coordinate Nex
   UI IMP-0036; validate records.
2. After Nex UI quality passes, repack/install the vendor artifact.
3. Apply CSS padding/truncation fixes in `src/styles.css`.
4. Update visual-quality skill and UX guidelines with mandatory proactive
   spacing review rules.
5. Add regression test; run focused tests, `pnpm lint:styles`,
   `pnpm design:check`, `pnpm agents:check`, `pnpm skills:check`, formatting;
   attempt `pnpm typecheck`/`pnpm quality` and record blockers.
6. Record visual validation limitation and update plan/changelog.

## 15. Atomic Commit Plan

One NexSignVault commit covering CSS, vendor artifact/lockfile, tests, skill/docs,
record and changelog. Runtime Git mutation is prohibited; leave changes
unstaged and report the boundary.

## 16. Detailed Implementation

Planned; record verified outcomes after implementation.

## 17. Affected Files and Modules

- `src/styles.css`
- `scripts/design/component-padding-contract.test.mjs` (new focused regression test)
- `.github/skills/frontend-accessibility/SKILL.md`, `docs/ux/GUIDELINES.md`
- `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`, `pnpm-lock.yaml`
- record and `CHANGELOG.md`

## 18. Public API and Contract Changes

None.

## 19. Dependencies

Refreshes the existing local Nex UI vendor artifact; no new dependencies.

## 20. Data and State Changes

None.

## 21. Security Considerations

None.

## 22. Performance Considerations

None.

## 23. Accessibility Considerations

Preserves accessible names, focus rings, keyboard order, 44px targets and
native semantics; long text remains in DOM and action buttons stay reachable.

## 24. Internationalization Considerations

Long names/emails in English and pt-BR truncate with ellipsis without pushing
actions; padding does not change with language.

## 25. Theme and UI/UX Considerations

Spacing uses semantic tokens so light/dark/system themes share the same padding
and geometry; responsive mobile overrides use tokens.

## 26. Error Handling

No error paths changed.

## 27. Edge Cases

- Long display name/email/workspace labels truncate without overlapping the
  trailing icon/action.
- Empty/loading skeleton rows share loaded row padding.
- Mobile attention/activity rows keep aligned padding and full-width hover.
- Disabled/hover/focus/selected states preserve dimensions and padding.
- Intentional zero-padding cell-contained document buttons remain unchanged
  because the shared table cell owns alignment/padding.

## 28. Unit Testing Strategy

Add focused source-contract tests asserting profile/workspace/row padding and
truncation rules, plus existing behavior tests around profile/workspace
switchers and dashboard rows. No browser/E2E tests.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

No API/workflow changes; internal padding becomes consistent for all themes
and viewports. Vendor refresh inherits Nex UI shared defaults.

## 32. Rollback Strategy

Restore previous vendor artifact/lockfile and revert CSS/tests/skill/docs/record/
changelog; no data/API migration.

## 33. Risks and Mitigations

- Risk of layout shift/hover width changes: row padding moves list padding into
  rows; verify spacing math and tests; keep min-height/target sizes.
- Risk of truncating important identifiers: only display name/email/labels
  truncate; values remain in DOM/accessible labels.
- Risk of vendor mismatch: repack/install after Nex UI quality; run focused
  tests.
- Risk of pre-existing quality blockers: report honestly; do not suppress.

## 34. Known Limitations

No browser screenshots in this headless session; rendered padding, truncation,
hover spans and both themes require manual visual validation. Source tests
cannot prove visual quality.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Padding audit completed; record created; implementation not
  started.

## 37. Related Resources

- [Nex UI padding record](../../../../nex-ui/docs/implementation-plan/0036-component-internal-padding-contract.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)
- [UX guidelines](../ux/GUIDELINES.md)

## 38. Final Outcome

Pending implementation.

## 39. Validation Plan

Run focused tests:
`pnpm exec vitest run scripts/design/component-padding-contract.test.mjs src/app/components/AppChrome.test.tsx src/app/components/AppMenuPopovers.test.tsx src/modules/dashboard/presentation/pages/Dashboard.test.tsx`.
Run `pnpm lint:styles`, `pnpm design:check`, `pnpm agents:check`,
`pnpm skills:check`, `pnpm implementation:validate`, touched-file Prettier,
and attempt `pnpm typecheck` / `pnpm quality`, recording pre-existing blockers
honestly. Confirm profile padding/truncation, row padding parity and token-only
spacing. Manually inspect profile switcher, workspace switcher/options and
dashboard rows at desktop/mobile in light/dark themes if browser inspection is
available; otherwise record
`Visual gate: NOT VERIFIED — browser inspection unavailable` and list
uninspected screens/states. Update sections 29/30 and changelog with actual
results.
