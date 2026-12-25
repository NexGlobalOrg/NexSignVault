# Frontend motion system

NexSignVault consumes motion tokens and primitives from the unpublished local
`@nex-ui/react` package. The package owns generic presence and preference
behavior; the frontend owns localized product state and chooses which
application interactions use those primitives. Keep this guidance aligned
with the [Nex UI motion contract](../../../../nex-ui/docs/design/MOTION_SYSTEM.md).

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
[motion integration checklist and matrix](../audits/MOTION_INTEGRATION.md).
Update that record whenever a surface is added, removed, or verified. Keep
implementation, automated evidence, and visual inspection as separate status
fields; do not infer a visual pass from source or tests.

## Validation

From `frontend/`, run the focused changed-component tests, `pnpm typecheck`,
`pnpm lint`, `pnpm test`, and `pnpm build`. Validate the local Nex UI package
using its own typecheck, lint, style lint, coverage, build, and isolated
consumer checks. Do not publish, commit, or push a package as part of this
workflow.
