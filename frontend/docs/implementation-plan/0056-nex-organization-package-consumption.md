---
id: IMP-0056
title: "Consume the nex organization-scoped Nex UI package"
repository: nexsignvault/frontend
area: "package-consumption"
type: "dependency"
status: BLOCKED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations:
  ["IMP-0052", "IMP-0053", "IMP-0054", "nex-ui:IMP-0061", "nex-ui:IMP-0063"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: true
affected_versions: []
---

# IMP-0056 — Consume the nex organization-scoped Nex UI package

## 1. Executive Summary

Migrate NexSignVault from the legacy `@nex-ui/react` vendor tarball and the
personal `@gabrielalmeidaflores/nex-ui` target references to the verified
organization-scoped GitHub Packages package `@nex/nex-ui`, updating package
manifest/lockfile, imports and public subpaths, registry/auth configuration,
tooling/validator constants, documentation, and tests. The work is blocked
because the `nex` organization, repository transfer, and published
`@nex/nex-ui` package do not exist yet; the current token also lacks required
org/package scopes.

## 2. Background and Context

NexSignVault currently depends on the legacy local vendor tarball
`@nex-ui/react: file:vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz` (IMP-0052
blocked). Its target contract references personal package scope
`@gabrielalmeidaflores/nex-ui` in AGENTS, README, package-release governance
skill, and quality-integrity validation. The canonical package target is now
`@nex/nex-ui`, but `nex` is an existing user account and `GET /orgs/nex` is 404;
the personal package probe is also 404 and repository transfer has not occurred.

## 3. Problem Statement

NexSignVault cannot install or validate `@nex/nex-ui` until the package is
published under the verified organization namespace and GitHub Packages
authentication is configured for `@nex`. Changing imports/manifests now would
break installation and would violate the blocked migration/credential rules.

## 4. Motivation

After organization migration, NexSignVault must consume only an exact published
`@nex/nex-ui` release with public subpaths and secure scoped authentication,
without requiring a local Nex UI checkout or reintroducing vendored tarballs.

## 5. Objectives

- Update NexSignVault dependency to exact published `@nex/nex-ui` after release
  verification.
- Update all imports, styles/theme-token subpaths, scripts, lockfile, docs,
  skills, AGENTS, and quality-integrity validators/tests.
- Configure `@nex:registry=https://npm.pkg.github.com` and secure local/CI auth.
- Remove legacy vendor baseline only after verified migration.
- Validate isolated GitHub Packages authenticated installation and full quality.

## 6. Non-Objectives

- Do not publish or transfer the package/repository here.
- Do not consume an unpublished package or sibling checkout.
- Do not add credentials to project files.
- Do not delete old vendor baseline before replacement is verified.
- Do not weaken quality or governance gates.

## 7. Requirements

- Verify `@nex/nex-ui` exists in GitHub Packages at an exact published version.
- Use canonical package `@nex/nex-ui` and public root/styles/theme-tokens subpaths.
- Never use `@nex-ui/react` alias, file/link/workspace, ranges, or `latest`.
- Configure credential-free `@nex` scoped registry and `read:packages` auth.
- Update lockfile/imports/tooling/docs/validators/tests and remove legacy vendor
  baseline only after verification.
- Validate isolated GitHub Packages consumer and full NexSignVault quality.

## 8. Acceptance Criteria

1. Verified published `@nex/nex-ui` exact version is pinned in frontend manifest
   and lockfile.
2. All source/script/style/theme imports and repo docs/skills/validators use
   canonical `@nex/nex-ui` contract.
3. Scoped registry/auth configuration is credential-free and least privilege.
4. Legacy vendor tarball baseline is removed only after verified replacement.
5. Isolated authenticated consumer install and complete quality pass.

## 9. Existing Implementation Analysis

- `frontend/package.json`: legacy dependency
  `@nex-ui/react: file:vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz`;
  no current `@nex/nex-ui` dependency.
- `frontend/pnpm-lock.yaml`: resolves the local tarball under legacy alias.
- Source/scripts use `@nex-ui/react`, `@nex-ui/react/theme-tokens`, and
  `@nex-ui/react/styles.css`; canonical target is `@nex/nex-ui` equivalents.
- `frontend/.npmrc` only has `save-exact=true`; scoped registry/CI auth absent.
- AGENTS, README, package-release-consumption skill, and quality-integrity
  validator reference `@gabrielalmeidaflores/nex-ui` / old canonical target.
- GitHub organization `nex` unavailable; `@nex/nex-ui` cannot be installed;
  personal package probe 404; no published package version available.

## 10. Impact Analysis

Future changes affect frontend manifest/lockfile, all Nex UI imports/subpaths,
`.npmrc`, CI registry/auth, quality-integrity constants/tests, documentation,
skills, and possibly semantic-color Stylelint plugin. Application business
logic should remain unchanged.

## 11. Architecture and Design

After publisher verification, update the sole frontend workspace to pin exact
`@nex/nex-ui` from GitHub Packages, configure scoped registry/auth with
least-privilege tokens, replace legacy alias/imports and vendor baseline, and
validate through isolated authenticated install plus full quality. Persist
product ownership in NexSignVault; generic UI remains in Nex UI.

## 12. Alternatives Considered

- Continue legacy vendor tarball: rejected for migration goal; retain only
  until verified replacement.
- Pin `@gabrielalmeidaflores/nex-ui` personal scope: rejected in favor of
  approved `@nex` target.
- Install `@nex/nex-ui` now before org/package exists: rejected; would break
  install/lockfile and cannot validate.
- Use sibling checkout link: rejected; violates independence.

## 13. Technical Decisions

- Keep migration blocked until `@nex/nex-ui` is published and accessible.
- Preserve vendor baseline temporarily until verified replacement; no new
  vendor artifacts.
- Use exact semver, scoped registry, credential-free `.npmrc`, and least
  privilege auth; remove legacy baseline after successful validation.

## 14. Implementation Strategy

1. Create/validate this blocked record and changelog entry.
2. Wait for organization/repository/package publication and exact version.
3. Update dependency/imports/lockfile/auth/docs/validators/tests; remove legacy
   vendor baseline after replacement verification.
4. Run isolated GitHub Packages consumer install and complete quality.

## 15. Atomic Commit Plan

No staging/commits allowed in runtime. Future changes split into package/auth
configuration, import/lockfile migration, vendor cleanup, docs/validator/tests,
and validation records.

## 16. Detailed Implementation

No dependency, import, registry, lockfile, vendor, docs, or test change was
made because package/org prerequisites are missing.

## 17. Affected Files and Modules

Future affected: frontend/package.json, pnpm-lock.yaml, `.npmrc`, all
`@nex-ui/react` source/script/style imports, check-quality-integrity validator/
tests, AGENTS/docs/skills/README, possible CI workflow auth, legacy vendor
baseline/allowlist, and removal of baseline tarballs after verification.

## 18. Public API and Contract Changes

No application API changes now. Future dependency coordinate changes to
`@nex/nex-ui`; imports/styles/theme-token subpaths update while component API
behavior should remain compatible.

## 19. Dependencies

Current dependency remains blocked legacy vendor tarball. No new dependency/
lockfile change yet; requires verified published `@nex/nex-ui` exact version.

## 20. Data and State Changes

No application data or lockfile changes. No vendor deletion or registry mutation.

## 21. Security Considerations

Keep credentials out of repository; use user-level `read:packages` locally and
CI `GITHUB_TOKEN` `packages: read`; never expose tokens in docs/logs. Preserve
private/workspace access and security checks.

## 22. Performance Considerations

No runtime change expected; verify package artifact/bundle behavior after
migration.

## 23. Accessibility Considerations

No UI changes expected; preserve component accessibility behavior after import
migration.

## 24. Internationalization Considerations

No locale changes expected.

## 25. Theme and UI/UX Considerations

No visual changes expected; styles/theme-token imports must be validated from
new package in light/dark/system behavior checks.

## 26. Error Handling

Fail closed on missing org/package, invalid auth/registry, non-exact version,
lockfile mismatch, unresolved imports, vendor remnants, or failed quality.

## 27. Edge Cases

- `@nex` is currently an existing GitHub user, not an organization.
- Old package name has no accessible published version; verify state after
  organization creation.
- NexSignVault still has legacy vendor tarball; do not remove until new package
  verified.
- Keep library/package scope decisions explicit and avoid blind replacements in
  historical records.

## 28. Unit Testing Strategy

Future changes update import/theme/consumer tests, validator tests for exact
`@nex/nex-ui` contract, and isolated GitHub Packages install tests. For blocked
state, governance validation only.

## 29. Actual Unit Test Results

No migration code/tests changed or run; package/org unavailable. Governance
validation is recorded in section 30.

## 30. Quality Gate Results

- `GET /orgs/nex` 404; `users/nex` existing user; `@nex/nex-ui` unavailable.
- No package/import/lockfile/vendor changes executed.
- `pnpm implementation:validate` and targeted Prettier check validated this
  record/changelog.

## 31. Migration and Compatibility

Future migration changes dependency coordinate and imports; old vendor baseline
remains until verified new package install/quality passes. Document migration
and compatibility notes, keep dependency exact, and preserve repository
independence.

## 32. Rollback Strategy

No rollback needed because no changes. If future migration fails validation,
restore prior dependency/imports/lockfile via review without deleting published
package versions or weakening checks.

## 33. Risks and Mitigations

- Risk of breaking installs: blocked until published/verified package exists.
- Risk of auth leakage: scoped credential-free config and secret stores.
- Risk of lingering vendor dependency: remove only after full verification.
- Risk of stale docs/validators: update together and run quality.

## 34. Known Limitations

Organization/repository transfer/package publication are blocked; current token
lacks org/package scopes; NexSignVault remains legacy vendor baseline.

## 35. Implementation Deviations

None; stopped at target organization/package blocker.

## 36. Implementation Progress

- 2026-12-26: Audited current dependency, imports, lockfile, registry config,
  AGENTS/skills/docs, validators/tests, and package/org state; created blocked
  plan/changelog entry.

## 37. Related Resources

- [Nex UI package migration record](../../../../nex-ui/docs/implementation-plan/0063-nex-organization-package-migration.md)
- [IMP-0052 published dependency migration](0052-published-github-packages-nex-ui-dependency.md)
- [IMP-0054 package release consumption governance](0054-package-release-consumption-governance.md)
- [Package release consumption skill](../../../.github/skills/repository-release-validation/SKILL.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Blocked. No NexSignVault dependency, imports, registry, lockfile, vendor, docs,
or tests were changed. Consumption cannot migrate until the `nex` organization
and `@nex/nex-ui` package exist and an exact published version can be verified
with secured GitHub Packages authentication.
