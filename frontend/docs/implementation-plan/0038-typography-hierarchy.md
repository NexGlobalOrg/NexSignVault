---
id: IMP-0038
title: "Typography hierarchy and label consistency in NexSignVault"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: COMPLETED
created: 2026-12-26
updated: 2026-12-26
completed: 2026-12-26
related_implementations: ["nex-ui:IMP-0031", "IMP-0036"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0038 — Typography hierarchy and label consistency in NexSignVault

## 1. Executive Summary

Align NexSignVault typography with the approved Resend-inspired visual identity:
sentence-case labels instead of decorative uppercase, consistent role weights
(headings semibold; labels/table headers/navigation/secondary emphasis medium;
values/descriptions normal), compact metric and modal heading scale, token-only
line-height/letter-spacing/typography values, and clear hierarchy across page
titles, section headings, descriptions, tables, forms and metadata. No business
logic or API changes.

## 2. Background and Context

NexSignVault consumes Nex UI typography tokens but locales and CSS still
introduce inconsistent hierarchy:

- Uppercase labels in locales: `WORKSPACE`, `LIBRARY`, `REUSABLE`, `PEOPLE`,
  `ENVELOPE DETAILS`, `NEW DOCUMENT`, `WORKSPACE · DOCUMENTS`, table headers
  `DOCUMENT`/`PARTICIPANT`/`STATUS`/`UPDATED`, `YOUR WORKSPACES`, breadcrumbs.
- CSS applies semibold + wide raw tracking (0.04/0.06em) to nav captions, date
  lines, eyebrows, detail headers/sections, popover labels.
- `.workspace-form-field > span` and several labels are semibold rather than
  medium; page/table metadata varies in weight.
- `.metric-value` is 24px semibold; dashboard panels/headings need compact scale.
- Page eyebrows (`secondary:templates.eyebrow`, `contacts.eyebrow`,
  `envelopes:list.eyebrow`) duplicate page titles as uppercase labels.
- Table styles in app CSS override header weight (semibold) while loaded values
  use mixed sizes; Nex UI IMP-0031 normalizes shared DataTable/SkeletonTable.

## 3. Problem Statement

Decorative uppercase labels, repeated eyebrows, inconsistent weights and raw
letter-spacing create a generic dashboard feel and weak hierarchy. Page title,
section heading, table header/value, form label and secondary text roles are not
consistently applied.

## 4. Motivation

Typography is the main carrier of professional information hierarchy. Consistent
token-backed roles and sentence-case labels improve scanability, localization,
and visual calm across Dashboard, Documents, Contacts, Templates and Envelopes.

## 5. Objectives

- Convert decorative uppercase locale labels and table headers to sentence case
  in English and pt-BR where appropriate.
- Remove redundant page eyebrow props/labels where the page title already states
  the entity; keep concise descriptions.
- Normalize CSS weights/tracking/line-heights to tokens: semibold for real page/
  section/modal headings, medium for labels/nav/secondary emphasis, normal for
  values/descriptions.
- Reduce oversized metric/modal/detail heading scale to compact product tokens.
- Align table header/value typography with Nex UI IMP-0031 shared defaults.
- Add typography role guidance to existing UX docs/skills and tests where
  practical; no new skills/docs.
- Consume refreshed Nex UI vendor artifact; validate light/dark themes and
  responsive long text.

## 6. Non-Objectives

- Changing business logic, routes, API contracts or data flows.
- Redesigning pages/layouts or changing spacing/radius/color systems.
- Introducing new fonts or dependencies.
- Creating new skills or parallel design documents.

## 7. Requirements

- Locale uppercase labels changed to sentence case consistently in en and pt-BR;
  table header labels normal case.
- Remove redundant eyebrow usage on Templates/Contacts/Envelopes page headers;
  Dashboard date context remains concise secondary metadata without uppercase/
  tracking emphasis.
- CSS: remove raw letter-spacing 0.04/0.06em (use tokens), normalize label/nav/
  detail/secondary weights to medium, retain semibold only for headings/titles.
- Metric value uses compact heading token (xl 20px), panel titles semibold md;
  modal/detail titles remain semibold but not oversized.
- Form labels `.workspace-form-field > span`/modal labels use medium weight and
  normal line-height.
- Table headers/values inherit Nex UI typography; no app contradiction; compact
  mobile overrides remain readable.
- Light/dark/system compatibility unchanged; tests and translation parity pass.

## 8. Acceptance Criteria

- No decorative uppercase labels remain in visible en/pt-BR copy listed above.
- No page eyebrow duplication remains for Contacts/Templates/Envelopes.
- Weight hierarchy matches roles; no raw letter-spacing/line-height values in app
  CSS; typography tokens used throughout.
- Metric/dashboard/detail/modal typography is compact and consistent with the
  Resend-inspired identity.
- Focused tests, translation checks, stylelint, typecheck and available quality
  gates pass or pre-existing unrelated blockers are reported honestly.

## 9. Existing Implementation Analysis

- `src/styles.css` typography declarations at nav-caption, date-line, eyebrow,
  detail-header, detail-section h3, popover-label, workspace-form-field > span,
  metric-value, panel-header h2/p, modal h2, detail h2, table headers/cells.
- Locale JSON files en/pt-BR contain uppercase labels/eyebrows/table headers.
- PageHeader usage: Contacts/Templates/Envelopes pass eyebrow props; Documents
  already omits eyebrow (IMP-0036).
- Nex UI IMP-0031 will normalize DataTable/SkeletonTable/component typography.

## 10. Impact Analysis

Affected files: `src/styles.css`, locale JSON files (en/pt-BR), Contacts/Templates/
Envelope page/component props if removing eyebrows, typography-related tests,
UX/skills/AGENTS docs, vendor artifact/lockfile, record/changelog. No APIs or
business workflows change.

## 11. Architecture and Design

- Keep Nex UI as typography token/component owner; NexSignVault applies tokens
  and sentence-case copy.
- Remove eyebrow props rather than adding more decorative labels.
- Use role mapping documented in design docs: page title (PageHeader compact
  semibold), section/panel heading (md semibold), descriptions/values (sm/normal),
  table headers (xs/medium/muted), form labels (sm/medium), secondary metadata
  (xs/normal muted/secondary), nav/date/popover labels (xs/medium muted).
- Remove raw tracking values; use letter-spacing-normal/tight or wide token only
  where truly uppercase code/technical labels exist (none expected).

## 12. Alternatives Considered

- Keeping uppercase labels but reducing tracking was rejected; repeated uppercase
  eyebrows/table headers are redundant and hurt localization.
- Removing all semibold labels was rejected; medium preserves control label
  hierarchy without bold walls.
- Adding typography utility classes was rejected; use semantic tokens directly
  and shared components.

## 13. Technical Decisions

- Sentence-case translations for workspace/section/table/eyebrow labels in en and
  pt-BR.
- Remove page-level eyebrow props for Templates, Contacts, Envelopes; Documents
  already omits it.
- Use `font-weight-medium` for form labels/nav captions/date line/detail section
  labels/popover labels; semibold only for titles/headings; normal for table
  values/descriptions.
- Metric value token moves from 2xl to xl; panel title remains md semibold.
- Raw letter-spacing values replaced with normal/wide/none tokens as appropriate.

## 14. Implementation Strategy

1. Create record and planned changelog entry; coordinate Nex UI IMP-0031.
2. Update locale strings and remove redundant page eyebrows.
3. Normalize app CSS typography roles/weights/line-heights.
4. Refresh vendor artifact from IMP-0031.
5. Update UX docs/skill typography guidance, tests; run focused and available
   quality gates; record results/limitations.

## 15. Atomic Commit Plan

One NexSignVault typography commit for locales, page props/CSS, docs/skills,
tests, vendor refresh, record/changelog. Runtime Git mutation is prohibited; leave
unstaged and report boundary.

## 16. Detailed Implementation

Converted uppercase locale labels/table headers/eyebrows/breadcrumbs to sentence
case in English and pt-BR, removed redundant page eyebrow props from Contacts,
Templates and Envelopes page headers, and kept Dashboard date context as
secondary metadata. Normalized app CSS typography: medium weight and normal
tracking for nav captions, date lines, eyebrows, detail headers/sections,
popover labels, form labels, table headers, selected tabs/nav/counts/pagination
emphasis and avatars; retained semibold only for real headings/titles/resource
names; reduced metric values to `xl` (20px); replaced raw letter-spacing values
with normal token; added Stylelint token-only typography + no-uppercase rule to
NexSignVault. Refreshed the Nex UI vendor artifact (IMP-0031), updated
UX guidelines and visual-quality skill typography rules, and verified translation
parity/design/agents/skills checks.

## 17. Affected Files and Modules

- `src/styles.css`
- `src/locales/en/*.json`, `src/locales/pt-BR/*.json` (labels/headers)
- Contacts/Templates/Envelope page/component eyebrow usage
- typography/translation tests as needed
- `docs/ux/GUIDELINES.md`, `.github/skills/frontend-accessibility/SKILL.md`,
  `frontend/AGENTS.md`
- `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`, `pnpm-lock.yaml`
- record/changelog

## 18. Public API and Contract Changes

None. Copy casing and CSS typography only.

## 19. Dependencies

Refreshes existing local Nex UI vendor artifact; no new dependencies.

## 20. Data and State Changes

None.

## 21. Security Considerations

No security-sensitive changes.

## 22. Performance Considerations

No runtime/performance change.

## 23. Accessibility Considerations

Preserve labels, headings, contrast, focus and semantics. Sentence-case copy is
more readable for assistive technology and localization; no visual uppercase
transform changes accessible names.

## 24. Internationalization Considerations

Update both en and pt-BR locale resources in parity; preserve placeholders and
pluralization. No missing translation keys; avoid uppercase copy that varies by
language.

## 25. Theme and UI/UX Considerations

Typography uses semantic tokens in light/dark/system themes; hierarchy stays
identical across themes. Compact metric/modal scale and sentence-case labels
reduce generic dashboard/AI aesthetics.

## 26. Error Handling

No new error paths; translation parity tests catch missing/mismatched keys.

## 27. Edge Cases

- Removing eyebrows changes heading structure; ensure PageHeader remains one h1
  with description and actions.
- Long localized sentences wrap; existing min-width-safe layouts remain.
- Table header casing applies in both languages; column labels stay precise.
- Removed translation keys should be deleted only if unused everywhere; verify
  grep/tests/i18n parity.
- Existing application CSS responsive overrides remain readable.

## 28. Unit Testing Strategy

Run focused page/component tests, translation parity/i18n tests, and typography/
vendor-dependent table tests. Add assertions where page headers no longer render
redundant eyebrow strings and table/page typography hooks remain semantic. CSS
rendering itself requires manual visual review.

## 29. Actual Unit Test Results

Focused changed-surface tests passed:
`pnpm exec vitest run src/i18n.test.ts src/modules/documents/presentation/DocumentUpload.test.tsx src/modules/documents/presentation/DocumentsPage.test.tsx`
→ 26 tests passed. Broader pre-existing failures remain in Contacts/Templates/
DocumentActions/DocumentRename tests unrelated to typography (verified same
missing buttons/labels failures are not caused by copy changes).

## 30. Quality Gate Results

`pnpm lint:styles` passed with new typography token/no-uppercase rules.
`pnpm design:check` validated 6 documents and 17 design quality requirements;
`pnpm agents:check` validated 19 AGENTS files, 6 agent profiles, boundaries;
`pnpm skills:check` validated 9 skills and line limits. Full `pnpm quality`
remains blocked by pre-existing unrelated ESLint/TypeScript debt and the
pre-existing failing page tests noted above; no gate was suppressed.

## 31. Migration and Compatibility

No API/workflow changes; copy casing may change visible labels but keys remain
stable unless removed (verify no consumers). Refreshed Nex UI artifact provides
shared table typography defaults.

## 32. Rollback Strategy

Revert locale/CSS/page/docs/tests/vendor/record/changelog changes; no data or
API migration.

## 33. Risks and Mitigations

- Risk of breaking tests asserting specific uppercase copy: update focused
  assertions; translation parity tests catch mismatches.
- Risk of removing an eyebrow that carries unique context: inspect each page;
  keep concise description/title context.
- Risk of weight hierarchy becoming too light: use medium for labels, semibold
  for headings, verify visually if browser inspection available.
- Risk of stale vendor typography: repack/install IMP-0031 before validation.

## 34. Known Limitations

No browser screenshots in this headless session; rendered typography/long
localized text require manual review. Pre-existing lint/typecheck debt may block
full `pnpm quality`; report honestly without suppression.

## 35. Implementation Deviations

No business logic/API changed. Existing pre-existing test failures and
repository-wide lint/typecheck debt remain outside this typography scope and are
reported without suppression. No browser screenshots were taken in this headless
session. The Nex UI vendor artifact was refreshed to inherit shared table/
typography defaults.

## 36. Implementation Progress

- 2026-12-26: Typography/locale audit completed; record created.
- 2026-12-26: Updated locales, page headers, app CSS typography, Stylelint rule,
  docs/skills and vendor artifact.
- 2026-12-26: Focused tests/stylelint/design/agents/skills checks passed with
  pre-existing blockers documented; record and changelog finalized.

## 37. Related Resources

- [Nex UI typography record](../../../../nex-ui/docs/implementation-plan/0031-typography-hierarchy-alignment.md)
- [AI aesthetic elimination record](./0036-ai-aesthetic-elimination.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)

## 38. Final Outcome

Completed for NexSignVault typography. Visible copy uses sentence-case labels and
table headers, redundant page eyebrows are removed, weights/line-heights follow
the shared compact role hierarchy, raw tracking is tokenized, metrics are more
compact, and typography values are Stylelint-enforced. Focused tests and
governance/style checks pass; full repository quality remains blocked by
pre-existing unrelated lint/typecheck/test debt noted in the record.

## 39. Validation Plan

Run focused Contacts/Templates/Documents/Envelope tests, i18n/translation parity
tests, `pnpm lint:styles`, `pnpm design:check`, `pnpm agents:check`,
`pnpm skills:check`, typecheck where possible, and attempt `pnpm quality`/`make
quality`. Grep locales/CSS for remaining decorative uppercase labels and raw
typography values. Verify light/dark/system and responsive long-copy behavior
manually if browser inspection is available; record limitations and actual
results in sections 29/30 and changelog.
