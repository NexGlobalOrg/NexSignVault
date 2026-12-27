---
id: IMP-0052
title: "Adopt published GitHub Packages Nex UI dependency"
repository: nexsignvault/frontend
area: "dependency-management"
type: "dependency"
status: BLOCKED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations:
  [
    "nex-ui:IMP-0054",
    "nex-ui:IMP-0055",
    "nex-ui:IMP-0056",
    "nex-ui:IMP-0057",
    "nex-ui:IMP-0058",
  ]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0052 — Adopt published GitHub Packages Nex UI dependency

## 1. Executive Summary

Migrate NexSignVault from the vendored Nex UI tarball to the officially
published GitHub Packages package under the canonical
`@gabrielalmeidaflores/nex-ui` name, using an exact published version, scoped
registry authentication, updated imports/docs/configuration, a regenerated
lockfile, and isolated build verification. The migration is blocked because no
official published package version exists in GitHub Packages and the Nex UI
release pipeline is not present on remote `main`; no migration or dependency
change was made.

## 2. Background and Context

NexSignVault frontend `package.json` declares
`"@nex-ui/react": "file:vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz"`, and
`frontend/pnpm-lock.yaml` resolves that local tarball. The `frontend/vendor/`
directory contains many historical Nex UI tarballs (`nex-ui-react-*` and
`gabrielalmeidaflores-nex-ui-*`). Application source imports
`@nex-ui/react` and `@nex-ui/react/theme-tokens`; docs, AGENTS files, skills,
and `agents.config.json` describe the vendor tarball workflow. `frontend/.npmrc`
contains only `save-exact=true`, and CI workflows do not configure GitHub
Packages authentication or `packages: read` permissions.

Nex UI's canonical package name is `@gabrielalmeidaflores/nex-ui`. Its local
candidate emits root exports, `./styles.css`, and `./theme-tokens`, but the
remote `GabrielAlmeidaFlores/nex-ui` repository has no tags, GitHub Releases,
or published package versions; an authenticated GitHub Packages registry probe
returned HTTP 404. The remote `main` branch still has the legacy release-event
workflow and lacks Release Please configuration.

## 3. Problem Statement

The vendored tarball workflow prevents NexSignVault from consuming the
officially published package through a reproducible registry dependency. The
migration requires a verified published version and exact integrity metadata,
but no published package version exists to pin, authenticate, or install.
Changing imports and manifests without a resolvable published artifact would
break installation and violate the requirement to verify a real release.

## 4. Motivation

A published GitHub Packages dependency makes NexSignVault independently
installable without the Nex UI repository or checked-in binary tarballs,
provides an auditable version pin, and keeps generic UI package ownership
separate from product application ownership. It also enables secure CI
installation through scoped registry authentication and a reproducible
lockfile.

## 5. Objectives

- Replace the local `@nex-ui/react` file dependency with the canonical published
  `@gabrielalmeidaflores/nex-ui` package pinned to an exact released version.
- Update all imports, stylesheet references, type imports, script imports,
  documentation, skills, and configuration references to the canonical name.
- Configure the scoped GitHub Packages registry without committing credentials.
- Configure secure local development authentication and GitHub Actions
  `packages: read` authentication.
- Regenerate and verify the pnpm lockfile against the published package.
- Remove obsolete vendor tarballs and vendor-specific scripts/docs only after
  confirming no remaining references.
- Verify isolated installation/build without a local Nex UI checkout and
  validate light, dark, and system theme behavior.

## 6. Non-Objectives

- Do not manually publish Nex UI, create tags/releases, or bypass its release
  workflow.
- Do not consume sibling Nex UI source paths or add a second registry package.
- Do not commit tokens, authenticated `.npmrc` files, or private credentials.
- Do not delete historical tarballs or vendor allowances until migration and
  references are verified.
- Do not weaken frontend quality, lint, type, test, coverage, architecture, or
  governance gates.
- Do not claim the migration or theme behavior is complete while blocked.

## 7. Requirements

- Use canonical package name `@gabrielalmeidaflores/nex-ui` everywhere the
  public dependency is named; retain only historical implementation-record
  references where explicitly appropriate.
- Pin to an exact published version and record its verified registry metadata
  and integrity resolution in the lockfile.
