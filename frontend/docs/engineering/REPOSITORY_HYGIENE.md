# Repository hygiene and Git ignore policy

## Ownership

The root `.gitignore` owns workspace-wide exclusions. Add a nested `.gitignore`
only when a directory has distinct local artifacts; do not repeat root rules.
Repository-wide hooks and Serena configuration live at the root. Their
generated runtime files and machine-local Serena overrides remain ignored;
frontend-specific manifests and tool configuration stay inside `frontend/`.

## Repository-root ownership

The root is a governance and orchestration boundary, not an application. The
physical filesystem validator in
[`check-quality-integrity.mjs`](../../scripts/check-quality-integrity.mjs)
checks every direct entry, including hidden, ignored, untracked, and generated
paths; it does not infer a clean root from Git's file list.

| Root entry           | Repository-wide responsibility                                             |
| -------------------- | -------------------------------------------------------------------------- |
| `.git/`              | Git-managed repository metadata; accepted as a directory or worktree file. |
| `.github/`           | GitHub-required workflows and repository automation.                       |
| `.husky/`            | Git hooks that route validation for the entire monorepo.                   |
| `.gitignore`         | Shared ignore rules for all applications and global generated data.        |
| `.serena/`           | Monorepo project configuration for TypeScript and Go analysis.             |
| `.vscode/`           | Shared editor settings, extension recommendations, tasks, and debugging.   |
| `AGENTS.md`          | Repository-wide engineering and authorization instructions.                |
| `CONTRIBUTING.md`    | Contribution policy shared by all applications.                            |
| `Makefile`           | Delegates developer commands to their owning application.                  |
| `README.md`          | Product purpose, monorepo boundaries, and root command index.              |
| `SECURITY.md`        | GitHub-supported vulnerability reporting policy.                           |
| `agents.config.json` | Registry of justified instruction boundaries.                              |
| `contracts/`         | Canonical language-independent API sources.                                |
| `frontend/`          | Self-contained React application and sole JavaScript workspace.            |
| `graphify-out/`      | Shared code graph and repository-wide impact visualization.                |

`backend/` is optional and is accepted only when it contains `go.mod` and at
least one Go source file. Do not create an empty backend. Frontend-specific
`docs/`, `.github/` customizations, manifests, lockfiles, configs, scripts, dependencies, and
build/test outputs belong under `frontend/`. Any new root exception requires
an explicit architectural reason, a validator allowlist update, and matching
documentation and tests.

## Generated files and reproducibility

Ignore installed dependencies, package-manager caches/logs, generated Husky
runtime files, Serena caches and local overrides, TypeScript build metadata,
`frontend/packages/*/dist/` outputs, and coverage. Do not
ignore manifests or lockfiles:
`frontend/package.json`, `frontend/pnpm-lock.yaml`, and
`frontend/pnpm-workspace.yaml` are required for reproducible installs.

The versioned `frontend/vendor/nex-ui-react-0.8.6.tgz` is a required local
install input while the independently owned Nex UI package has no approved
public distribution. It is an unpublished, verified package build used only
for coordinated local integration; it is not a disposable build output or
permission to import sibling source, publish, or commit without authorization.
Do not substitute an unrelated registry package. Preserve generated contracts under
`frontend/packages/contracts/src/generated/`; only compiler output under
`dist/` is disposable. Do not ignore source tests or visual baselines.

## Environment and credentials

Keep `.env`, environment-specific secrets, private keys, and private
certificate bundles out of Git. Preserve sanitized `.env.example` and
`.env.template` files. The current `.env.demo`, `.env.development`, and
`.env.test` files contain non-secret mock, workspace, and locale configuration
and are explicitly eligible for version control; keep credentials in
developer-local `.env.*.local` files instead.

The checked-in `frontend/.npmrc` contains safe package-manager configuration
only. Keep registry tokens and other authentication data in user-level
configuration or environment variables, never in the project `.npmrc`.

## Graphify and agent knowledge

Keep Graphify's generated graph, report, visualization, manifest, labels, and
root marker eligible for version control because their shared-tracking policy
is not established. Ignore only confirmed transient caches and pending label
state under `graphify-out/`. Never add a blanket directory exclusion without
verifying Git history and the current workflow. Keep `AGENTS.md`, skills,
Graphify instructions, and curated architecture documentation outside the
generated output directory. Follow the
[instruction-governance policy](AGENT_INSTRUCTION_GOVERNANCE.md) for
instruction-file placement.

## Reviewing ignore changes

Inspect the actual build, test, and tool configuration before adding patterns.
Use `git check-ignore -v --no-index <path>` for positive and negative probes,
then inspect `git status --short --ignored` and
`git ls-files -ci --exclude-standard`. Preserve source, tests, contracts,
configuration, docs, hooks, skills, and the vendor tarball. Never use ignore
rules to conceal failing checks or remove files from tracking; do not untrack
or delete existing files without verifying their ownership and purpose.
