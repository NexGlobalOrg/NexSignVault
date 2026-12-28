---
id: IMP-0033
title: "Refine application visual design quality"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations:
  [
    "nexsignvault/frontend:IMP-0029",
    "nexsignvault/frontend:IMP-0030",
    "nexsignvault/frontend:IMP-0032",
  ]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0033 — Refine application visual design quality

## 1. Executive Summary

Refine the remaining visual composition of NexSignVault toward a restrained,
precise, professional SaaS interface using Nex UI tokens and components. The
work normalizes typography and spacing, reduces generic card composition and
decorative effects, aligns the envelope listing with the shared toolbar/table
standards, compacts the document upload surface, and tokenizes legacy modal
and popover styling. Interaction behavior, API contracts, and established
listing, pagination, editing, toolbar, and skeleton standards remain intact.

## 2. Background and Context

Prior records IMP-0029 through IMP-0032 introduced structured tables, shared
listing toolbars, centralized metadata formatting, and skeleton structural
parity. The application shell and several legacy surfaces still use older
hand-written CSS with very small pixel font sizes, arbitrary spacing values,
decorative effects, and generic card compositions. A rendered inspection of
Dashboard, Documents, Templates, Contacts, and Envelopes at 1440 px and narrow
widths confirms these inconsistencies.

## 3. Problem Statement

The interface still reads as a generic generated dashboard:

- Most application CSS uses 8–11.5 px font sizes and arbitrary spacing rather
  than Nex UI typography and spacing tokens, producing weak hierarchy and
  inconsistent information density.
- The dashboard stacks three floating metric cards, a duplicate create-envelope
  banner, two panel cards, an activity card, and decorative marks (asterisk,
  date dot), using purple accent on counters and links beyond primary actions.
- The envelope page still renders the older toolbar markup and is visually
  broken after the shared toolbar migration: the count row is unstyled, search
  spans a full row, the filter trigger sits alone, and the table is wrapped in
  a rounded panel unlike every other listing page.
- Envelope table typography and dimensions use legacy 8–10 px sizes and
  overrides that disagree with the shared Nex UI DataTable surfaces.
- The document upload dropzone occupies a large empty band above the listing.
- Legacy envelope modals override Nex UI input height/typography through
  `.modal input`, making form controls visually inconsistent, and old popovers,
  detail panels, and toasts use tiny type, blur effects, and heavy shadows.

## 4. Motivation

A refined product experience requires consistent typography, deliberate
density, restrained accent use, functional containers, and one visual language
across equivalent pages. Aligning the remaining legacy surfaces with the
shared tokens and Nex UI components improves readability, trust, and coherence
without changing business behavior.

## 5. Objectives

- Normalize active application typography, spacing, radius, border, and
  control dimensions onto Nex UI semantic tokens.
- Reduce generic card composition and decorative elements on the dashboard
  while preserving all metric, recent, attention, and activity information.
- Complete the shared listing composition on the envelope page and harmonize
  envelope table styling with the shared DataTable surfaces.
- Compact the document upload surface and align listing page rhythm.
- Remove legacy visual effects and tokenize modal, detail, popover, and toast
  presentations.
- Preserve responsive behavior, light/dark/system themes, motion, and
  accessibility.
- Provide before-and-after visual evidence and document design decisions.

## 6. Non-Objectives

- Changing API contracts, business rules, filtering, pagination, or editing
  workflows.
- Removing existing functional actions or navigation destinations.
- Introducing a second component library, custom icon set, remote font, or
  automated browser visual regression suite.
- Rewriting application architecture or feature boundaries.

## 7. Requirements

- Use Resend as a visual quality reference for restraint, precision, hierarchy,
  typography, and professional developer-oriented SaaS interfaces without
  copying branding or layouts.
- Establish clear visual hierarchy and improve information density.
- Eliminate excessive whitespace and unnecessarily oversized containers.
- Avoid generic card compositions; use cards only where functionally
  justified.