- Configure `@gabrielalmeidaflores:registry=https://npm.pkg.github.com` in the
  project registry config without credentials.
- Use user-level GitHub authentication with `read:packages` for local installs
  and workflow `packages: read` with `GITHUB_TOKEN` for CI.
- Regenerate `frontend/pnpm-lock.yaml` from the published package and verify a
  frozen install.
- Remove obsolete vendored tarballs and vendor references only after proving
  none are required by source, tests, scripts, or docs.
- Verify build and unit behavior in a clean environment without a local Nex UI
  checkout, including light, dark, and system themes.
- Run the complete NexSignVault quality pipeline and record exact results.

## 8. Acceptance Criteria

1. `frontend/package.json` depends on exact published
   `@gabrielalmeidaflores/nex-ui` version with no file tarball dependency.
2. All source, script, type, style, docs, AGENTS, skill, and configuration
   references use the canonical package name and valid public subpaths.
3. Scoped registry configuration and local/CI authentication guidance are
   present, credential-free, and least privilege.
4. `frontend/pnpm-lock.yaml` resolves the official registry package version and
   `pnpm install --frozen-lockfile` succeeds without sibling Nex UI checkout.
5. Obsolete `frontend/vendor` tarballs and vendor-only allowances are removed
   only after reference verification; `agents.config.json` and governance docs
   are synchronized.
6. Complete `pnpm quality` / `make quality` passes, including build and focused
   theme/UI unit coverage.
7. Light, dark, and system theme behavior is verified and recorded with honest
   visual evidence/limitations.

## 9. Existing Implementation Analysis

- `frontend/package.json` depends on
  `@nex-ui/react: file:vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz`.
- `frontend/pnpm-lock.yaml` imports and resolves the local tarball integrity
  under the aliased dependency name.
- `frontend/vendor/` contains historical `nex-ui-react-*` and
  `gabrielalmeidaflores-nex-ui-*` tarballs; the current manifest references
  `gabrielalmeidaflores-nex-ui-0.13.0.tgz`.
- Source imports include `@nex-ui/react` and `@nex-ui/react/theme-tokens`;
  `frontend/scripts/design/semantic-color-stylelint-plugin.mjs` imports the theme-token
  subpath; app theme config imports Nex UI types.
- `frontend/.npmrc` contains only `save-exact=true`; `.github/workflows/quality.yml`
  has no GitHub Packages registry setup or `packages: read` permission.
- `frontend/README.md`, root `README.md`, `frontend/AGENTS.md`, skills,
  `agents.config.json`, and frontend documentation describe the local vendor
  tarball workflow.
- GitHub Packages probe for `@gabrielalmeidaflores/nex-ui` returned HTTP 404;
  Nex UI remote main has no release tags or GitHub Releases and no Release
  Please configuration on `main`.

## 10. Impact Analysis

If unblocked, affected areas include frontend dependency manifest and lockfile,
all `@nex-ui/react` imports and subpaths, registry configuration, CI workflow
permissions/auth, docs/AGENTS/skills, vendor directory and governance
allowlists, semantic-color Stylelint plugin, and focused build/theme tests.
No application business logic should change; generic component ownership
remains in Nex UI and product composition remains in NexSignVault.

## 11. Architecture and Design

The target architecture removes the local archive indirection: NexSignVault
resolves `@gabrielalmeidaflores/nex-ui@<published-version>` from GitHub
Packages through a scoped, credential-free project `.npmrc`, with local
credentials supplied from the user environment and CI supplied from
`${GITHUB_TOKEN}` through `NODE_AUTH_TOKEN`. Imports use only public package
exports and stylesheet entry points. The vendored directory and vendor
exceptions are removed after a repository-wide reference audit. CI quality
gains `packages: read` and registry setup so frozen install can resolve the
published package.

## 12. Alternatives Considered

- Keep the vendored tarball until publication: current blocked state, preserves
  existing builds but does not satisfy the migration request.
- Switch imports to `@gabrielalmeidaflores/nex-ui` without a published package:
  rejected because installs and lockfile regeneration would fail.
- Point the dependency at a local file path or sibling repository: rejected
  because it violates independence and the published-package requirement.
- Manually create/publish a package: rejected because Nex UI publication is
  governed by its automated release pipeline and no version/tag/release exists.
