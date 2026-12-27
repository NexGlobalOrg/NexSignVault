---
id: IMP-0036
title: "Eliminate generic AI aesthetics and standardize the Documents reference page"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["nex-ui:IMP-0027"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0036 — Eliminate generic AI aesthetics and standardize the Documents reference page

## 1. Executive Summary

Translate reviewed Resend design principles into measurable NexSignVault visual
standards, strengthen existing UX skills and governance validation, enforce
token-only spacing/radius values, and refine the Documents page as the reference
implementation using the updated Nex UI defaults. Remove redundant header copy
and local upload/panel workarounds while preserving all business behavior.

## 2. Background and Context

NexSignVault already has UX guidelines, anti-pattern documentation, a visual
quality skill, and design governance checks. However, those guides are mostly
qualitative, the checker validates only presence of headings/phrases, and
application CSS still contains raw spacing values, page-specific overrides, and
legacy radius/surface patterns. The Documents page demonstrates many of these
issues: a large always-open dropzone with local size overrides, a redundant
uppercase eyebrow, panel radii that disagree with product standards, and no
single concise reference composition for future agents.

Resend's public site/documentation was reviewed as the design reference:
restrained neutral palette, thin borders, compact control rhythm, Inter-like sans
with monospace metadata, subtle radii, minimal content elevation, clear
hierarchy, and accent reserved for primary actions/selected states. Only these
principles are adapted; no branding, assets, copy, or layout is copied.

## 3. Problem Statement

Existing visual instructions did not prevent generic AI aesthetics because they
lack measurable defaults, concrete prohibited patterns, token-only enforcement,
and a mandatory review gate that is actually validated. The Documents page
still relies on local CSS to compensate for shared component defaults and
contains redundant labels and oversized upload presentation. Passing unit tests
and lint currently does not mean the interface looks intentional.

## 4. Motivation

A professional document-management product requires consistent, predictable
visual rules that any developer or coding agent can apply: compact typography,
neutral surfaces, 1px borders, restrained radius/elevation, one primary action,
dense tables, and consistent spacing. The Documents page should prove the
system produces a cohesive interface without page-specific workarounds.

## 5. Objectives

- Document measurable visual standards and AI-generated anti-pattern rules in
  existing UX guidelines/anti-pattern catalog.
- Strengthen the existing visual-quality skill and AGENTS with measurable
  checks and a mandatory visual quality gate.
- Extend design governance validation to require the new standards/anti-pattern
  sections.
- Enforce token-only spacing and border-radius values via Stylelint, fixing raw
  values with token-based expressions.
- Refresh the Nex UI vendor artifact and adopt its updated Card/FileDropzone/
  PageHeader defaults.
- Refine the Documents page reference composition: remove redundant eyebrow,
  add a clear upload action hierarchy with cancel before primary, remove local
  upload/panel workarounds, and use consistent product radii/surfaces.
- Update Storybook/showcase documentation via Nex UI IMP-0027.
- Preserve themes, i18n, accessibility, responsive behavior, and functionality.

## 6. Non-Objectives

- Changing document business logic, HTTP contracts, persistence, filters, sort,
  pagination, upload semantics, or navigation.
- Redesigning dashboard, envelopes, contacts, templates, or auth flows beyond
  shared token/radius consistency needed for visual coherence.
- Adding new features, dependencies, browser automation, or E2E tests.
- Copying Resend product structure, branding, or assets.

## 7. Requirements

- UX guidelines include required measurable standards and AI anti-pattern
  sections with concrete token values, correct/incorrect examples, and mandatory
  visual review instructions.
- Anti-pattern catalog includes AI-generated patterns (excessive rounding, card
  walls, decorative gradients/shadows, nested containers, redundant labels,
  oversized headings/buttons, generic empty states).
- Visual-quality skill requires measurable checks and a documented visual gate;
  if browser inspection is unavailable, record limitation explicitly.
- Design governance validator requires the new sections; tests updated.
- Stylelint rejects raw spacing/radius values and passes after fixes.
- Documents page uses shared Nex UI defaults; removes local dropzone override;
  removes redundant eyebrow; orders cancel before primary upload; uses compact
  product radius/surface standards.
- Vendor artifact refreshed from IMP-0027; all interactive behaviors/tests
  remain valid.
- Existing quality gates pass or blockers are documented honestly.

## 8. Acceptance Criteria

- Guidelines/skills/anti-patterns contain measurable standards, concrete
  examples, prohibited AI patterns, and mandatory visual gate.
- `pnpm design:check` validates the new sections; governance tests pass.
- Stylelint spacing/radius enforcement passes with zero suppressions.
- Documents page demonstrates the refined composition: concise PageHeader,
  compact shared dropzone, cancel-before-primary actions, refined file list and
  table/pagination inheritance, consistent 8px card/panel radius, no local
  spacing workaround.
- Focused tests and all applicable quality gates pass; any unavailable browser
  verification is explicitly documented.
- Implementation plan and changelog record actual changes/results.

## 9. Existing Implementation Analysis

- `docs/ux/GUIDELINES.md` already defines quality requirements, table alignment,
  pagination footers, and visual self-review, but no measurable token standard
  table or AI-generated anti-pattern section.
- `docs/ux/ANTI_PATTERNS.md` covers many composition defects but not the
  AI-aesthetic cluster (excessive radii, gradients/shadows, nested containers,
  redundant eyebrows/subtitles, generic empty states).
- `scripts/documentation/validate-design-governance.mjs` requires fixed section headings/phrases
  and is unit-tested.
- `src/styles.css` has raw gap values (`2px`), timeline margin, and radius-lg on
  panels/metrics; `.document-upload .document-upload-dropzone` overrides shared
  dropzone geometry; DocumentsPage passes an eyebrow; DocumentUpload actions
  place primary before cancel.
- Nex UI IMP-0027 adds compact dropzone/card defaults/radius standards and
  showcase composition guide.

## 10. Impact Analysis

Affected files: UX guidelines/anti-patterns, visual-quality skill, frontend
AGENTS, design-governance validator/tests, Stylelint config, `src/styles.css`,
DocumentsPage, DocumentUpload, related tests, vendor tarball/lockfile, record
and changelog. No API/business-rule changes.

## 11. Architecture and Design

- Standards remain in existing `docs/ux/GUIDELINES.md` and `ANTI_PATTERNS.md`
  (no new design doc or skill).
- Governance validator adds required sections and phrases; test fixtures follow
  the required section list.
- Stylelint built-in value-disallowed rule enforces token-only spacing/radius;
  raw CSS values are rewritten with `calc(var(--nex-...))` preserving visuals.
- DocumentsPage uses shared Nex UI defaults instead of local overrides; upload
  area composition becomes compact and action hierarchy corrected; shared
  radius tokens replace oversized custom radii on panels/metrics.

## 12. Alternatives Considered

- Creating a new "premium-design" skill was rejected; existing visual-quality,
  UX guidelines, and anti-pattern catalog are the authoritative hierarchy.
- Keeping page-specific upload sizing was rejected; shared default must own it.
- Hardcoding measured values in docs without enforcement was rejected; required
  sections + Stylelint rules enforce objectively checkable rules.
- Redesigning all pages was rejected; Documents page is the reference scope.

## 13. Technical Decisions

- Keep 4px spacing scale and existing radius tokens; product surfaces/panels/
  cards use radius-md (8px), small elements sm (6px), overlays lg (12px), pills
  full. Avoid xl outside media.
- Remove card shadows from content surfaces; reserve shadow-md for overlays.
- Stylelint disallows raw numeric spacing units and raw numeric radius values
  except 0/percent/keywords/token vars.
- Documents upload actions order Cancel (ghost) before Upload (primary).
- PageHeader on Documents uses title + concise description only (no eyebrow).

## 14. Implementation Strategy

1. Create this record and planned changelog entry; coordinate IMP-0027.
2. Strengthen UX docs, skills, AGENTS, governance validator/tests and Stylelint.
3. Rebuild/repack Nex UI and refresh vendor artifact.
4. Refine Documents page/DocumentUpload and shared CSS radii/raw spacing.
5. Add/adjust focused unit tests; run focused tests and quality gates.
6. Record actual results/visual limitations in plan/changelog.

## 15. Atomic Commit Plan

One NexSignVault commit for docs/skills/validator/stylelint, vendor refresh,
Documents reference refinements, tests, record and changelog, paired with Nex UI
IMP-0027 commit. Runtime Git mutation is prohibited here; leave unstaged.

## 16. Detailed Implementation

Planned; record verified outcomes after implementation.

## 17. Affected Files and Modules

- `docs/ux/GUIDELINES.md`, `docs/ux/ANTI_PATTERNS.md`
- `.github/skills/frontend-accessibility/SKILL.md`, `frontend/AGENTS.md`
- `scripts/documentation/validate-design-governance.mjs`, `scripts/documentation/validate-design-governance.test.mjs`
- `.stylelintrc.json`
- `src/styles.css`
- `src/modules/documents/presentation/DocumentsPage.tsx`,
  `DocumentUpload.tsx`, related tests
- `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`, `pnpm-lock.yaml`
- implementation record/changelog

## 18. Public API and Contract Changes

None. Presentation-only refinements.

## 19. Dependencies

Refreshes existing local Nex UI vendor artifact; no new dependencies.

## 20. Data and State Changes

No persistence/query/state changes. Upload queue behavior and callbacks remain.

## 21. Security Considerations

No security-sensitive changes.

## 22. Performance Considerations

No runtime complexity change; CSS cleanup and shared defaults.

## 23. Accessibility Considerations

Preserve labels, semantics, focus order, keyboard/touch targets, drag/drop
alternative input, reduced motion, and theme contrast. Action order change keeps
both native buttons and accessible names. Visual review checks focus/states.

## 24. Internationalization Considerations

No copy or translation key changes. Existing localized strings remain; removing
the redundant eyebrow only removes its rendering from DocumentsPage.

## 25. Theme and UI/UX Considerations

Neutral grays, 1px subtle borders, restrained radius/elevation, compact upload
and clear action hierarchy in light/dark/system themes. Accent reserved for
primary upload/selection. Responsive stacking preserved.

## 26. Error Handling

Existing upload rejection/error/retry feedback remains; visual styling uses
semantic status tokens.

## 27. Edge Cases

- Single/multi selected file queues retain Cancel-before-Upload hierarchy and
  removable rows without layout shift.
- Rejected files and upload failures remain visible and retryable.
- Narrow screens stack upload actions with primary accessible/visible without
  overflow.
- Existing tests that query labels/roles still pass after markup simplification.
- Shared radius changes do not break focus/overflow or layout geometry.

## 28. Unit Testing Strategy

Update design-governance tests for required sections. Add/assert DocumentsPage
header has no redundant eyebrow, upload actions order cancel before upload, no
local dropzone className override, and existing upload/pagination tests pass.
Stylelint and theme checks cover token/radius rules.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

No workflow/API changes. Visual-only refinements; refreshed vendor artifact
brings shared defaults. Existing consumers continue using public APIs.

## 32. Rollback Strategy

Restore previous vendor artifact/lockfile and revert docs/skills/validator/
stylelint/UI/CSS/tests/record/changelog; no data migration.

## 33. Risks and Mitigations

- Risk of visual regressions across shared pages from radius changes: limit to
  panels/metrics and verify affected pages; document uninspected states.
- Risk of test breakage from header/action changes: update focused assertions
  while preserving behavior.
- Risk of stale vendor defaults: rebuild/repack/install before validation.
- Risk of prior lint/typecheck debt blocking full quality: fix only related
  findings and report unrelated blockers honestly.

## 34. Known Limitations

Browser screenshots were not captured in this headless session; rendered
visual verification remains required and must be reported as unverified. Resend
analysis is principle-level from public pages; no proprietary assets copied.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Resend reference, existing UX docs/skills, governance validator,
  styles, and Documents page audited; plans not yet implemented.

## 37. Related Resources

- [Nex UI visual identity record](../../../../nex-ui/docs/implementation-plan/0027-measurable-visual-identity.md)
- Resend visual reference (public site/docs)
- [UX governance](../ux/README.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)

## 38. Final Outcome

Pending implementation.

## 39. Validation Plan

Run governance tests (`pnpm vitest run scripts/documentation/validate-design-governance.test.mjs
scripts/documentation/validate-design-governance.mjs` equivalent via `pnpm test:quality-integrity`),
`pnpm design:check`, `pnpm lint:styles`, focused Documents/upload tests,
`pnpm typecheck`, build, and `pnpm quality`/`make quality`. Confirm stylelint
rejects raw spacing/radius values and passes on fixed sources. Manually inspect
Documents page composition at desktop/mobile in light/dark/system themes if
browser tooling is available; otherwise record limitation explicitly. Update
sections 29/30 and changelog with actual results.
