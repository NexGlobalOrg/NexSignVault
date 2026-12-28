---
id: IMP-0041
title: "Adopt refined file upload experience in NexSignVault"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["nex-ui:IMP-0034", "IMP-0039", "IMP-0038"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0041 — Adopt refined file upload experience in NexSignVault

## 1. Executive Summary

Adopt the refined Nex UI upload presentation in the document library by
replacing the custom queued-file text list and text remove buttons with
structured `FileUpload` items. Refresh the local Nex UI artifact for IMP-0034,
map queue items to localized name, size, status, progress and failure states,
keep existing upload/validation/retry/cancel behavior, and verify focused tests
and checks. No upload transport, validation rules, or business logic change.

## 2. Background and Context

`src/modules/documents/presentation/DocumentUpload.tsx` currently renders the
Nex UI `FileDropzone` followed by a custom `DocumentUploadFileList` unordered
list. Each queued file appears as a plain filename span and a text `Button`
remove action, with separate batch actions and a feedback block. Per-file
failures are rendered in `DocumentUploadFeedback` as separate alert paragraphs
with filenames. Nex UI IMP-0034 introduces a structured `FileUpload` item with
file iconography, name/metadata hierarchy, aligned trailing removal, semantic
progress/error states, and token-based padding; NexSignVault should consume it
instead of keeping a parallel upload-row design.

## 3. Problem Statement

Selected files in NexSignVault are presented as disconnected text and actions
rather than structured file items, and their row styling diverges from the
shared Nex UI upload component. This produces a generic, inconsistent upload
experience and duplicates presentation that should live in the design system.

## 4. Motivation

Consuming the shared structured file item gives the document library a
cohesive, professional upload flow with consistent iconography, spacing,
states, and action alignment, while keeping the domain-specific validation and
queue behavior in NexSignVault.

## 5. Objectives

- Refresh the vendored Nex UI artifact after IMP-0034.
- Render queued files as structured Nex UI `FileUpload` items with localized
  file name, size, status, progress and error states.
- Preserve queue selection, validation, removal, batch upload, cancel, partial
  failure/retry, rejected-file alert, success/cancel feedback and disabled
  states.
- Keep Cancel (secondary) before Upload (primary), and preserve loading labels
  and pending guards.
- Remove obsolete custom file-row CSS and keep token-based responsive layout.
- Update focused tests, the implementation record and changelog.
- Preserve accessibility, responsiveness, i18n parity and both themes.

## 6. Non-Objectives

- Changing document upload transport, HTTP endpoints, validation constraints,
  or server behavior.
- Changing upload byte progress (the batch still reports indeterminate progress).
- Redesigning other document library areas or dialogs.
- Changing Nex UI public APIs (handled in IMP-0034).
- Adding browser/E2E or visual-regression infrastructure.

## 7. Requirements

- `DocumentUpload` consumes `FileUpload` from `@nex-ui/react` for every queued
  file inside a list/grid container with consistent token gap.
- Each item receives the file, localized file size via existing
  `formatFileSize(file.size, language, t)`, contextual localized remove label
  and callback, and `disabled` while the batch is uploading.
- Item state mapping: active batch upload uses status `uploading` with a
  localized progress label and status copy; per-file failures from the latest
  batch render status `error` with the translated error message; otherwise idle.
- Existing failure feedback remains accessible through the FileUpload error
  semantics (role alert); unexpected batch failures and rejected-file alerts stay
  separate.
- Batch actions keep cancel before primary upload, consistent with current
  behavior; upload button keeps loading label and pending guard.
- Remove custom `.document-upload-file` row styles; keep `.document-upload`
  layout and actions responsive with token-only spacing.
- Add localized contextual progress copy if required for accessible item
  progress labels, in both `en` and `pt-BR`.
- Update focused tests to cover structured items, size presentation, accessible
  removal name and failure state while keeping all existing upload tests green.

## 8. Acceptance Criteria

- Document upload shows structured file items with icon, name, size, status,
  aligned remove action, and error state instead of plain text rows.
- Existing upload, validation, cancellation, partial failure, retry and
  duplicate-selection behavior remains unchanged and tested.
- No raw spacing/typography/color values were added; Stylelint and governance
  checks pass.
- Locale parity checks pass; long names and narrow widths remain usable.
- Focused tests pass; pre-existing unrelated blockers are reported honestly.
- Plan/changelog updated with actual results and validation limitations.

## 9. Existing Implementation Analysis

- `DocumentUpload.tsx` owns selection state, validation filtering, queue
  identities, submit guard, cancel, and feedback. `DocumentUploadFileList`
  renders a ul of filename span plus text remove button; `DocumentUploadActions`
  renders Cancel then primary Upload; `DocumentUploadFeedback` renders
  success/cancel status, per-file failure paragraphs and unexpected errors.
- `use-document-library.ts` exposes `DocumentUploadFile` with queue `id` and
  browser `file`; batch failures retain the same `id` and `error`, and
  `remaining` retains unconfirmed files after cancellation.
- `DocumentError.tsx` maps normalized document request errors to localized
  error codes and logs unexpected errors.
- `presentation-formatters.ts` provides `formatFileSize(bytes, language, t)`.
- `styles.css` contains `.document-upload`, `.document-upload-selection`,
  `.document-upload-file`, `.document-upload-actions`, `.document-upload-failure`
  with token spacing.
- Tests: `DocumentUpload.test.tsx` covers failure retry, drop validation,
  maximum size, partial-success retry, cancellation retention, collection
  refresh after cancel, and cancel-before-primary order.
- Nex UI IMP-0034 refines `FileDropzone` and `FileUpload` presentation without
  changing props; vendor artifact must be refreshed after it completes.

## 10. Impact Analysis

Affected: `DocumentUpload.tsx`, `src/styles.css` upload classes, possibly
`DocumentError.tsx` for a reusable error-message resolver,
locale `secondary.json` en/pt-BR if adding contextual progress copy,
`DocumentUpload.test.tsx`, vendor artifact/lockfile, record/changelog. No
application ports, validation contracts, routes or business logic change.

## 11. Architecture and Design

- Keep `useDocumentUploadState` and batch mutation flow unchanged. Derive an
  error map from `library.upload.data.failures` by queue id and pass each item's
  state to `FileUpload`.
- Queue items remain in the existing array; render a list container with one
  `FileUpload` per item. Removal and submit/cancel behavior stay the same.
- `FileUpload` owns file icon, name/size/status hierarchy, progress, error row
  and trailing remove alignment. NexSignVault supplies localized strings and
  operation state only.
- Presentation-to-error resolution reuses the existing document error
  translation fallback instead of duplicating message logic.

## 12. Alternatives Considered

- Keeping the custom list and only restyling it was rejected; the shared
  component is the proper owner of upload-row presentation.
- Moving upload state or transport into Nex UI was rejected; `FileUpload`
  stays presentational.
- Adding per-file retry buttons was rejected to avoid changing existing batch
  recovery behavior and multiple competing actions.
- Using raw browser file names/sizes in rows was rejected; existing formatting
  and localization helpers remain authoritative.

## 13. Technical Decisions

- Queue wrapper becomes a list/grid of `FileUpload` items with token gap.
- Remove action label uses the existing localized `uploadRemove` plus file name
  for a contextual accessible name; the visible control is the shared icon
  button rendered by `FileUpload`.
- Size label uses `formatFileSize` from shared formatting.
- Progress uses the existing `uploadProgress` copy for visible status and a
  localized contextual progress label; indeterminate progress is preserved.
- Failure messages are translated through the document error resolver; they
  render inside the affected `FileUpload` item instead of separate paragraphs.
- Batch success/cancel/unexpected-error feedback and rejected-file alert stay in
  `DocumentUploadFeedback`/the upload section.

## 14. Implementation Strategy

1. Create this record and planned changelog entry; coordinate Nex UI IMP-0034;
   validate both records.
2. After Nex UI quality passes, repack the local artifact into
   `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz` and install offline.
3. Refactor `DocumentUpload` to render `FileUpload` items with localized
   metadata/state mapping; extract or reuse error-message resolution.
4. Update CSS, locales (if added), and focused tests.
5. Run focused tests, `pnpm lint:styles`, `pnpm design:check`,
   `pnpm agents:check`, `pnpm skills:check`, formatting and attempt
   `pnpm quality`; record results and blockers.
6. Update plan sections/changelog with actual outcomes.

## 15. Atomic Commit Plan

One NexSignVault commit covering upload presentation adoption, CSS/locales/tests,
vendor artifact/lockfile, record and changelog. Runtime Git mutation is
prohibited; leave changes unstaged and report the boundary.

## 16. Detailed Implementation

Planned; record verified outcomes after implementation.

## 17. Affected Files and Modules

- `src/modules/documents/presentation/DocumentUpload.tsx`
- `src/modules/documents/presentation/DocumentError.tsx` (if shared resolver is
  extracted)
- `src/styles.css`
- `src/locales/en/secondary.json`, `src/locales/pt-BR/secondary.json`
- `src/modules/documents/presentation/DocumentUpload.test.tsx`
- `vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`, `pnpm-lock.yaml`
- `docs/implementation-plan/0041-file-upload-experience-adoption.md`,
  `CHANGELOG.md`

## 18. Public API and Contract Changes

None. Upload ports, validation contracts and component props are unchanged.

## 19. Dependencies

Refreshes the existing local Nex UI vendor artifact; no new dependencies.

## 20. Data and State Changes

None; queue state and upload mutations keep their current shapes and lifetimes.

## 21. Security Considerations

Preserve existing validated-file constraints and error-code translation without
exposing server diagnostics; no new network behavior.

## 22. Performance Considerations

No runtime complexity change; rendering a shared component per queued file
matches the previous row count.

## 23. Accessibility Considerations

Preserve accessible dropzone label, remove action names, file item naming,
status/alert semantics, native progress semantics, disabled actions, keyboard
order and 44px targets.

## 24. Internationalization Considerations

All visible file metadata, status, progress, remove and error text stays in
locale resources; English and pt-BR parity is maintained. File size uses the
existing localized formatter.

## 25. Theme and UI/UX Considerations

Consumes Nex UI semantic tokens for upload item states and spacing; layout
wraps long names and narrow widths without overflow; transitions respect
reduced motion. No page layout changes outside the upload section.

## 26. Error Handling

Per-file failures remain visible on the affected item with alert semantics and
retain the retryable queue; unexpected batch failures and rejected files keep
their existing localized feedback. No fake success or progress is introduced.

## 27. Edge Cases

- Multiple files with duplicate names retain distinct queue identities.
- Long filenames wrap within the item without pushing remove actions away.
- Cancellation retains unconfirmed files in the queue with idle status.
- Selecting a new file resets prior upload outcome data and clears item errors.
- Maximum-size allowed files remain accepted; oversized and invalid files remain
  rejected with the existing alert.
- Narrow viewports keep actions reachable and wrap without overflow.

## 28. Unit Testing Strategy

Keep all existing `DocumentUpload.test.tsx` scenarios green and add focused
assertions for structured item presentation: file item accessible name, size
metadata, contextual remove accessible name, and failed-item error semantics.
Use existing test translation stub and mocks; no browser/E2E infrastructure.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

No API/workflow change; visible upload rows become structured shared items.
Consumers keep existing localization and ports. Vendor refresh is required for
the new presentation.

## 32. Rollback Strategy

Restore previous vendor artifact/lockfile and revert upload component/CSS/
locale/test/record/changelog changes; no data or API migration.

## 33. Risks and Mitigations

- Risk of breaking existing upload tests: keep queue ids, submit guard, cancel
  and remaining-file semantics unchanged; run focused suite.
- Risk of duplicate error feedback: render per-file errors only in items and
  keep unexpected/batch feedback separate.
- Risk of new locale key mismatch: update both en and pt-BR and run parity tests.
- Risk of pre-existing quality debt: report blockers honestly; do not weaken
  gates.

## 34. Known Limitations

No browser screenshots in this headless session; rendered icon alignment,
spacing, state transitions, light/dark contrast and narrow layout require
manual visual review. Full `pnpm quality` may remain blocked by pre-existing
unrelated lint/typecheck/test debt recorded in earlier tasks.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Upload presentation audit completed; record created;
  implementation not started.

## 37. Related Resources

- [Nex UI upload component record](../../../../nex-ui/docs/implementation-plan/0034-refined-file-upload-experience.md)
- [Density and whitespace](./0039-density-whitespace-balance.md)
- [Typography hierarchy](./0038-typography-hierarchy.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)

## 38. Final Outcome

Pending implementation.

## 39. Validation Plan

After Nex UI IMP-0034 passes `pnpm quality`, repack and reinstall the vendor
artifact, then run focused tests:
`pnpm exec vitest run src/modules/documents/presentation/DocumentUpload.test.tsx src/modules/documents/presentation/DocumentsPage.test.tsx src/i18n.test.ts`.
Run `pnpm lint:styles`, `pnpm design:check`, `pnpm agents:check`,
`pnpm skills:check`, `pnpm implementation:validate`, touched-file Prettier,
`pnpm typecheck`, and attempt `pnpm quality`. Confirm queued files render as
structured `FileUpload` items with localized size, contextual remove names and
failure states, and that existing upload/validation/cancel/retry tests pass.
Manually inspect document upload rows and dropzone in light/dark themes and
wide/narrow widths if browser inspection is available; otherwise record
`Visual gate: NOT VERIFIED — browser inspection unavailable` and list
uninspected states. Update sections 29/30 and changelog with actual results.
