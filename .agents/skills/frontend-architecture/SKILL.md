---
name: frontend-architecture
description: Implement NexSignVault web features within application, feature, adapter, and independent UI-package boundaries.
---

# Frontend architecture

## When to activate

Use this workflow when creating or restructuring a web feature, changing
application state or dependency direction, adding reusable UI, or moving
behavior across presentation, application, domain, and adapter layers.

## Prerequisites

Read `frontend/docs/architecture/architectural-contracts.md`, `frontend/docs/architecture/architecture-compliance.md`, `frontend/AGENTS.md`, `.dependency-cruiser.mjs`, and owning feature files.

## Implementation workflow

1. Read `docs/architecture/architectural-contracts.md`,
   `architecture-compliance.md`, `component-inventory.md`, and the applicable
   root-to-target `AGENTS.md` chain. Trace the existing feature's public
   exports and callers.
2. Keep feature code under `frontend/src/modules/<feature>/` and follow the
   existing presentation, application, domain, and adapter ownership.
3. Keep API records and contracts separate from display models. Presentation
   owns display-only models and mappers; shared business-neutral contracts
   belong in workspace packages. Canonical language-independent OpenAPI and
   error-code sources belong in repository-root `contracts/`;
   `frontend/packages/contracts/` owns generated TypeScript artifacts,
   validation-facing constraints, generation scripts, and tests and must not
   duplicate the canonical sources manually.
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
   Render absolute timestamps only through shared locale + IANA timezone
   formatting helpers, preserve date-only values, and use UTC RFC 3339 `Z` on
   wire boundaries; follow
   [UTC and timezone policy](../../../frontend/docs/engineering/utc-and-timezone.md).
   Follow the mandatory loading-state standard in
   `docs/engineering/async-feedback.md` for every asynchronous read and
   mutation: actual pending-state skeletons/buttons/busy regions, preserved
   filters/search/sort/pagination and cached rows during revalidation,
   duplicate-submission prevention, distinct loading/success/empty/error
   states, Nex UI feedback components, and no timer-fabricated delays.
   Keep feature-specific composition in the frontend. Use neutral tokens for
   ordinary content, primary/accent for brand and selection, and status tokens
   only for real states; Stylelint rejects literals, unknown package tokens,
   and app-specific theme-mode CSS.
   Never edit persisted business entities directly inside listing rows, cards,
   or other read-only presentation containers. Open a dedicated Dialog for a
   short, focused edit or a dedicated page for complex or extensive forms;
   populate current entity data, provide explicit Save and Cancel actions,
   prevent accidental loss of unsaved changes, show validation and pending
   feedback inside the editor, and refresh affected content after success.
   Every new asynchronous content component requires a contextual Nex UI
   skeleton unless a different representation is explicitly justified. Define
   initial loading, refresh, success, empty and error states for every page;
   preserve cached data during refetch and keep business copy in app locales.
7. Add focused unit/component tests for logic and interactions. Do not add or
   run E2E/browser suites. Update the component inventory,
   compliance matrix, relevant `AGENTS.md` files, and Graphify when ownership
   or dependency relationships change. Register a new module boundary only
   when it has a distinct domain/application responsibility, following
   `docs/engineering/agent-governance.md`.
8. Treat the browser URL as navigation authority. Preserve the requested path,
   query and fragment through startup and pending session/workspace resolution;
   never let a splash decide navigation. Support history and direct links,
   show an explicit state for invalid routes, keep sensitive state out of URLs,
   and test routing regressions without backend-specific UI behavior.

## Prohibited patterns

Do not cross feature-private boundaries, import infrastructure into presentation, bypass ports, add circular dependencies, create duplicate generic primitives, or weaken dependency-cruiser/eslint rules.

## Related skills

`frontend-development`, `frontend-mock-backend`, `frontend-source-documentation`, `frontend-quality-validation`.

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

Run from `frontend/`: `pnpm lint`, `pnpm lint:architecture`, `pnpm typecheck`, focused tests, and `pnpm quality`; run root `make quality` when root contracts or tooling change.

Validation scripts: `frontend/scripts/governance/validate-quality-integrity.mjs`, `frontend/scripts/shared/affected-module-validation.mjs`.
Configuration files: `frontend/.dependency-cruiser.mjs`, `frontend/eslint.config.mjs`, `frontend/package.json`.
Regression tests: `frontend/scripts/governance/validate-quality-integrity.test.mjs`, `frontend/scripts/shared/affected-module-validation.test.mjs`.

## Boundaries

This skill owns web feature structure and presentation boundaries. Use
[mock-backend](../frontend-mock-backend/SKILL.md) for mock service behavior,
[frontend-source-documentation](../frontend-source-documentation/SKILL.md) for source
documentation, and [frontend-quality-validation](../frontend-quality-validation/SKILL.md)
to remediate a concrete validation finding.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record boundary changes, `pnpm lint:architecture`, `pnpm lint`, `pnpm typecheck`, affected tests, and `pnpm quality` results.