- Prefer subtle borders over unnecessary shadows.
- Avoid decorative gradients, excessive badges, and arbitrary visual effects.
- Use primary accent colors selectively.
- Maintain consistent typography, spacing, and alignment.
- Use intentional component dimensions and consistent page compositions.
- Reuse Nex UI public components and identify missing reusable primitives
  rather than duplicating them in application CSS.
- Preserve responsive behavior, light/dark/system themes, motion, and
  accessibility.
- Preserve previously implemented listing, pagination, editing, toolbar, and
  skeleton standards.

## 8. Acceptance Criteria

- Active UI typography, spacing, radii, borders, and control dimensions use
  shared token scales with no legacy 8–11.5 px text in primary surfaces.
- Dashboard uses a denser, calmer composition without redundant banner cards,
  decorative marks, or unnecessary accent surfaces while preserving metric
  navigation, recent envelopes, attention, and activity.
- Envelopes use the shared listing toolbar/page composition and table sizing
  consistent with Documents, Contacts, and Templates.
- The document upload area is compact and the page rhythm matches other
  listings.
- Envelope create/detail surfaces, popovers, and toasts use consistent token
  typography, spacing, borders, and dimensions.
- No behavior regressions in unit tests; focused tests, typecheck, lint, style
  checks, and applicable quality gates pass.
- Before/after screenshots at desktop and mobile widths in light/dark themes
  are captured and visual inspection notes are recorded.

## 9. Existing Implementation Analysis

Inspected rendered Dashboard, Documents, Templates, Contacts, and Envelopes
pages, plus `src/styles.css`, shared shell components, dashboard components,
envelope listing components, legacy modal/popover components, and Nex UI
component contracts.

Observed problems:

- `styles.css` contains dozens of hardcoded 8, 8.5, 9, 9.5, 10, 10.5, 11, and
  11.5 px font sizes across navigation, tables, panels, dialogs, popovers, and
  footer text; only newer table/toolbar rules use `--nex-font-size-*` tokens.
- The sidebar uses 12 px navigation text and 9 px section captions while the
  top bar uses 11.5 px breadcrumbs and a 31 px search trigger; interactive
  targets and type hierarchy vary.
- The dashboard renders three rounded metric cards with icon tiles, helper and
  trend rows, a duplicate create-envelope action strip card, two card panels,
  and an activity card; decorative asterisk and date dot are present.
- `EnvelopeListToolbar` still renders the old `list-toolbar` markup and classes
  removed during the shared toolbar migration; the envelope page retains the
  old count row and rounded `panel` wrapper. Search, filters, and count do not
  match Documents/Contacts/Templates.
- `EnvelopeTable` styles define 8 px headers, 10 px cells, 8 px badges and
  avatars, and overrides that conflict with DataTable tokens.
- `DocumentUpload` renders the Nex UI dropzone at its full default height,
  creating a large empty region above the document toolbar.
- `.modal input` and `.modal label` overrides apply to Nex UI `TextInput`
  inside the legacy envelope creation modal, shrinking height and typography.
- Legacy modal, detail panel, popovers, and toast use tiny type, blur effects,
  and heavy shadow declarations.

## 10. Impact Analysis

Affected presentation: shared `src/styles.css`, application sidebar/topbar and
dashboard components, envelope listing page/toolbar/table and its tests,
document upload/page composition, document upload test expectations if any,
legacy envelope modal/detail styling, popovers, toast, and component inventory.
No ports, adapters, validation, mock backend, or API contracts change.

## 11. Architecture and Design

- Define application-local layout properties for sidebar width and topbar
  height, and otherwise consume Nex UI spacing, typography, radius, border,
  and control-height tokens.
- Replace arbitrary text sizes and spacing across active CSS with token scales
  (`xs` 12 px for metadata/labels, `sm` 14 px for body/table/navigation,
  `md` 16 px for panel titles, larger tokens for metric values and dialog
  titles).
- Dashboard: transform metrics into one subtle bordered stat strip with shared
  dividers and no decorative icon tiles or duplicate trend rows; remove the
  duplicate action strip from the dashboard page and decorative greeting/date
  marks; style panels with subtle borders, token spacing, neutral count badges,
  and restrained link emphasis.
