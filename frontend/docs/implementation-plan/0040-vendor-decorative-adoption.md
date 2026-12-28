---
id: IMP-0040
title: "Adopt restrained decorative styling in NexSignVault via shared vendor refresh"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: COMPLETED
created: 2026-12-26
updated: 2026-12-26
completed: 2026-12-26
related_implementations: ["nex-ui:IMP-0033", "IMP-0039"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0040 — Adopt restrained decorative styling in NexSignVault via shared vendor refresh

## 1. Executive Summary

Refresh the vendored Nex UI artifact after Nex UI IMP-0033 so NexSignVault
inherits the restrained decorative styling (flat switch thumb, md-radius
popovers/toasts/upload cards, real SearchInput border, small count pill), verify
through focus tests and checks, and document that application CSS already uses
border-only neutral surfaces with overlay-only shadows. No application layouts,
functionality, or business logic change.

## 2. Background and Context

NexSignVault consumes shared Nex UI components from
`vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`. Audit of `src/styles.css`
found no gradients/backdrop filters, no static content card shadows, semantic
status backgrounds only for meaningful status/selected states, and overlay
shadows limited to modals/detail panels. Decorative inconsistency therefore
originates in shared defaults fixed by Nex UI IMP-0033.

## 3. Problem Statement

Without a refreshed vendor artifact, NexSignVault retains the previous shared
component rounding and shadows (switch thumb shadow, lg-radius popovers/toasts/
upload cards, inset-shadow SearchInput border, full-pill count chip), diverging
from the restrained Resend-inspired language.

## 4. Motivation

Consistent, restrained shared treatment keeps the application precise and
neutral with meaningful hierarchy and feedback, without per-app overrides.

## 5. Objectives

- Refresh Nex UI vendor artifact/lockfile to inherit IMP-0033 refinements.
- Confirm NexSignVault CSS has no decorative gradients, no content-card shadows,
  and overlay-only elevation; keep semantic status/selected backgrounds.
- Update UX guidelines and visual-quality skill with decorative restraint rules.
- Run focused tests, stylelint, design/agents/skills checks, formatting; report
  pre-existing blockers honestly.
- Update plan/changelog with actual results.

## 6. Non-Objectives

- Changing application layouts, functionality, API, routes, or data.
- Changing tokens, typography, spacing scale or business logic.
- Adding new skills/docs outside updating existing guidance.
- Browser screenshot capture in this headless session.

## 7. Requirements

- `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz` and lockfile updated to Nex UI
  build containing IMP-0033.
- No gradients/backdrop filters; overlay-only `shadow-md` usage in app CSS.
- Semantic status/selected backgrounds retained; no decorative colored surfaces.
- UX guidelines and visual-quality skill state decorative restraint rules.
- Focused tests and checks pass; existing debt reported without suppression.

## 8. Acceptance Criteria

- Application inherits refined shared radii/borders/shadow treatment.
- App CSS remains border-only for content surfaces, semantic for status.
- Docs/skill updated; checks and focused tests pass; blockers documented.
- Plan/changelog updated with actual results.

## 9. Existing Implementation Analysis

- `src/styles.css`: no gradients/backdrop; overlay shadows on `.modal`,
  `.detail-panel`; semantic backgrounds for `.badge-*`, `.filter-tab-active`,
  `.notice`/danger states; border-only cards/panels.
- Vendor artifact from Nex UI before IMP-0033.
- `docs/ux/GUIDELINES.md` and `.github/skills/frontend-accessibility/SKILL.md` describe
  spacing/typography but not explicit decorative restraint.

## 10. Impact Analysis

Affected files: `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`, `pnpm-lock.yaml`,
`docs/ux/GUIDELINES.md`, `.github/skills/frontend-accessibility/SKILL.md`, record/changelog.
No application TypeScript, layout or logic changes.

## 11. Architecture and Design

- Inheritance via local vendor refresh rather than app-level overrides.
- App CSS already conforms; documented as accepted decorative standard.
- Guidance states: no gradients, overlay-only elevation, md radius for content/
  menus/popovers/toasts, lg for dialogs, semantic pills where meaningful, no
  decorative thumb shadows, real borders over inset shadows.

## 12. Alternatives Considered

- Overriding shared component styles in `src/styles.css` was rejected; shared
  defaults should own the treatment.
- Removing overlay elevation was rejected; it provides functional layering.
- Flattening semantic status pills was rejected; they express real status.

## 13. Technical Decisions

- Rebuild/repack Nex UI after IMP-0033 and reinstall offline.
- Document decorative restraint in existing UX guideline and skill tables.
- Keep all app CSS border/shadow semantics unchanged (already compliant).

## 14. Implementation Strategy

1. Create record and planned changelog entry; coordinate IMP-0033.
2. After Nex UI `pnpm quality`, repack and reinstall vendor artifact.
3. Update UX guideline and visual-quality skill with restraint rules.
4. Run focused tests, stylelint, design/agents/skills checks, formatting.
5. Update record/changelog with actual results/blockers.

## 15. Atomic Commit Plan

One NexSignVault decorative-adoption commit covering vendor/lockfile, docs/skill,
record/changelog. Runtime Git mutation is prohibited; leave unstaged and report.

## 16. Detailed Implementation

Rebuilt and packed Nex UI after IMP-0033 and refreshed
`vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz` plus the lockfile via offline
install, so NexSignVault inherits the flat switch thumb, md-radius popovers/
toasts/upload cards, real SearchInput border and sm count chip. Audited
`src/styles.css`: no gradients/backdrop filters; the only shadow uses are
overlays (`.modal`, `.toast`, mobile sidebar drawer) with semantic status/selected
backgrounds retained. Refined UX guideline Radius/Surfaces rows and the
visual-quality skill with explicit decorative restraint rules. No application
layout, logic, API or TypeScript changes.

## 17. Affected Files and Modules

- `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`
- `pnpm-lock.yaml`
- `docs/ux/GUIDELINES.md`, `.github/skills/frontend-accessibility/SKILL.md`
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

Negligible; removes a shadow/inset shadow, otherwise unchanged.

## 23. Accessibility Considerations

Preserves focus rings, invalid borders, status semantics, target sizes, contrast
and reduced-motion handling in both themes.

## 24. Internationalization Considerations

No copy changes; docs/skill guidance remains English.

## 25. Theme and UI/UX Considerations

Refined shared treatments consume semantic tokens and remain consistent in
light/dark/system themes; overlay elevation stays functional.

## 26. Error Handling

No error paths changed.

## 27. Edge Cases

- Popover/menu md radius keeps anchor geometry/positioning unchanged.
- SearchInput real border keeps 44px height via border-box.
- Switch flat thumb keeps focus/checked translation.
- Existing app status/selected backgrounds untouched.

## 28. Unit Testing Strategy

Run focused Documents/Contacts/Templates/Envelope/i18n tests and stylelint/design/
agents/skills checks; confirm vendor install. Rendered geometry/visual review
requires manual/browser inspection.

## 29. Actual Unit Test Results

Focused changed-surface tests passed: 4 files, 30 tests (`i18n`, DocumentUpload,
DocumentsPage, EnvelopeTable). Full repository unit/quality runs remain blocked
by pre-existing unrelated test/lint/typecheck debt noted below.

## 30. Quality Gate Results

`pnpm lint:styles` passed. `pnpm design:check` validated 6 documents/17 quality
requirements; `pnpm agents:check` validated 19 AGENTS files/6 agent profiles and
boundaries; `pnpm skills:check` validated 9 skills/line limits; touched-file
Prettier passed. Full `pnpm quality` remains blocked by pre-existing unrelated
ESLint/TypeScript debt and earlier unrelated failing page tests; no gate was
suppressed.

## 31. Migration and Compatibility

No API/workflow changes; shared visual refinements inherited by refresh. Compatible
with existing classes and tokens.

## 32. Rollback Strategy

Restore previous vendor artifact/lockfile and revert docs/skill/record/changelog;
no data/API migration.

## 33. Risks and Mitigations

- Risk of stale vendor: repack/install after IMP-0033 quality passes.
- Risk of visual regression: changes are subtle radii/border/shadow refinements;
  manual review recommended.
- Risk of pre-existing debt blocking full quality: report honestly without
  suppression.

## 34. Known Limitations

No browser screenshots in this headless session; rendered decoration requires
manual visual review. Pre-existing lint/typecheck/test debt may block full
`pnpm quality`.

## 35. Implementation Deviations

No API, business logic, layout, color, spacing, typography or route changes.
Decorative refinements are inherited via the shared vendor artifact. Pre-existing
repository lint/typecheck/test debt remains outside this scope and is reported
without suppression. No browser screenshots were captured in this headless
session.

## 36. Implementation Progress

- 2026-12-26: Decorative styling audit completed; record created.
- 2026-12-26: Refreshed vendor artifact/lockfile and updated UX guideline and
  visual-quality skill with decorative restraint rules.
- 2026-12-26: Focused tests/stylelint/design/agents/skills passed with
  pre-existing blockers documented; record and changelog finalized.

## 37. Related Resources

- [Nex UI decorative record](../../../../nex-ui/docs/implementation-plan/0033-decorative-styling-restraint.md)
- [NexSignVault density record](./0039-density-whitespace-balance.md)
- [UX guidelines](../ux/GUIDELINES.md)

## 38. Final Outcome

Completed for NexSignVault decorative adoption. The application now inherits Nex
UI's restrained radii/border/elevation treatment; app CSS remains border-only
with semantic status colors and overlay-only shadows, and guidance documents the
restraint rules. Focused tests and style/design/skill checks pass; full
repository quality remains blocked by pre-existing unrelated debt noted in this
record.

## 39. Validation Plan

After repacking Nex UI IMP-0033, reinstall the vendor tarball and run focused
Documents/Contacts/Templates/Envelope/i18n tests, `pnpm lint:styles`,
`pnpm design:check`, `pnpm agents:check`, `pnpm skills:check`, touched Prettier,
and attempt `pnpm quality`. Grep `src/styles.css` for gradients/backdrop and
confirm overlay-only shadow usage. Manually review light/dark overlays and
controls if browser inspection is available; else record limitation. Update
sections 29/30 and changelog with actual results/blockers.
