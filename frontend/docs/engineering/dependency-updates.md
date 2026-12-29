# Dependency updates

NexSignVault keeps dependency upgrades reviewable and compatible with the
implementation workflow. `.github/dependabot.yml` tracks the `frontend`
pnpm workspace and root GitHub Actions weekly, emits Conventional
`build(deps)` and `build(deps-dev)` subjects with the `deps` scope, groups
minor and patch updates, and keeps major updates as individual pull requests.

## Automated dependency commits

Dependabot cannot author implementation records, so its commits use a narrow
policy: only `build(deps): Bump <package>` or `build(deps-dev): Bump <package>`
subjects over `package.json`, `pnpm-lock.yaml`, and `pnpm-workspace.yaml`
(frontend-relative) are accepted. `commitlint` ignores exactly that subject
shape and `isAutomatedDependencyMessage` plus `validateAutomatedDependencyCommit`
enforce the file allowlist. Root-only GitHub Actions updates change no frontend
path and pass Commitlint alone. Every other commit keeps strict Commitlint,
trailer, and record rules.

## Canonical acceptance workflow

1. Read the update notes; a major upgrade needs an explicit migration
   assessment before acceptance.
2. Install and validate locally: `pnpm install --frozen-lockfile`,
   `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm quality` in
   `frontend/`.
3. Append a dated progress line to the dependency implementation record, keep
   the Conventional pull request title, and add a descriptive body with the
   `Implementation: IMP-###` trailer.
4. Confirm every required check passes before squash merging; never enable
   auto-merge.

Deferred upgrades are recorded with their technical reason instead of being
merged.

## Nex UI package updates

Nex UI publishes to GitHub Packages under the canonical
`@nexglobalorg/nex-ui` package name with an exact semantic version. GitHub
Packages requires authentication even when the repository or package is public:
local installs use a user-level token with `read:packages`, and CI uses
`GITHUB_TOKEN` with `packages: read` through `NODE_AUTH_TOKEN`. The project
`.npmrc` contains only `@nexglobalorg:registry=https://npm.pkg.github.com` and
`save-exact=true`; never commit tokens or authenticated registry lines.

Before updating, verify the target version is actually published in GitHub
Packages and install it in a clean workspace. As of this record, no
`@nexglobalorg/nex-ui` or obsolete `@gabrielalmeidaflores/nex-ui` version is
published (authenticated probes return 404), so the frozen `@nex-ui/react`
alias to `frontend/vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz` remains the
single migration-blocked artifact. Do not add historical tarballs or use
obsolete package names. Remove the active tarball only after registry-based
installation and a clean-clone build succeed.

## Deferred upgrades

| Update                        | Decision                                                               |
| ----------------------------- | ---------------------------------------------------------------------- |
| Major React runtime upgrade   | Deferred: breaking migration for the consumer application.             |
| Major ESLint upgrade          | Deferred: flat-config and custom plugin compatibility work required.   |
| Major GitHub Actions upgrades | Deferred: pinned action SHAs and workflow steps need migration review. |
