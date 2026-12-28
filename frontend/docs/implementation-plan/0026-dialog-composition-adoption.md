---
id: IMP-0026
title: "Dialog composition adoption"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations: ["nex-ui:IMP-0020", "nexsignvault/frontend:IMP-0024"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0026 — Dialog composition adoption

## 1. Executive Summary

Adopt the standardized Nex UI Dialog composition in NexSignVault's shared
dialogs. Dialog headers, bodies and footers come from the public Dialog/AlertDialog
API; form actions use the shared footer with cancel subordinate and the primary
action at the trailing edge; and dialogs provide an accessible close action
where appropriate. No business logic or editing workflow changes.

## 2. Background and Context

Contact creation and template creation render Nex UI `Dialog` with form fields
and ad hoc action rows inside the children slot. Document deletion uses
`AlertDialog`, which currently places its buttons in its children. Dialog
actions therefore sit in different visual positions, scroll with the body, and
are ordered inconsistently (primary before cancel in some forms).

## 3. Problem Statement

Current dialogs lack consistent professional composition, spacing, and action
hierarchy.

## 4. Motivation

Using the shared header, body and footer regions gives predictable action
placement, keeps actions reachable with long content, and stops application
pages from creating independent dialog layouts for standard dialogs.

## 5. Objectives

- Move the affected NexSignVault dialog actions into the shared Dialog footer.
- Order cancel before the primary confirmation action so the primary action
  trails in left-to-right layouts.
- Use Dialog header regions instead of custom dialog headers.
- Provide the shared accessible close action where appropriate.
- Preserve existing labels, tests, pending guards, focus and validation behavior.
- Keep the change limited to presentation composition.

## 6. Non-Objectives

- Changing form validation, submission rules, ports, contracts or persistence.
- Redesigning the envelope create workflow or detail drawer.
- Introducing a new dialog primitive inside NexSignVault.
- Browser automation or visual-regression testing.

## 7. Requirements

- Consume only public `@nex-ui/react` exports.
- Keep all existing accessible labels and localized strings.
- Keep pending guards and dismissal restrictions intact.
- Do not duplicate dialog layout CSS in NexSignVault.
- Add focused unit coverage for the changed dialog structure and action order.
- Adopt the verified Nex UI local package artifact that exports the refined
  Dialog component.

## 8. Acceptance Criteria

- Contact creation and template creation dialogs use shared Dialog regions.
- Footer actions render cancel first and primary confirmation trailing.
- Document delete confirmation uses the shared AlertDialog footer.
- Existing dialog tests pass with updated structure assertions.
- Dialogs remain usable on small screens and with long content through the
  shared Nex UI behavior.
- `make quality` and the frontend quality pipeline pass without suppression.

## 9. Existing Implementation Analysis

- `src/modules/contacts/presentation/ContactCreate.tsx` puts a form with
  primary-then-ghost action buttons inside the Dialog children.
- `src/modules/templates/presentation/template-page-parts.tsx` renders
  `TemplateForm` with `TemplateFormActions` (primary then ghost) inside the
  form in the Dialog children.
- `src/modules/documents/presentation/DocumentDeleteConfirmation.tsx` uses
  `AlertDialog`, whose shared component owns confirmation actions.
- `src/modules/envelopes/presentation/components/CreateEnvelopeModalLayout.tsx`
  is a feature-specific dialog with distinct form-dismissal and exit motion
  behavior; it is not a standard metadata dialog and is not part of this
  presentation-only composition change.

## 10. Impact Analysis

Affected: contact creation dialog, template creation dialog, document deletion
confirmation via AlertDialog, their tests, the vendor Nex UI artifact,
manifest and lockfile. No API, contract or mock-backend changes.

## 11. Architecture and Design

Forms remain inside the Dialog children (body region). Their submit controls
move into the Dialog footer and reference the body form through the native
`form` attribute. Cancel buttons precede primary actions in footer order. The
contact dialog passes a caller-localized close label; the template dialog does
the same. Existing form state, pending guards and callbacks are unchanged.

## 12. Alternatives Considered

Keeping inline action rows was rejected because it keeps dialog layouts
inconsistent. Duplicating footer CSS in the application was rejected because
Nex UI owns the shared composition. Moving form states into new containers was
rejected to limit changes to presentation markup.

## 13. Technical Decisions

- Use Dialog `footer`, `size` defaults and optional `closeLabel`.
- Use native `form` attribute wiring for footer submit buttons.
- Keep cancel visually subordinate (ghost or secondary) and trailing primary.
- Replace `TemplateForm` dialog usage with a shared presentational refactor
  only where required to expose actions to the footer; card editing behavior
  remains unchanged.

## 14. Implementation Strategy

Complete the Nex UI Dialog change first and pack the verified artifact. Then
update the consumer manifest/lockfile, restructure contact and template dialog
markup, add or update focused tests, update documentation, and run the quality
pipeline.

## 15. Atomic Commit Plan

One coherent consumer commit adopting the verified Nex UI artifact and moving
dialog actions into shared footer regions with tests.

## 16. Detailed Implementation

Replace this section with verified outcomes as work proceeds.

## 17. Affected Files and Modules

- `src/modules/contacts/presentation/ContactCreate.tsx`, tests.
- `src/modules/templates/presentation/template-page-parts.tsx`,
  `TemplateFormActions.tsx`, tests.
- `src/modules/documents/presentation/DocumentDeleteConfirmation.tsx` (verifies
  shared AlertDialog footer behavior).
- `vendor/gabrielalmeidaflores-nex-ui-0.10.0.tgz` or the next verified local
  artifact, `package.json`, `pnpm-lock.yaml`.
- Implementation record and `CHANGELOG.md`.

## 18. Public API and Contract Changes

None in NexSignVault. Dialog props are consumed from the public Nex UI API.

## 19. Dependencies

Adopts the nailed local Nex UI artifact exporting the refined Dialog API.

## 20. Data and State Changes

None.

## 21. Security Considerations

No trust boundary changes. Dialog dismissal behavior remains consumer-owned
through existing open-change callbacks and pending guards.

## 22. Performance Considerations

No measurable change.

## 23. Accessibility Considerations

Dialog names and descriptions continue through Dialog title/description.
Footer buttons retain localized names. Cancel precedes primary in DOM order.
Close action uses the caller-localized label. Focus trapping and restoration
remain in the shared Dialog and existing dialog focus hook.

## 24. Internationalization Considerations

Existing translation keys remain. Where a close label is needed, reuse
`common:actions.close` and the existing locale resources.

## 25. Theme and UI/UX Considerations

Dialog header, body and footer regions and spacing come from Nex UI tokens.
Consistent title/description typography and action alignment are applied across
the affected dialogs. Width and viewport behavior follow the shared Dialog.

## 26. Error Handling

Existing form validation, failure retention and pending feedback remain
unchanged. Form-level server errors stay in the body.

## 27. Edge Cases

Footer buttons outside the form still submit through the native form
attribute. Long bodies scroll inside the Dialog body while footer actions stay
visible. Narrow viewports use the shared responsive width constraints.

## 28. Unit Testing Strategy

Assert that contact and template dialogs expose the shared footer action order
and that action clicks still invoke existing callbacks. Verify document delete
confirmation still presents cancel and destructive confirm in the shared
footer. Cover the form-attribute submission path.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

No API migration. Existing labels and accessible names remain; dialog DOM
layout changes to shared header/body/footer regions.

## 32. Rollback Strategy

Revert the consumer commit and restore the previous local artifact manifest.

## 33. Risks and Mitigations

Risk of breaking form submission with footer buttons is mitigated by using the
native form attribute and focused tests. Risk of focus/initial-focus changes is
mitigated by preserving initial focus on the first form field. Risk of vendor
mismatch is mitigated by verifying the packed Nex UI artifact and installing
from the frozen lockfile.

## 34. Known Limitations

The envelope creation dialog and envelope detail drawer remain feature-specific
overlays with their own interaction models; they are not converted in this
presentation-only change. Visual inspection of dialogs remains manual.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; implementation not started.

## 37. Related Resources

- [Nex UI Dialog composition standard](../../../../nex-ui/docs/implementation-plan/0020-dialog-composition-standard.md)
- [Nex UI design governance](../../../../nex-ui/docs/design/README.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Frontend architecture skill](../../../.github/skills/frontend-architecture/SKILL.md)
- [Template module instructions](../../src/modules/templates/AGENTS.md)

## 38. Final Outcome

Pending implementation.
