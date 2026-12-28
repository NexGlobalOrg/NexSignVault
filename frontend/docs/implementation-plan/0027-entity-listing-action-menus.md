---
id: IMP-0027
title: "Entity listing action menus"
repository: nexsignvault/frontend
area: "ux"
type: "refactor"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations: ["nex-ui:IMP-0021", "nexsignvault/frontend:IMP-0026"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0027 — Entity listing action menus

## 1. Executive Summary

Adopt the new Nex UI `DropdownMenu` in entity listing cards and rows so
secondary actions move into a compact three-dot contextual menu. Contact
cards, template cards and document rows keep only genuinely primary actions
visible; rename, duplicate, archive/restore and delete actions move into the
menu with consistent icons, localized labels, destructive separation, keyboard
navigation and focus restoration. Business operations, permissions and
destructive confirmation flow remain unchanged.

## 2. Background and Context

Contact cards render Edit, Duplicate and Archive/Restore buttons. Template cards
render Edit, Publish/Use, Duplicate and Archive buttons. Document rows render
Preview, Rename, Duplicate and Delete buttons. These action groups add visual
clutter and vertical space, and pending feedback is tied to the individual
inline buttons.

## 3. Problem Statement

Entity listings expose too many individual action buttons inside each row or
card, creating visual clutter and unnecessary vertical space.

## 4. Motivation

A consistent contextual action menu reduces repetitive button groups, keeps
destructive actions clearly separated, preserves accessibility through a shared
Nex UI primitive, and avoids each feature inventing its own menu overlay.

## 5. Objectives

- Use Nex UI `DropdownMenu` for entity secondary actions.
- Keep only justified primary actions directly visible.
- Move Rename, Duplicate, Archive/Restore and Delete actions into menus.
- Use consistent icons and localized labels, including contextual trigger labels.
- Visually separate destructive actions and preserve confirmation dialogs.
- Preserve keyboard navigation, focus restoration, placement, stacking, motion
  and themes through the shared primitive.
- Preserve existing action behavior, pending guards and permissions.
- Update tests, documentation and skills.

## 6. Non-Objectives

- Redesigning listings, row contents or card density.
- Changing business operations, validation, permissions or HTTP contracts.
- Adding deletion for entities without an existing delete operation.
- Browser automation or visual-regression testing.

## 7. Requirements

- Use public `@nex-ui/react` exports only.
- Visible action labels must not include entity names; contextual accessible
  labels may.
- Destructive actions require the existing confirmation dialog.
- Pending actions announce their loading status and disable their own action.
- Trigger labels are localized and identify the entity context where helpful.
- Existing tests are updated to operate the contextual menu; behaviour across
  the application port remains identical.

## 8. Acceptance Criteria

- Contact, template and document listings no longer expose inline groups of
  secondary action buttons.
- Actions remain discoverable through the three-dot trigger and menu items.
- Opening a menu does not resize parent containers.
- Existing action calls, pending guards and permissions are unchanged.
- Destructive document deletion still requires confirmation.
- Keyboard navigation and focus restoration work through the shared menu.
- `make quality` and the frontend quality pipeline pass without suppression.

## 9. Existing Implementation Analysis

Inspected `ContactCard.tsx`, `template-page-parts.tsx`,
`TemplateLifecycleActions.tsx`, `DocumentRow.tsx`, `DocumentPreview.tsx`,
`DocumentRenameForm.tsx`, their tests, locale resources and the Nex UI overlay
primitives. Contact cards render three inline buttons, template cards four,
and document rows up to four controls. No contextual menu primitive existed
until Nex UI IMP-0021.

## 10. Impact Analysis

Affected: contact card actions, template card actions and dialogs' form action
context, document row actions and rename/delete focus flows, locale resources,
presentation tests, vendor Nex UI artifact, manifest and lockfile.

## 11. Architecture and Design

Each listing consumes the public `DropdownMenu` with a localized trigger label
that names the entity context. Only primary actions remain directly visible:
contact Edit, template Publish/Use, document Preview and the row download
control. Secondary actions become menu items with icons and localized labels;
document Delete uses the destructive variant, which the menu separates with a
divider. Menu item selection invokes the existing application action, closes
the menu and restores trigger focus. Destructive deletion still opens the
existing AlertDialog with the menu trigger as its return-focus reference.

## 12. Alternatives Considered

Building an application-local menu over Popover was rejected because Nex UI
owns generic overlay composition and the shared primitive centralizes keyboard,
focus, placement and stacking behavior. Keeping inline buttons for a few
secondary actions was rejected because the problem is the repeated action
groups themselves. Moving all actions into menus was rejected where a primary
task is genuinely justified (template Publish/Use, document Preview/Download).

## 13. Technical Decisions

- Contact card: Edit remains visible; Duplicate and Archive/Restore move to the menu.
- Template card: Publish/Use remains visible; Edit, Duplicate and Archive move to the menu.
- Document row: download action and Preview remain visible; Rename, Duplicate and Delete move to the menu.
- Menu items carry icons and localized labels; document item accessible labels
  keep their existing contextual names, with menu truncation kept intact by
  screen readers.
- Pending state disables the affected menu item and announces loading through
  the shared menu feedback; pending guards are unchanged.
- Rename focus restoration returns to the menu trigger after the inline editor
  closes; document deletion returns focus to the menu trigger through the
  AlertDialog return-focus reference.

## 14. Implementation Strategy

Complete and pack Nex UI IMP-0021 first. Then update consumer locale keys and
dropdown dependencies. Refactor contact, template and document action groups to
use DropdownMenu, update focused tests and focus flows, update documentation and
skills, and run quality gates.

## 15. Atomic Commit Plan

One consumer commit moving entity listing actions into the shared contextual
menu with tests, locale keys, documentation and the verified local artifact.

## 16. Detailed Implementation

Replace this section with verified outcomes as work proceeds.

## 17. Affected Files and Modules

- `src/modules/contacts/presentation/ContactCard.tsx` and tests.
- `src/modules/templates/presentation/template-page-parts.tsx`,
  `TemplateLifecycleActions.tsx` and tests.
- `src/modules/documents/presentation/DocumentRow.tsx` and tests.
- `src/locales/en/secondary.json`, `src/locales/pt-BR/secondary.json`.
- `vendor/gabrielalmeidaflores-nex-ui-0.11.0.tgz` or the next verified artifact,
  `package.json`, `pnpm-lock.yaml`.
- `docs/ux/GUIDELINES.md`, `docs/ux/ANTI_PATTERNS.md`,
  `.github/skills/frontend-accessibility/SKILL.md`, implementation record and changelog.

## 18. Public API and Contract Changes

None in NexSignVault. The UI consumes the public DropdownMenu API.

## 19. Dependencies

Adopts the local Nex UI artifact exporting `DropdownMenu`, menu icons and the
Popover menu role.

## 20. Data and State Changes

No persistence or shared state changes.

## 21. Security Considerations

Existing confirmation dialogs remain mandatory for deletion. Actions continue
through existing application ports and authorization rules. No new trust
boundary is introduced.

## 22. Performance Considerations

Menus mount content only while open. Listings render fewer persistent controls
per entity, reducing DOM size.

## 23. Accessibility Considerations

Triggers have localized contextual accessible names and menu popup state.
Menu items use role menuitem, support arrow, Home, End, Tab and Escape keys, and
return focus to the trigger on dismissal. Contextual accessible labels are
preserved for document actions. Pending labels remain announced as status.

## 24. Internationalization Considerations

New localized trigger labels are added to both English and Brazilian
Portuguese resources. Existing action labels remain unchanged and visible
labels exclude entity names.

## 25. Theme and UI/UX Considerations

Menu surfaces, items, separators and destructive styling use Nex UI semantic
tokens and inherit light, dark and system themes. Placement and motion reuse
the Popover adapter; menus portal to escape clipping and do not resize parent
containers.

## 26. Error Handling

Existing action errors and feedback remain unchanged. Menu selection closes the
menu and does not swallow action callbacks. Destructive failure keeps the
confirmation dialog open through the existing AlertDialog contract.

## 27. Edge Cases

Menus inside cards, table-cell wrappers, dialogs and scrolling containers are
portalled through the shared Popover. Pending actions disable only the affected
menu item. Rename and deletion focus restoration return to the menu trigger
after the inline editor or confirmation closes.

## 28. Unit Testing Strategy

Update contact, template and document presentation tests to open the
contextual menu before selecting actions. Assert localized trigger labels,
menu item roles and labels, destructive separation, pending status
announcements, confirmation behavior, and focus restoration for rename and
deletion.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Presentation-level change only. Application ports, contracts, permissions and
persisted data remain unchanged. Accessible names for formerly inline document
actions are preserved on menu items.

## 32. Rollback Strategy

Revert the consumer commit and restore the previous vendor artifact manifest.

## 33. Risks and Mitigations

Risk of test regressions from new menu interaction is mitigated by focused
update and review. Risk of focus loss after rename or dialog confirmation is
mitigated by returning focus to the menu trigger. Risk of vendor mismatch is
mitigated by packing and installing the verified Nex UI artifact from the
frozen lockfile.

## 34. Known Limitations

Envelope table rows currently expose a single visible view action and are not
converted. Rendered visual spacing and menu geometry remain manual-review
concerns because browser automation is prohibited.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; implementation not started.

## 37. Related Resources

- [Nex UI DropdownMenu implementation](../../../../nex-ui/docs/implementation-plan/0021-dropdown-menu-component.md)
- [Nex UI design governance](../../../../nex-ui/docs/design/README.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Frontend architecture skill](../../../.github/skills/frontend-architecture/SKILL.md)
- [Contact module instructions](../../src/modules/contacts/AGENTS.md)
- [Template module instructions](../../src/modules/templates/AGENTS.md)
- [Document module instructions](../../src/modules/documents/AGENTS.md)

## 38. Final Outcome

Pending implementation.
