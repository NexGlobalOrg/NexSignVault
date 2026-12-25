---
id: IMP-0008
title: "Nex UI 0.8.0 local package adoption"
repository: nexsignvault/frontend
area: "design-system-integration"
type: "dependency"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-24
related_implementations:
  - "nex-ui:IMP-0007"
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions:
  - "@nexsignvault/web@0.1.0"
  - "@nex-ui/react@0.8.0"
---

# IMP-0008 — Nex UI 0.8.0 local package adoption

## 1. Executive Summary

Advance the frontend's unpublished Nex UI package artifact to version 0.8.0
and validate the new public MultiSelect contract through the isolated consumer.

## 2. Background and Context

The frontend consumes Nex UI through `@nex-ui/react`, which resolves to a
versioned tarball under `frontend/vendor/`. The previous artifact was 0.7.0.

## 3. Problem Statement

The newly implemented MultiSelect is not available in the frontend's packaged
dependency until its versioned artifact and lockfile advance.

## 4. Motivation

Keep cross-repository imports on the published-shape package boundary and
validate the artifact without linking sibling source or publishing.

## 5. Objectives

- Package Nex UI 0.8.0 with the additive MultiSelect API.
- Pin the frontend to the new local tarball and refresh its pnpm lockfile.
- Extend isolated consumer verification to compile and bundle MultiSelect.
- Run frozen offline installation and the complete frontend quality gate.

## 6. Non-Objectives

Do not publish Nex UI, add a product-specific multi-value filter, change
application behavior, add testing strategies, or import Nex UI source directly.

## 7. Requirements

Preserve the independent package boundary, exact package aliases, frozen
lockfile reproducibility, unit-only tests, and existing quality gates.

## 8. Acceptance Criteria

The 0.8.0 tarball contains the documented public API; the isolated consumer
builds it; the frontend resolves the local archive from a frozen offline
install; and the full frontend quality command passes.

## 9. Existing Implementation Analysis

`frontend/package.json` aliases `@nex-ui/react` to the 0.7.0 vendor tarball.
Nex UI's `scripts/verify-consumer.mjs` creates an isolated project from a packed
archive and type-checks and bundles its public imports.

## 10. Impact Analysis

Changes affect the frontend manifest and lockfile, a new vendor tarball,
NexSignVault traceability documentation, and Nex UI's isolated consumer
fixture.

## 11. Architecture and Design

Build the public Nex UI package, copy its versioned archive into the existing
frontend vendor directory, update the exact alias, and let pnpm regenerate the
lockfile. No application source import changes are required.

## 12. Alternatives Considered

Keeping 0.7.0 leaves the MultiSelect export unavailable. Linking sibling
source violates package isolation. Publishing is unnecessary for this local
consumer check and is not authorized.

## 13. Technical Decisions

Use the existing tarball naming and dependency alias conventions. Validate
MultiSelect in the isolated consumer script rather than creating a separate
automated integration suite.

## 14. Implementation Strategy

Build and verify Nex UI 0.8.0, update isolated consumer imports, copy the
tarball, update the frontend alias and lockfile with pnpm, then run frozen
offline installation and `make quality`.

## 15. Atomic Commit Plan

The intended boundary is `build(deps): adopt Nex UI 0.8.0 (IMP-0008)`.
NexSignVault has no trustworthy Git baseline in this workspace; do not stage or
commit unrelated or untracked files.

## 16. Detailed Implementation

Updated the frontend alias and lockfile to `vendor/nex-ui-react-0.8.0.tgz`,
added the verified package artifact, changed repository hygiene guidance, and
extended Nex UI's isolated consumer to compile and bundle `MultiSelect`.

## 17. Affected Files and Modules

Changes include `frontend/package.json`, `frontend/pnpm-lock.yaml`,
`frontend/vendor/nex-ui-react-0.8.0.tgz`,
`frontend/docs/engineering/REPOSITORY_HYGIENE.md`, this record, the frontend
changelog, and Nex UI's `scripts/verify-consumer.mjs`.

## 18. Public API and Contract Changes

No NexSignVault application API changes. The packaged dependency gains the
public MultiSelect component and associated TypeScript types from Nex UI.

## 19. Dependencies

No third-party dependency is planned. The frontend remains pinned to the
independently built local Nex UI package.

## 20. Data and State Changes

No application data, persistence, or runtime state changes.

## 21. Security Considerations

The artifact is built and consumed locally. No credentials, registry tokens,
or external publishing operations are involved.

## 22. Performance Considerations

The package adds a tree-shakeable component export. No application bundle
change is expected until a product feature imports it.

## 23. Accessibility Considerations

The isolated consumer verifies TypeScript and bundling of the public
MultiSelect; component behavior and accessibility are covered by Nex UI unit
tests.

## 24. Internationalization Considerations

No application copy changes. MultiSelect accepts caller-provided labels and
state messages.

## 25. Theme and UI/UX Considerations

No product page changes. The package artifact includes the shared Nex UI
stylesheet and public theme behavior.

## 26. Error Handling

Package packing, lockfile resolution, installation, type, lint, test, build,
and coverage failures remain fatal under standard commands.

## 27. Edge Cases

Verify the aliased package name resolves to the declared package scope and
version, and that offline frozen installation uses the checked-in artifact.

## 28. Unit Testing Strategy

Use Nex UI's isolated component tests and package consumer build, plus the
existing frontend unit suite. Do not introduce E2E, integration, or browser
automation tests.

## 29. Actual Unit Test Results

Nex UI's focused MultiSelect and ownership-rule tests passed. The frontend's
complete unit and package suite passed with 92.26% statement, 92.25% line,
94.55% function, and 85.08% branch coverage.

## 30. Quality Gate Results

`pnpm install --frozen-lockfile --offline` passed. `make quality` passed,
including repository governance, lint, formatting, workspace type checks,
architecture, dead-code and duplicate checks, package coverage, and the
frontend build.

## 31. Migration and Compatibility

The dependency update is additive and uses the existing package alias. No
application code or persisted data migration is required.

## 32. Rollback Strategy

Restore the previous manifest/lockfile pin and remove only the 0.8.0 artifact
if the package check reveals an incompatibility; do not rewrite history.

## 33. Risks and Mitigations

A stale archive or lockfile could leave the frontend resolving 0.7.0. Verify
the package metadata, frozen lockfile result, and actual imported public types.

## 34. Known Limitations

The feature is package-available but is not adopted into a product workflow
without a demonstrated application use case.

## 35. Implementation Deviations

The first governance run rejected the dotted version in the record filename.
The record was renamed to `0008-adopt-nex-ui-0-8-0.md`; traceability validation
and the complete quality command then passed.

## 36. Implementation Progress

- Confirmed the frontend's 0.7.0 local artifact and standard quality command.
- Recorded this implementation before dependency changes.
- Packed and installed the Nex UI 0.8.0 artifact through the existing alias.
- Passed frozen offline installation and the full `make quality` gate.

## 37. Related Resources

- `docs/implementation-plan/0007-adopt-nex-ui-package.md`
- `../../nex-ui/docs/implementation-plan/0007-multi-select.md`
- `docs/engineering/REPOSITORY_HYGIENE.md`

## 38. Final Outcome

NexSignVault now resolves the verified unpublished Nex UI 0.8.0 artifact
through its package boundary. Frozen offline installation and the complete
frontend quality pipeline pass; no product workflow or public release changed.