- Add an unrelated registry mirror: rejected because GitHub Packages is the
  canonical exclusive registry.

## 13. Technical Decisions

- Do not change `frontend/package.json`, imports, lockfile, or vendor files
  while no exact published version exists.
- Preserve the current vendor dependency and record the blocker rather than
  produce an unbuildable intermediate state.
- Keep package version selection deferred until the official Nex UI release is
  published and verified.
- Keep authentication guidance credential-free and scoped to
  `@gabrielalmeidaflores` / `npm.pkg.github.com`.

## 14. Implementation Strategy

1. Create and validate this blocked implementation record and changelog entry.
2. Wait for an official, verified published `@gabrielalmeidaflores/nex-ui`
   version with accessible GitHub Packages metadata.
3. Pin that exact version in `frontend/package.json`; update imports to
   canonical root/styles/theme-token exports; configure scoped registry and CI
   authentication; regenerate the lockfile.
4. Verify frozen install and build in an isolated environment without sibling
   Nex UI checkout; audit and remove obsolete vendor tarballs/references.
5. Run full `pnpm quality` / `make quality`, verify light/dark/system theme
   behavior, and record results.

## 15. Atomic Commit Plan

No commit is possible in this runtime (Git add/stage/commit prohibited). The
blocked record and changelog entry remain unstaged. Once unblocked, changes
should be split into dependency/registry configuration, import/reference
migration, vendor cleanup, and documentation/validation updates.

## 16. Detailed Implementation

Implementation has not started because the published dependency does not exist.
No manifest, lockfile, import, workflow, vendor file, documentation, or test was
changed for this task beyond recording the blocked governance entry.

## 17. Affected Files and Modules

- `frontend/docs/implementation-plan/0052-published-github-packages-nex-ui-dependency.md`
  - blocked migration record.
- `frontend/CHANGELOG.md` - blocked migration entry.
- Future affected files: `frontend/package.json`, `frontend/pnpm-lock.yaml`,
  `frontend/.npmrc`, frontend source/style/script imports, `.github/workflows/quality.yml`,
  `agents.config.json`, `frontend/vendor/`, README/AGENTS/docs/skills, and
  theme/focused tests.

## 18. Public API and Contract Changes

No public API or package contract change occurred. The target migration changes
only the dependency coordinate from the local alias to the canonical published
package name and preserves public component/theme usage boundaries.

## 19. Dependencies

Current dependency remains local:
`@nex-ui/react: file:vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz`. No new
dependency or registry package was added. A verified published
`@gabrielalmeidaflores/nex-ui` version is required before the dependency can be
replaced.

## 20. Data and State Changes

No application data or persisted state changes. No lockfile, vendor file, or
registry state changed.

## 21. Security Considerations

Credentials must never be committed. Local installs must use a user-level token
with `read:packages`; CI must use least-privilege `packages: read` and
`contents: read` with `GITHUB_TOKEN`. Project `.npmrc` must keep only the
scoped registry entry, not auth tokens. No publication or permission expansion
occurred in this blocked step.

## 22. Performance Considerations

No runtime or build performance changes occurred. Future migration should
preserve current bundle behavior and confirm no additional package payload
leaks into the app build.

## 23. Accessibility Considerations

No UI changes occurred. Future verification must preserve keyboard/focus and
accessible component behavior from the published package; unit tests must
cover any affected integration.

## 24. Internationalization Considerations

No translation changes occurred. Future package migration must preserve all
consumer-supplied localized labels and existing UI behavior.

## 25. Theme and UI/UX Considerations

Future verification must confirm light, dark, and system theme behavior after
installing the published package and must not alter owner boundaries: Nex UI
owns generic components/tokens; NexSignVault owns product composition. No
rendered visual claim was made for this blocked task.

## 26. Error Handling

The migration fails closed before dependency manipulation because GitHub
Packages reports no package version. The existing local dependency remains
intact so the repository does not become uninstallable. The blocker is reported
with required unblocking evidence rather than applying partial broken changes.

## 27. Edge Cases

- Canonical package name differs from the current aliased import name
  (`@gabrielalmeidaflores/nex-ui` vs `@nex-ui/react`); all public subpaths must
  be migrated together.
