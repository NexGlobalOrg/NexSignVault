---
name: frontend-architecture
description: Implement NexSignVault web features within application, feature, adapter, and independent UI-package boundaries.
---

# Frontend architecture

## When to activate

Use this workflow when creating or restructuring a web feature, changing
application state or dependency direction, adding reusable UI, or moving
behavior across presentation, application, domain, and adapter layers.

## Implementation workflow

1. Read `docs/architecture/ARCHITECTURAL_CONTRACTS.md`,
   `ARCHITECTURE_COMPLIANCE.md`, `COMPONENT_INVENTORY.md`, and the applicable
   root-to-target `AGENTS.md` chain. Trace the existing feature's public
   exports and callers.
2. Keep feature code under `frontend/src/modules/<feature>/` and follow the
   existing presentation, application, domain, and adapter ownership.
3. Keep API records and contracts separate from display models. Presentation
   owns display-only models and mappers; shared business-neutral contracts
   belong in workspace packages.
4. Define application-owned ports for capabilities. Bind concrete HTTP or
   other infrastructure adapters only at `frontend/src/app/composition/`.
   Presentation and application state must not import concrete adapters.
5. Keep cross-feature imports on public
   `application/index.js` or `presentation/index.js` exports. Same-feature
   private imports may use the local `@/` alias.
6. Use public `@nex-ui/react` exports for generic controls, icons, overlays,
   feedback, and theme switching. Do not import a sibling checkout, package
   deep paths, or Lucide directly. The versioned local tarball is unpublished
   and is used only for coordinated integration; do not replace it with an
   unrelated registry package or import sibling source.
   Never render browser-default visual controls directly in product features;
   preserve native semantics through Nex UI's owned and styled public controls.
   Do not add another generic component library or use native `title` tooltips
   on interactive controls; expose localized accessible names and descriptions.
   Preserve accessible native props, keyboard behavior, responsive layout,
   and locale ownership. At narrow widths, use container-aware composition,
   preserve 44px interactive targets where practical, and wrap or stack content
   rather than compressing primary actions or supporting text. Manually inspect
   responsive previews; automated testing remains unit-only.
   Follow `docs/engineering/ASYNC_FEEDBACK.md` for query and mutation
   lifecycles, including cancellation and cached-data preservation.
   Keep feature-specific composition in the frontend. Use neutral tokens for
   ordinary content, primary/accent for brand and selection, and status tokens
   only for real states; Stylelint rejects literals, unknown package tokens,
   and app-specific theme-mode CSS.
   Every new asynchronous content component requires a contextual Nex UI
   skeleton unless a different representation is explicitly justified. Define
   initial loading, refresh, success, empty and error states for every page;
   preserve cached data during refetch and keep business copy in app locales.
7. Add focused unit/component tests for logic and interactions. Do not add or
   run E2E/browser suites. Update the component inventory,
   compliance matrix, relevant `AGENTS.md` files, and Graphify when ownership
   or dependency relationships change. Register a new module boundary only
   when it has a distinct domain/application responsibility, following
   `docs/engineering/AGENT_INSTRUCTION_GOVERNANCE.md`.

## Validation and remediation

- Run pnpm commands from `frontend/`, the only pnpm workspace.
- Run focused tests and `pnpm --filter @nexsignvault/web typecheck`.
- Run `pnpm lint`, `pnpm lint:architecture`, and `pnpm quality`; `pnpm lint`
  includes Stylelint for all application source CSS.
- Treat `nexsignvault/no-cross-feature-private-imports` and dependency-cruiser
  violations as boundary defects. Move the API to a public feature export or
  correct the owning layer; do not add exceptions to evade the rule.
- If an available generic primitive does not fit the required behavior,
  document the concrete mismatch before adding a feature-owned component. If a
  necessary package boundary cannot be represented, report the evidence and
  request architectural approval.

## Boundaries

This skill owns web feature structure and presentation boundaries. Use
[mock-backend](../mock-backend/SKILL.md) for mock service behavior,
[source-code-documentation](../source-code-documentation/SKILL.md) for source
documentation, and [quality-gate-integrity](../quality-gate-integrity/SKILL.md)
to remediate a concrete validation finding.