- Envelope listing: complete the shared `ListingToolbar` integration with
  filter tabs in the leading slot, `SearchInput`, filter trigger in controls,
  and the localized count in the count slot; remove the standalone count row
  and rounded panel wrapper; style the table with DataTable-compatible token
  headers, padding, row height, semantic badges, and avatar/file tiles.
- Documents: use the shared collection page grid rhythm and a compact upload
  surface by adjusting the wrapper/className dimensions with tokens rather
  than reimplementing the Nex UI dropzone.
- Legacy overlays: remove conflicting input overrides, tokenize modal/detail/
  popover/toast typography and spacing, replace blur/heavy shadow effects with
  subtle borders and token elevation where overlays require it.
- Preserve all existing roles, labels, accessible names, focus behavior,
  loading states, and localized copy required by tests and users.

## 12. Alternatives Considered

- Copying Resend's specific layout was rejected for branding and scope
  reasons; only its restraint, hierarchy, typography, and spacing quality are
  references.
- Introducing a new CSS framework or component library was rejected; Nex UI
  tokens and components already provide the required primitives.
- Keeping the dashboard action banner was rejected because the same primary
  action already exists in the page header and the banner adds generic card
  noise.
- Rewriting legacy envelope modals into a new implementation was rejected to
  preserve established focus, dismissal, and submission workflows; conflicting
  CSS overrides are removed and styling is tokenized instead.

## 13. Technical Decisions

- Use Nex UI type/spacing/radius/control tokens exclusively for active surface
  styling; remove one-off pixel type sizes.
- Retain primary purple for primary actions and meaningful selection states;
  remove purple from non-selection counters, icons, and decorative dots.
- Use a single bordered metrics strip instead of three independent cards.
- Use a flat listing page composition with shared toolbar and table styling
  for envelopes, matching the other listings.
- Keep existing permissions, actions, dialogs, and data behavior unchanged.
- Preserve and extend unit tests for structure and accessibility where visual
  composition changes alter DOM shape.

## 14. Implementation Strategy

1. Create the implementation record and planned changelog entry; validate
   governance.
2. Refactor shared CSS tokens/typography and shell styles.
3. Refine dashboard composition and remove redundant/decorative elements;
   update tests and component inventory.
4. Complete envelope listing toolbar/page/table composition; update tests.
5. Compact document upload and align page rhythm.
6. Tokenize legacy modal, detail, popover, and toast styles; remove conflicting
   input overrides and arbitrary effects.
7. Run focused tests and quality checks; fix regressions.
8. Capture before/after screenshots at desktop/mobile in light/dark themes,
   record visual self-review, finalize record and changelog.

## 15. Atomic Commit Plan

One coherent visual-refinement commit covering CSS design tokens, composition
refinements, affected tests, screenshots/evidence, documentation, and
implementation record. Unrelated baseline changes remain untouched.

## 16. Detailed Implementation

Planned; to be replaced with verified outcomes during implementation.

## 17. Affected Files and Modules

- `src/styles.css`.
- `src/app/components/AppSidebarParts.tsx`, `AppSidebarNavigation.tsx`,
  `TopbarActions.tsx`, `AppMenuPopovers.tsx`, `ProfilePopover.tsx` (styling
  classes/typography only as required).
- `src/modules/dashboard/presentation/components/DashboardIntro.tsx`,
  `pages/Dashboard.tsx`, and related tests.
- `src/modules/envelopes/presentation/pages/EnvelopePage.tsx`,
  `components/EnvelopeListToolbar.tsx`, `EnvelopeTable.tsx`,
  `StatusBadge.tsx` (class/styling changes only), related tests.
- `src/modules/envelopes/presentation/components/CreateEnvelopeModalLayout.tsx`,
  `EnvelopeDetailModal.tsx` (CSS/classes only unless trivial wrapper changes
  are required).
