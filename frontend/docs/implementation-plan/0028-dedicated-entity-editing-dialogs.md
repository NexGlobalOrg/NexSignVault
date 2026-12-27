---
id: IMP-0028
title: "Dedicated entity editing dialogs"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations:
  ["nexsignvault/frontend:IMP-0026", "nexsignvault/frontend:IMP-0027"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0028 — Dedicated entity editing dialogs

## 1. Executive Summary

Remove inline editing of persisted entities from listing cards and rows. Contact
cards, template cards and document rows will no longer swap into edit forms.
Their Edit or Rename actions open dedicated Nex UI dialogs populated with the
current entity data, with explicit Save and Cancel actions, validation feedback
inside the form, pending feedback, duplicate-submission protection, and
unsaved-change protection. Existing business operations, permissions and ports
remain unchanged.

## 2. Background and Context

Contact cards replace their content with an inline ContactEditor.
Template cards replace their actions with an inline TemplateForm. Document rows
replace their action area with an inline DocumentRenameForm. These editors sit
inside listing cards and rows and rely on local listing state for their
lifecycle. Nex UI now provides the shared Dialog header/body/footer composition
and form inputs.

## 3. Problem Statement

Persisted business entities must not be edited directly inside listing rows,
cards, or other read-only presentation containers.

## 4. Motivation

Dedicated editing surfaces keep listings stable, give editing a focused and
accessible context, make Save/Cancel and unsaved-change protection explicit,
and align with the shared Dialog composition rather than embedding forms in
collection presentation.

## 5. Objectives

- Replace all inline persisted-entity editing with dedicated dialogs.
- Populate each dialog from the current entity data.
- Provide explicit Save and Cancel actions in the dialog footer.
- Prevent accidental loss of unsaved changes.
- Display validation errors inside the editing form.
- Keep the dialog open when validation or a request fails.
- Show pending save state and prevent duplicate submissions.
- Refresh affected collections after successful updates.
- Preserve existing permissions, ports and business rules.
- Reuse Nex UI Dialog, Button and TextInput components.
- Explicitly prohibit inline editing of persisted entities in existing skills
  and UX guidance.

## 6. Non-Objectives

- Redesigning listing cards, rows or collection layouts.
- Changing contact, template or document contracts, validation limits,
  permissions or HTTP behaviour.
- Introducing a new form library or a generic editing abstraction.
- Changing create dialogs except where shared form field validation is reused.
- Browser automation or visual-regression testing.

## 7. Requirements

- Edit/Rename opens a dedicated Dialog focused on that entity.
- Entity fields are initialized from the current record every time the dialog
  opens.
- Save and Cancel are rendered in the shared Dialog footer; cancel precedes
  the primary save action.
- Dirty forms disable backdrop, Escape and header-close dismissal so changes
  cannot be lost accidentally; explicit Cancel discards and Save persists.
- Validation errors are associated with their fields and announced.
- Failed requests leave the dialog open with entered values intact.
- Saving disables duplicate submission and announces pending progress.
- Successful saves close the dialog and refresh the collection through the
  existing mutation flow.
- Existing per-entity permissions and conditional actions stay unchanged.
- Skills and UX guidance explicitly forbid inline editing of persisted
  business entities.

## 8. Acceptance Criteria

- Clicking Edit or Rename opens a dedicated editing dialog, not an inline form.
- No persisted business entity is edited directly inside a listing row or card.
- Cancelling an edit does not persist changes.
- Validation errors render inside the editing form and keep the dialog open.
- Save shows loading, blocks duplicate submission, keeps the dialog open on
  failure, and refreshes content after success.
- Editing workflows remain keyboard accessible and responsive.
- Contact, template and document tests cover the dialog flows.
- `make quality` and the frontend quality pipeline pass without suppression.

## 9. Existing Implementation Analysis

- `ContactGrid` shares `useContactEdit`; `ContactCard` renders `ContactEditor`
  inline when `editingId` matches and hides lifecycle actions while editing.
- `TemplateCard` owns `isEditing`; `TemplateCardActions` renders `TemplateForm`
  inline in place of actions.
- `DocumentRow` owns `isRenaming`; its actions area renders
  `DocumentRenameForm` inline and hides preview/actions.
- Document rename validation already shows an inline error; contacts had no
  client-side field feedback; template name validity disabled submission.

## 10. Impact Analysis

Affected modules: contacts presentation (ContactCard, ContactGrid,
use-contact-edit, new ContactEditDialog, tests), templates presentation
(template-page-parts, TemplateLifecycleActions callers, tests), documents
presentation (DocumentRow, renamed DocumentRenameDialog, tests), locale
resources, UX guidance and skills. No API contracts, mock backend or application
ports change.

## 11. Architecture and Design

Contact editing remains state-owned by one `useContactEdit` instance shared by
the grid; the grid renders one `ContactEditDialog` populated from the selected
contact. Template editing uses one `TemplateEditDialog` rendered by the card
when its Edit menu item is chosen; it reuses `useTemplateFormValues`,
`TemplateFormFields` and `TemplateFormActions`. Document rename uses
`DocumentRenameDialog` (renamed from the inline form component) rendered by the
row with the shared Dialog; the row menu trigger remains the return-focus
reference. Each dialog derives its dirty state from current values versus the
entity values and gates backdrop/Escape/close dismissal while dirty or pending.

## 12. Alternatives Considered

Keeping inline editing was rejected by the requirement. A single generic
"EntityEditDialog" abstraction was rejected because each entity has different
fields, validation and mutation ownership; dedicated per-feature dialogs reuse
the existing hooks and Nex UI primitives without redundant abstractions. A
dedicated route per small edit was rejected as unnecessary for three compact
forms; dialogs remain the appropriate focused interaction.

## 13. Technical Decisions

- Dialog footer holds Cancel and Savings controls wired through the native form
  attribute to a form in the dialog body.
- Unsaved changes disable backdrop/Escape dismissal and the header close action;
  Cancel remains available as an explicit discard and Save as explicit commit.
- Contact client validation reuses the contacts validation schema constraints;
  template name validation reuses the existing form guard and adds an in-form
  error; document rename keeps its existing validation schema and error.
- Contact edit dialog displays a localized form-level error when the mutation
  reports failure; template edit dialog does the same; document rename error
  remains visible while the dialog stays open.
- Existing pending hooks, mutation paths and collection refresh behavior are
  preserved.

## 14. Implementation Strategy

Create this record and changelog entry. Implement `ContactEditDialog`, remove
the inline ContactEditor, and move dialog ownership to ContactGrid. Replace
inline TemplateForm usage with `TemplateEditDialog` and remove the unused
inline TemplateForm. Convert `DocumentRenameForm` into `DocumentRenameDialog`
and update DocumentRow to always show its normal actions. Update locales, tests,
docs and skills, then run focused tests and quality gates.

## 15. Atomic Commit Plan

One coherent presentation refactor commit covering the three editing dialogs,
tests, locale copy, UX/skill prohibitions and traceability.

## 16. Detailed Implementation

Replace this section with verified outcomes as work proceeds.

## 17. Affected Files and Modules

- `src/modules/contacts/presentation/ContactCard.tsx`,
  `ContactGrid.tsx`, `use-contact-edit.ts`, new `ContactEditDialog.tsx`, tests.
- `src/modules/templates/presentation/template-page-parts.tsx`,
  `TemplateFormActions.tsx`, tests.
- `src/modules/documents/presentation/DocumentRow.tsx`,
  `DocumentRenameDialog.tsx` (replacing inline `DocumentRenameForm.tsx`), tests.
- `src/locales/en/secondary.json`, `src/locales/pt-BR/secondary.json`.
- `docs/ux/GUIDELINES.md`, `docs/ux/PAGE_ARCHETYPES.md`,
  `docs/ux/ANTI_PATTERNS.md`, `.github/skills/frontend-architecture/SKILL.md`,
  `.github/skills/frontend-accessibility/SKILL.md`,
  `.github/skills/frontend-development/SKILL.md`.
- Implementation record and `CHANGELOG.md`.

## 18. Public API and Contract Changes

None. Existing application ports and contracts remain unchanged.

## 19. Dependencies

No new dependencies; existing Nex UI Dialog and form controls are reused.

## 20. Data and State Changes

No persistence changes. Editing dialog state remains presentation-local;
collections refresh through existing mutation flows.

## 21. Security Considerations

No trust boundary changes. Existing permissions and server validation remain in
force. Dialog contents remain ordinary text inputs.

## 22. Performance Considerations

No material change. Dialog bodies mount only while open or exiting; listings
render fewer nested form controls.

## 23. Accessibility Considerations

Dialog title/description name each editing surface. Inputs receive labels and
associated validation messages. Save and Cancel stay in the shared footer.
Focus enters the first form field and returns to the invoking action after
dismissal. Dirty-state dismissal gating prevents accidental loss while explicit
Cancel remains available.

## 24. Internationalization Considerations

New localized dialog titles, descriptions, validation messages and save error
copy are added in English and Brazilian Portuguese. Existing labels and action
names are preserved.

## 25. Theme and UI/UX Considerations

Dialogs use the shared Nex UI composition, tokens, responsive sizing, motion
and theme scoping. Listing cards and rows no longer change height or layout when
editing begins.

## 26. Error Handling

Field validation keeps the dialog open and marks the affected inputs. A failed
mutation leaves entered values and the dialog intact while existing collection
error feedback is preserved. Cancel discards edits without calling the port.

## 27. Edge Cases

Reopening an edit dialog resets values from the current entity record. Dirty
forms cannot be dismissed by backdrop, Escape or close action. Pending saves
disable actions and prevent repeated submits. Cancelling document rename resets
mutation error state and restores focus to the menu trigger.

## 28. Unit Testing Strategy

Update contact, template and document presentation tests to open Edit or Rename
from the contextual menu, verify dialog field population, cancel without
persisting, validation feedback, failed save retention, pending duplicate
protection and successful refresh. Keep existing collection and failure tests
passing.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Presentation-level change only. Application ports, validation rules,
permissions, stored data and mutation behavior remain compatible.

## 32. Rollback Strategy

Revert the refactor commit; no data migration is required.

## 33. Risks and Mitigations

Risk of focus loss during dialog transitions is mitigated by Dialog
initialFocusRef/returnFocusRef and explicit focus tests. Risk of losing unsaved
edits is mitigated by dirty-state dismissal gating and explicit Cancel. Risk
of duplicated submissions is mitigated by existing pending guards and tests.

## 34. Known Limitations

Visual inspection of dialog layouts and responsive behavior remains manual
because browser automation is prohibited. A dedicated editable route is not
introduced for these small forms.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; implementation not started.

## 37. Related Resources

- [Dialog composition standard](../../../../nex-ui/docs/implementation-plan/0020-dialog-composition-standard.md)
- [Entity listing action menus](./0027-entity-listing-action-menus.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Frontend architecture skill](../../../.github/skills/frontend-architecture/SKILL.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)
- [Contact module instructions](../../src/modules/contacts/AGENTS.md)
- [Template module instructions](../../src/modules/templates/AGENTS.md)
- [Document module instructions](../../src/modules/documents/AGENTS.md)

## 38. Final Outcome

Pending implementation.
