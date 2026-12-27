---
id: IMP-0025
title: "Template description text area"
repository: nexsignvault/frontend
area: "templates"
type: "feature"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations: ["nex-ui:IMP-0019", "nexsignvault/frontend:IMP-0018"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0025 — Template description text area

## 1. Executive Summary

Integrate the new public Nex UI `TextArea` into the NexSignVault template
description field so long descriptions are comfortable to edit. The frontend
adopts the verified local Nex UI package artifact that exports `TextArea` and
relies on the existing native-control policy, which already rejects direct
textarea markup in application code.

## 2. Background and Context

The template create and edit forms render name and description in a shared
`TemplateForm`. Both fields use `TextInput`, a single-line control. The
template domain validation allows descriptions up to 2,000 characters. Nex UI
now provides a public `TextArea` component with labels, descriptions, error
messages, row bounds, automatic height, and a localized character counter.

## 3. Problem Statement

Description fields currently use single-line text inputs, providing an
inadequate experience for entering longer content.

## 4. Motivation

Template descriptions can be long, multi-sentence text. A multiline control
with automatic height and a character counter makes editing comfortable and
aligns with the domain limit, while reusing the design system avoids a
one-off textarea implementation in application code.

## 5. Objectives

- Use the public Nex UI `TextArea` for the template description field in both
  create and edit forms.
- Keep the localized label, apply the domain maximum length, and show a
  localized character counter.
- Adopt the unpublished Nex UI package artifact through the existing vendor
  tarball workflow without publishing either repository.
- Confirm application code cannot introduce independent textarea primitives.
- Preserve existing template behaviour, tests, and accessibility.

## 6. Non-Objectives

- Redesigning the template page or other template fields.
- Changing the template contract, validation, or mock backend behaviour.
- Modifying unrelated form components or adding rich-text editing.
- Publishing packages, committing, or pushing changes.

## 7. Requirements

- Use only public `@nex-ui/react` exports; no sibling source or deep paths.
- Keep labels, character-counter copy, and errors localized in both locales.
- Preserve the domain maximum description length from validation.
- Keep existing form state, pending guards, and failure retention unchanged.
- Add focused unit tests for the multiline integration.
- Update documentation and traceability records.

## 8. Acceptance Criteria

- Template create and edit description fields are multiline TextArea controls.
- The description control exposes its localized label, character limit, and
  localized counter and remains usable in both locales.
- Existing template tests pass with the updated control, including pending
  guard and error-retention scenarios.
- The consumer adopts the verified Nex UI tarball and installs from the frozen
  lockfile.
- `make quality` and the frontend quality pipeline pass without suppression.

## 9. Existing Implementation Analysis

`src/modules/templates/presentation/template-page-parts.tsx` renders the shared
`TemplateForm` used by the create dialog and per-card editor. The description
field is a `TextInput` wrapped in the shared `workspace-form-field` label.
`packages/validation/src/templates/template-schemas.ts` defines
`templateConstraints.maximumDescriptionLength` as 2,000. The application ESLint
rule `nexsignvault/no-unauthorized-native-controls` already includes textarea
in its prohibited native controls.

## 10. Impact Analysis

Affected: `template-page-parts.tsx`, the locale resources for the counter copy,
template presentation tests, the frontend vendor tarball, `package.json`, and
`pnpm-lock.yaml`. No API, contract, mock-backend, or routing changes.

## 11. Architecture and Design

The template form passes the existing label, the domain maximum length, a
localized counter formatter, and a minimum/maximum row range to the public
`TextArea`. The component owns label association, accessible descriptions,
row bounds, and automatic height while the form retains value state and
submission behaviour.

## 12. Alternatives Considered

Keeping `TextInput` was rejected because the problem is precisely the lack of
multiline editing. Implementing a local textarea was rejected because Nex UI
owns generic controls and the native-control rule forbids native textarea
markup in application code. Raising the input height through CSS was rejected
because native text inputs cannot wrap lines.

## 13. Technical Decisions

Use the verified Nex UI local tarball workflow: bump the Nex UI package
version, pack the built artifact into `frontend/vendor/`, update the consumer
manifest and lockfile, and verify the consumer from the frozen lockfile. The
character limit reuses `templateConstraints.maximumDescriptionLength` and the
counter formatter uses a new localized resource key.

## 14. Implementation Strategy

Implement and validate the Nex UI TextArea first. Then bump, build, and pack
Nex UI into the vendor directory, update the consumer dependency and lockfile,
replace the template description field, add the locale key, update tests, and
run the quality pipeline.

## 15. Atomic Commit Plan

One coherent integration commit adopting the verified Nex UI artifact and
switching the template description field to TextArea, with tests and
traceability records.

## 16. Detailed Implementation

Replace this section with verified outcomes as work proceeds.

## 17. Affected Files and Modules

- `src/modules/templates/presentation/template-page-parts.tsx` — description
  control.
- `src/locales/en/secondary.json`, `src/locales/pt-BR/secondary.json` —
  localized counter copy.
- `src/modules/templates/presentation/TemplatesPage.test.tsx` — updated and
  added focused multiline scenarios.
- `vendor/gabrielalmeidaflores-nex-ui-0.10.0.tgz` — verified local artifact.
- `package.json`, `pnpm-lock.yaml` — consumer dependency adoption.
- `docs/implementation-plan/0025-template-description-text-area.md`,
  `CHANGELOG.md` — traceability.

## 18. Public API and Contract Changes

None in NexSignVault. The description field continues to submit the same string
through the existing template port.

## 19. Dependencies

Replaces the local `@nex-ui/react` tarball with the new verified Nex UI build.
No other dependency changes.

## 20. Data and State Changes

None. Description strings remain validated against the existing maximum length.

## 21. Security Considerations

No trust boundary changes. The description remains rendered as text, and the
new control uses native semantics without browser validation prompts.

## 22. Performance Considerations

Automatic height measurement runs only for the description control when its
value or row bounds change.

## 23. Accessibility Considerations

The TextArea label is associated natively, the character counter is associated
through `aria-describedby`, the domain limit is enforced natively, and the
control remains reachable and editable with keyboard and screen readers.

## 24. Internationalization Considerations

The label continues to use `secondary:templates.descriptionLabel`. A new
`descriptionCharacterCount` key is added to both English and Brazilian
Portuguese resources and receives the current count and maximum.

## 25. Theme and UI/UX Considerations

The description field gains multiline editing, automatic height within row
bounds, and a character counter consistent with the shared input surface. All
colors, spacing, and focus styling come from Nex UI semantic tokens.

## 26. Error Handling

Existing template creation/update error handling and retention of entered
values remain unchanged. Native maxLength prevents exceeding the domain limit
through user input.

## 27. Edge Cases

Empty descriptions remain valid. Long descriptions grow up to the maximum row
bound and then scroll inside the control. Pending actions continue to disable
the control. The counter remains readable at narrow widths.

## 28. Unit Testing Strategy

Add focused presentation tests asserting the description control is a
textarea, updates the submitted description, exposes its localized label and
counter, and still respects pending and error-retention behaviour. Keep
existing template tests passing.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

The DOM element changes from an input to a textarea; accessible label
queries and form submission semantics remain compatible.

## 32. Rollback Strategy

Revert the integration commit and restore the previous vendor artifact and
manifest entry.

## 33. Risks and Mitigations

Risk of locale key drift is mitigated by the typed resource contract and the
resource parity checks. Risk of package artifact mismatch is mitigated by
verifying the consumer from the frozen lockfile and checking the packed file
list through the Nex UI quality pipeline.

## 34. Known Limitations

Visual inspection of the rendered control remains manual because browser
automation is prohibited. Template description display in the card remains
plain text.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; implementation not started.

## 37. Related Resources

- [Nex UI TextArea implementation](../../../../nex-ui/docs/implementation-plan/0019-text-area-component.md)
- [Nex UI design governance](../../../../nex-ui/docs/design/README.md)
- [Template module instructions](../../src/modules/templates/AGENTS.md)
- [Architectural contracts](../architecture/ARCHITECTURAL_CONTRACTS.md)
- [UX guidelines](../ux/GUIDELINES.md)

## 38. Final Outcome

Pending implementation.
