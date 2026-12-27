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
   `Implementation: IMP-####` trailer.
4. Confirm every required check passes before squash merging; never enable
   auto-merge.

Deferred upgrades are recorded with their technical reason instead of being
merged.

## Deferred upgrades

| Update                        | Decision                                                               |
| ----------------------------- | ---------------------------------------------------------------------- |
| Major React runtime upgrade   | Deferred: breaking migration for the consumer application.             |
| Major ESLint upgrade          | Deferred: flat-config and custom plugin compatibility work required.   |
| Major GitHub Actions upgrades | Deferred: pinned action SHAs and workflow steps need migration review. |
