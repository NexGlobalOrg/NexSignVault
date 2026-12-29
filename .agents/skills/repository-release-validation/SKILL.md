---
name: repository-release-validation
description: Validate release and consumption of published Nex UI GitHub Packages versions with exact pins, secure registry authentication, and no vendored tarballs.
---

# Repository release validation

## When to activate

Use when adding, updating, auditing, or troubleshooting the Nex UI dependency,
GitHub Packages registry configuration, package authentication, consumer
installation/build behavior, or any question about vendored tarballs.

## Prerequisites

Read root `AGENTS.md`, `frontend/AGENTS.md`, `frontend/docs/engineering/dependency-updates.md`, `frontend/package.json`, lockfile, `frontend/vendor` policy, and Nex UI package release documentation.

## Implementation workflow

1. Read the canonical consumer and repository contracts before changing a
   dependency or registry setting:
   `docs/engineering/quality-gates.md`,
   `docs/engineering/implementation-traceability.md`,
   `docs/engineering/repository-hygiene.md`,
   `docs/architecture/architectural-contracts.md`,
   and the applicable root/frontend `AGENTS.md`.
2. Consume Nex UI only through the canonical public package
   `@nexglobalorg/nex-ui` published to GitHub Packages. Use only public exports
   (`@nexglobalorg/nex-ui`, `@nexglobalorg/nex-ui/styles.css`, and
   `@nexglobalorg/nex-ui/theme-tokens` when needed); never import sibling
   source, deep private paths, obsolete `@gabrielalmeidaflores/nex-ui` or
   historical package names, or an unrelated registry package.
3. Pin the dependency to an exact published semantic version. Never use
   `latest`, caret/tilde ranges, `workspace:`, `file:`, `link:`, or unpublished
   local artifacts; `save-exact=true` and the lockfile must preserve exact
   resolution. Do not install floating latest versions at runtime.
4. Vendored tarballs must not be reintroduced. As of 2026-12-27, GitHub
   Packages has no published `@nexglobalorg/nex-ui` version (authenticated
   probes return 404), so the frozen legacy `@nex-ui/react` alias to the single
   active `frontend/vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz` artifact is
   the only documented migration-blocked exception. The other 34 historical
   tarballs were removed. Remove the active artifact only after registry-based
   installation and a clean-clone build succeed.
5. Keep GitHub Packages authentication secure and credential-free in the
   repository: `.npmrc` contains only scoped registry configuration
   (`@nexglobalorg:registry=https://npm.pkg.github.com`) and `save-exact=true`;
   local installs use a user-level token with `read:packages`; CI uses
   `GITHUB_TOKEN` with `contents: read` and `packages: read` through
   `NODE_AUTH_TOKEN`. Public GitHub repositories do not make GitHub Packages
   anonymously accessible. Never commit tokens, literal auth assignments,
   private keys, or environment secrets; documented environment placeholders
   and secret expressions are allowed.
6. Respect immutable published releases: update only to an already-published
   version, never overwrite or fabricate versions, include previous/new version
   and release notes in dependency PRs, require the complete NexSignVault
   quality pipeline, require explicit review for breaking/major updates, and
   never enable automatic merging. Automated dependency PR commits must follow
   the documented implementation-governance policy.
7. Preserve architectural independence: NexSignVault must install and build
   without a sibling Nex UI checkout; product workflows remain in NexSignVault
   while generic components, tokens, styles, and themes remain in Nex UI.

## Prohibited patterns

Do not reintroduce vendored tarballs, commit credentials, bypass registry authentication or quality checks, delete evidence, or claim registry delivery from local tarball validation.

## Related skills

`frontend-quality-validation`, `repository-governance`, `repository-compliance`, `frontend-architecture`.

## Validation and remediation

Run `pnpm install --frozen-lockfile`, `pnpm quality`, and
`pnpm implementation:validate` in `frontend/` after dependency or registry
changes; run focused quality-integrity tests when changing governance policy.
Verify only exact canonical pins/vendor policy and credential-free config are
present. Remediate findings at the dependency, registry, or source boundary;
never bypass validation, suppress checks, commit credentials, delete evidence,
or reintroduce vendored tarballs.

Run from `frontend/`: `pnpm install --frozen-lockfile`, `pnpm quality`, and `pnpm implementation:validate`; run root `make repository-check` after dependency or registry changes.

Validation scripts: `frontend/scripts/governance/validate-quality-integrity.mjs`.
Configuration files: `frontend/package.json`, `frontend/pnpm-lock.yaml`, `.github/workflows/quality.yml`.
Regression tests: `frontend/scripts/governance/validate-quality-integrity.test.mjs`, `frontend/scripts/governance/validate-agent-instructions.test.mjs`.

## Boundaries

This skill owns NexSignVault's consumer-side package release rules. It does not
own Nex UI publication, version calculation, release notes, or registry
settings; those remain governed by Nex UI's release process and governance.
It also does not replace feature architecture, quality-gate, or traceability
skills.

## Release delivery states

Keep package-consumption migration in a non-completed state until the exact published package version is installed and validated in an isolated consumer. Record `AWAITING_DELIVERY` with the required publication/access action or `BLOCKED` with the precise registry/permission blocker; never treat local tarball validation as registry delivery.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record exact package version/pin, `pnpm install --frozen-lockfile`, `pnpm quality`, `pnpm implementation:validate`, focused governance tests, and explicit publication/registry blockers.