- `src/modules/documents/presentation/DocumentsPage.tsx`,
  `DocumentUpload.tsx` (composition class/attribute adjustments).
- Locale resources if redundant dashboard copy keys are removed.
- `docs/architecture/COMPONENT_INVENTORY.md`, visual-quality/UX guidance where
  needed, screenshots, record, and changelog.

## 18. Public API and Contract Changes

No API, validation, or port contracts change. Internal component composition
and CSS classes change; removed duplicate dashboard action control and locale
strings are internal presentation concerns. Existing exported component props
remain compatible where possible.

## 19. Dependencies

No new dependencies, fonts, icons, or UI libraries.

## 20. Data and State Changes

None. Query state, mutations, local storage preferences, and navigation remain
unchanged.

## 21. Security Considerations

No trust-boundary changes. Removing decorative indicators does not expose or
hide security-relevant state; existing accessible labels and error handling
remain.

## 22. Performance Considerations

Replacing many arbitrary values with shared tokens and removing unused legacy
effects slightly reduces CSS complexity. No new animations or requests are
introduced.

## 23. Accessibility Considerations

Typography increases improve readability; interactive targets and focus
behavior remain or improve. Removing decorative marks does not change
accessible names. All existing labels, roles, keyboard behavior, and reduced
motion handling are preserved.

## 24. Internationalization Considerations

Existing localized copy remains in both supported locales. Any removed
dashboard-only copy keys are removed from both locales together and validated
by the locale parity test.

## 25. Theme and UI/UX Considerations

All colors use semantic tokens across light, dark, and system themes. Accent
is restricted to primary actions and meaningful selection states. Layouts
preserve responsive wrapping/stacking, skeleton parity, and existing motion
behavior.

## 26. Error Handling

Existing error, retry, pending, and empty states remain unchanged; styling
changes preserve contrast and status semantics.

## 27. Edge Cases

- Long translated labels and narrow widths wrap or truncate without overflow.
- Dark/system themes maintain token contrast after removing hardcoded effects.
- Envelope toolbar count and filter controls keep stable slot dimensions.
- Mobile metrics strip and tables reflow without horizontal page overflow.
- Existing loading skeletons still match the updated structural dimensions.

## 28. Unit Testing Strategy

Preserve existing behavior tests; update dashboard tests for the removed
duplicate action strip and revised metrics structure; update envelope toolbar/
page tests for the shared toolbar/count placement; keep accessibility role
and label assertions focused. Add observations to the plan from manual visual
verification rather than automated visual tests.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Presentation-only refinement. Routes, URL state, pagination, editing,
filtering, and API behavior remain compatible. Existing components retain
their exports and props unless a duplicate unused export is intentionally
removed and recorded.

## 32. Rollback Strategy

Revert the visual-refinement commit; no data or contract migration required.

## 33. Risks and Mitigations

Risk of responsive overflow from larger token typography is mitigated by
testing representative widths and using wrapping/min-width rules. Risk of test
breakage from removed duplicate controls is mitigated by updating focused
structural tests. Risk of inconsistent modal styling is mitigated by removing
overrides rather than adding new primitives. Risk of visual regressions is
mitigated by before/after screenshot comparison in both themes.

## 34. Known Limitations

Manual screenshots and visual inspection cover selected pages, widths, and
states; all locales, zoom levels, and transient states may not be fully
inspected. No automated visual regression suite is introduced due the
unit-test-only policy. Envelope modals retain existing custom focus/motion
composition while adopting tokenized styling.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; investigation and before-state capture
  completed; implementation not started.

## 37. Related Resources

- [Business entity listing composition](./0029-business-entity-listing-composition.md)
- [Standardize listing toolbar composition](./0030-standardize-listing-toolbar-composition.md)
- [Fix skeleton-to-content layout consistency](./0032-skeleton-content-layout-consistency.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Page archetypes](../ux/PAGE_ARCHETYPES.md)
- [Visual anti-patterns](../ux/ANTI_PATTERNS.md)
- [Brand identity](../branding/IDENTITY.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)

## 38. Final Outcome

Pending implementation.
