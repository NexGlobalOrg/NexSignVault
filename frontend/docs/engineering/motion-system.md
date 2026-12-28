# Motion system

NexSignVault consumes motion tokens and primitives from the unpublished local
`@nex-ui/react` package. The package owns generic presence and preference
behavior; the frontend owns localized product state and chooses which
application interactions use those primitives. Keep this guidance aligned
with the [Nex UI motion contract](../../../../nex-ui/docs/design/motion-system.md).

## Implementation rules

- Wrap the application in `MotionProvider mode="system"` and use
  `useMotionPreference` only when product behavior must branch on the resolved
  preference. Prefer CSS token overrides for ordinary transitions.
- Use `MotionPresence` for conditional surfaces that must finish an exit:
  toasts, dialogs, side panels, and anchored menus. Keep controlled overlays
  mounted until `onExitComplete`; make the exit reversible if visibility
  returns before completion.
- Use `accessibleWhileExiting` and `blockInteractionsOnExit` together for a
  modal layer whose semantics and backdrop must persist until exit. Non-modal
  surfaces should become inert and hidden to assistive technology immediately.
- Use `--nex-motion-*` tokens for hover, focus, selection, sidebar, card, and
  row state transitions. Do not add a competing timing scale or global
  `transition: all` rule.
- Keep reduced-motion behavior meaningful: remove travel and long-running
  animation while preserving state changes, status announcements, keyboard
  behavior, and focus restoration.
- Never delay API completion, form reset, navigation, or business state to
  wait for a visual transition. `onExitComplete` is presentation cleanup only.
- Do not add an animation package, E2E framework, or browser automation for
  motion. Use existing unit/component tests and manual inspection when
  available.

## Surfaces in this application

The current integration and its evidence are tracked in the
this document's [motion integration checklist and surface matrix](./motion-system.md#motion-integration-checklist-and-surface-matrix).
Update that record whenever a surface is added, removed, or verified. Keep
implementation, automated evidence, and visual inspection as separate status
fields; do not infer a visual pass from source or tests.

## Validation

From `frontend/`, run the focused changed-component tests, `pnpm typecheck`,
`pnpm lint`, `pnpm test`, and `pnpm build`. Validate the local Nex UI package
using its own typecheck, lint, style lint, coverage, build, and isolated
consumer checks. Do not publish, commit, or push a package as part of this
workflow.

## Motion integration checklist and surface matrix

This record separates implementation from evidence. `IMPLEMENTED` means source
contains the behavior; `UNIT_VERIFIED` and `BUILD_VERIFIED` are limited to the
named checks. `NOT_VERIFIED` is intentional and must not be read as a pass. Manual visual
inspection is recorded below for the explicitly listed viewports and states.

## Durable checklist

- [x] Define shared semantic motion tokens and reduced-motion overrides in
      Nex UI.
- [x] Expose `MotionProvider`, `useMotionPreference`, and `MotionPresence`
      through the public package entry point.
- [x] Keep `Popover` and `CommandSearch` surfaces mounted through controlled
      exits without replacing Floating UI's positioning transform.
- [x] Use the shared preference provider and presence API in NexSignVault
      modals, toast, and anchored menus.
- [x] Preserve business-operation completion independently from visual exits.
- [x] Set and pass the Nex UI aggregate coverage floor of 90% statements, 90%
      lines, 90% functions, and 85% branches.
- [x] Inspect the Nex UI gallery and NexSignVault at desktop and mobile
      widths, in light and dark themes, with standard and reduced motion.
- [x] Record any visual defects found during manual inspection and verify
      their fixes.

## Surface matrix