- Historical implementation records may retain old vendor references; active
  manifests, source, docs, governance config, and scripts must be synchronized.
- There are many historical tarballs in `frontend/vendor`; removal must wait
  until a repository-wide reference audit confirms none are active.
- Frozen install must work in CI without a sibling Nex UI checkout.

## 28. Unit Testing Strategy

Future implementation must add/update focused unit tests for any import or theme
integration differences, verify build in an isolated environment, and run the
existing complete frontend quality pipeline (`pnpm quality` / `make quality`)
without new browser automation. For this blocked state, only governance
validation is applicable.

## 29. Actual Unit Test Results

No migration tests were added or run because no package version can be installed
and no dependency change was made. In the baseline quality attempt, semantic
color tests passed (6 tests) and quality-integrity/agent/skill/design governance
tests passed (4 files, 94 tests) before the pre-existing full-quality root
artifact violation stopped the pipeline. Frontend governance validation is
recorded in section 30.

## 30. Quality Gate Results

Read-only audit evidence:

- GitHub Packages registry probe for `@gabrielalmeidaflores/nex-ui` returned
  HTTP 404 (`npm package "nex-ui" does not exist under owner
"gabrielalmeidaflores"`).
- Nex UI remote `main` has no tags/releases and no Release Please pipeline;
  official publication is not available.
- `frontend/package.json` still uses the local vendor tarball; no lockfile or
  source changes were made.
- `frontend` implementation governance validation passed after creating this
  record and changelog entry.
- A baseline `pnpm quality` attempt in `frontend` failed early at
  `pnpm quality:no-suppressions` because the pre-existing root
  `.playwright-progress-doc.png` is not in the explicit monorepo root
  allowlist; no migration test or build ran. Full quality/build and theme
  verification remain required after unblocking.

## 31. Migration and Compatibility

Current NexSignVault remains on its existing vendored package and remains
buildable as before. The target migration will preserve public component and
theme behavior while changing only dependency coordinate and auth
configuration. No migration was performed in this blocked step.

## 32. Rollback Strategy

No rollback is needed because no dependency, import, lockfile, workflow, or
vendor file changed. Remove this blocked record and changelog entry if the task
is rescheduled after an official package release is available.

## 33. Risks and Mitigations

- Risk of breaking install by pinning an unpublished version: prevented by
  retaining current local dependency until a verified package version exists.
- Risk of inconsistent canonical imports: future migration must audit root,
  styles, theme-token, type, script, docs, skill, and config references.
- Risk of credential leakage: use user-level `.npmrc`/environment auth and
  workflow `GITHUB_TOKEN`; keep project config credential-free.
- Risk of deleting needed vendor files: require reference audit and isolated
  build verification before removal.

## 34. Known Limitations

The migration cannot be completed or validated until Nex UI publishes an
officially verified version to GitHub Packages. The current official package
registry state is 404. No actual published version, integrity, theme build, or
NexSignVault migration result exists yet.

## 35. Implementation Deviations

No implementation deviation occurred; intentionally no dependency or source
changes were made while blocked.

## 36. Implementation Progress

- 2026-12-26: Inspected NexSignVault manifests, lockfile, vendor directory,
  imports/subpaths, registry config, workflows, docs/AGENTS/skills, and
  governance scripts.
- 2026-12-26: Confirmed Nex UI published-package absence through GitHub
  Releases/tags and authenticated GitHub Packages registry probe; recorded this
  blocked implementation record and changelog entry.
- 2026-12-26: Validated frontend implementation governance; no migration
  changes applied.

## 37. Related Resources

- [Nex UI repository](https://github.com/GabrielAlmeidaFlores/nex-ui)
- [NexSignVault frontend README](../../README.md)
- [NexSignVault architecture contracts](../architecture/ARCHITECTURAL_CONTRACTS.md)
- [NexSignVault quality gates](../engineering/QUALITY_GATES.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Blocked. NexSignVault remains on its current vendored local tarball because no
officially published `@gabrielalmeidaflores/nex-ui` package version exists in
GitHub Packages. No dependency, import, registry, lockfile, vendor, workflow,
documentation, or test change was made beyond this governance record. Migration
and full quality/theme verification remain pending an official Nex UI release.
