---
name: repository-release-validation
description: Validate release and consumption of published Nex UI GitHub Packages versions with exact pins, secure registry authentication, and no vendored tarballs.
---

# Repository release validation

## When to activate

Use when adding, updating, auditing, or troubleshooting the Nex UI dependency,
GitHub Packages registry configuration, package authentication, consumer
installation/build behavior, or any question about vendored tarballs.

## Implementation workflow

1. Read the canonical consumer and repository contracts before changing a
   dependency or registry setting:
   `docs/engineering/QUALITY_GATES.md`,
   `docs/engineering/IMPLEMENTATION_TRACEABILITY.md`,
   `docs/engineering/REPOSITORY_HYGIENE.md`,
   `docs/architecture/ARCHITECTURAL_CONTRACTS.md`,
   and the applicable root/frontend `AGENTS.md`.
2. Consume Nex UI only through the canonical public package
   `@gabrielalmeidaflores/nex-ui` published to GitHub Packages. Use only public
   exports (`@gabrielalmeidaflores/nex-ui`,
   `@gabrielalmeidaflores/nex-ui/styles.css`, and
   `@gabrielalmeidaflores/nex-ui/theme-tokens` when needed); never import
   sibling source, deep private paths, or an unrelated registry package.
3. Pin the dependency to an exact published semantic version. Never use
   `latest`, caret/tilde ranges, `workspace:`, `file:`, `link:`, or unpublished
   local artifacts; `save-exact=true` and the lockfile must preserve exact
   resolution. Do not install floating latest versions at runtime.
4. Vendored tarballs must not be reintroduced. The existing legacy
   `frontend/vendor/` baseline and `@nex-ui/react` alias remain only as a
   documented, migration-blocked exception until official publication and
   IMP-0052 migration complete; do not add, refresh, or replace vendor
   tarballs, and remove the baseline only through that migration.
5. Keep GitHub Packages authentication secure and credential-free in the
   repository: `.npmrc` contains only scoped registry configuration
   (`@gabrielalmeidaflores:registry=https://npm.pkg.github.com`); local installs
   use a user-level token with `read:packages`; CI uses `GITHUB_TOKEN` with
   `contents: read` and `packages: read` through `NODE_AUTH_TOKEN`. Never commit
   tokens, literal auth assignments, private keys, or environment secrets;
   documented environment placeholders and secret expressions are allowed.
6. Respect immutable published releases: update only to an already-published
   version, never overwrite or fabricate versions, include previous/new version
   and release notes in dependency PRs, require the complete NexSignVault
   quality pipeline, require explicit review for breaking/major updates, and
   never enable automatic merging. Automated dependency PR commits must follow
   the documented implementation-governance policy.
7. Preserve architectural independence: NexSignVault must install and build
   without a sibling Nex UI checkout; product workflows remain in NexSignVault
   while generic components, tokens, styles, and themes remain in Nex UI.

## Validation and remediation

Run `pnpm install --frozen-lockfile`, `pnpm quality`, and
`pnpm implementation:validate` in `frontend/` after dependency or registry
changes; run focused quality-integrity tests when changing governance policy.
Verify only exact canonical pins/vendor policy and credential-free config are
present. Remediate findings at the dependency, registry, or source boundary;
never bypass validation, suppress checks, commit credentials, delete evidence,
or reintroduce vendored tarballs.

## Boundaries

This skill owns NexSignVault's consumer-side package release rules. It does not
own Nex UI publication, version calculation, release notes, or registry
settings; those remain governed by Nex UI's release process and governance.
It also does not replace feature architecture, quality-gate, or traceability
skills.