| Surface                                                   | Motion behavior implemented                                                                              | Reduced/accessibility behavior                                                                          | Automated evidence                                                                                                                  | Visual evidence                                                                                                |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Nex UI `MotionProvider` and `MotionPresence`              | Semantic entry/exit presets, reversible state, event completion and computed-duration fallback           | System preference subscription; exiting content inert/hidden by default; blocking modal opt-in          | `UNIT_VERIFIED`: provider and presence tests; aggregate coverage 91.36% statements, 91.24% lines, 94.59% functions, 85.89% branches | Provider preference mirroring is visually verified; `MotionPresence` transition details were not inspected     |
| Nex UI `Popover` and `CommandSearch`                      | Controlled surface entry/exit follows resolved placement; repositioning preserves the floating transform | Escape/focus behavior and inert exiting surface remain tested                                           | `UNIT_VERIFIED`: fallback, auto placement, available-size, dismissal, and search component tests                                    | Popover verified at all corners, 1024x768 and 320x320; `CommandSearch` was not visually inspected              |
| Buttons, inputs, and navigation state                     | Existing hover/focus/selected transitions consume semantic duration and easing tokens                    | Native control and focus semantics retained; root reduced-motion overrides apply                        | `IMPLEMENTED`; no motion-specific interaction test                                                                                  | `NOT_VERIFIED`                                                                                                 |
| Dashboard metric cards and envelope table rows            | Hover elevation/translation and row-state transitions use shared tokens                                  | Reduced-motion tokens remove long travel                                                                | `IMPLEMENTED`; existing page/table tests do not assert animation timing                                                             | `NOT_VERIFIED`                                                                                                 |
| Sidebar and anchored profile/workspace/notification menus | Sidebar transition plus placement-aware controlled exits; external menu closure preserves the surface    | Popover remains non-modal; trigger focus is restored; exit becomes inert                                | `UNIT_VERIFIED`: Nex UI placement tests and NexSignVault frontend suite                                                             | Profile menu fits at 1024x768 and 320x320 in light/dark and standard/reduced states; other menus not inspected |
| Create-envelope modal and envelope detail panel           | Presence controls modal and detail-panel exits                                                           | Blocking backdrop and dialog semantics remain during exit; detail modal retains focus handling          | `UNIT_VERIFIED`: create modal, envelope page, and shared motion tests                                                               | `NOT_VERIFIED`                                                                                                 |
| Toast                                                     | Message remains mounted through dismissal                                                                | `role="status"` remains until its exit ends; reduced motion uses near-instant tokens                    | `IMPLEMENTED`; no focused toast-exit test                                                                                           | `NOT_VERIFIED`                                                                                                 |
| Loading, error, empty, and progress states                | Shared loading animations use Nex UI tokens                                                              | Reduced-motion rules disable indefinite loading animation without removing status or progress semantics | `IMPLEMENTED`; existing query status and feedback tests cover semantics, not visual timing                                          | `NOT_VERIFIED`                                                                                                 |
| Theme switching                                           | Theme preference changes through `ThemeSwitcher`; no blanket color-transition rule is added              | Nex UI `Select` and consumer-localized labels remain available in all preferences                       | `IMPLEMENTED`; existing theme-switcher test                                                                                         | Profile `ThemeSwitcher` visually changed the portal between light and dark                                     |

## Recorded verification

Verified locally:

- Nex UI: `pnpm test` passed 20 files and 89 tests. Aggregate coverage was
  91.36% statements, 85.89% branches, 94.59% functions, and 91.24% lines.
- Nex UI: typecheck, ESLint, Stylelint, theme-token and source-comment checks,
  governance, formatting, architecture, build, and package verification passed.
- NexSignVault: frozen offline lockfile installation and the complete frontend
  `pnpm quality` target passed with `@nex-ui/react@0.3.1`; this target runs
  unit tests and the production build, not E2E.
- Browser inspection covered the gallery's four Popover anchors at 1024x768
  and 320x320. The NexSignVault profile menu measured 225x218 CSS pixels and
  stayed within both viewports; its body-level portal retained theme and
  reduced-motion attributes. A `display: contents` collision was found and
  fixed by separating the provider layout marker from the mirrored motion
  scope.
- Graphify indexes were refreshed in both repositories and passed
  `graphify check-update`.

Remaining limitations:

- Playwright E2E suites were intentionally not run or added.
- The Nex UI 0.3.1 tarball is a local unpublished integration artifact; no
  registry publication or production runtime verification was performed.

Other surface rows remain `NOT_VERIFIED` where their specific visual behavior
was not inspected. Do not treat this record as evidence for unrelated
surfaces or a production deployment.
