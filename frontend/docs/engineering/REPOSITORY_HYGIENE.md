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
[`validate-quality-integrity.mjs`](../../scripts/governance/validate-quality-integrity.mjs)
checks every direct entry, including hidden, ignored, untracked, and generated
paths; it does not infer a clean root from Git's file list.

| Root entry           | Repository-wide responsibility                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `.git/`              | Git-managed repository metadata; accepted as a directory or worktree file.                                       |
| `.github/`           | Repository-root GitHub configuration: workflows, instructions, custom agents, skills, templates, and automation. |
| `.husky/`            | Git hooks that route validation for the entire monorepo.                                                         |
| `.gitignore`         | Shared ignore rules for all applications and global generated data.                                              |
| `.serena/`           | Monorepo project configuration for TypeScript and Go analysis.                                                   |
| `.vscode/`           | Shared editor settings, extension recommendations, tasks, and debugging.                                         |
| `AGENTS.md`          | Repository-wide engineering and authorization instructions.                                                      |
| `CONTRIBUTING.md`    | Contribution policy shared by all applications.                                                                  |
| `Makefile`           | Delegates developer commands to their owning application.                                                        |
| `README.md`          | Product purpose, monorepo boundaries, and root command index.                                                    |
| `SECURITY.md`        | GitHub-supported vulnerability reporting policy.                                                                 |
| `agents.config.json` | Registry of justified instruction boundaries.                                                                    |
| `contracts/`         | Canonical language-independent API sources.                                                                      |
| `frontend/`          | Self-contained React application and sole JavaScript workspace.                                                  |
| `graphify-out/`      | Shared code graph and repository-wide impact visualization.                                                      |
| `.flowgraph/`        | Project-local OpenCode FlowGraph workflow definitions; runtime state lives in the ignored `.flowgraph/state/`.   |

`backend/` is optional and is accepted only when it contains `go.mod` and at
least one Go source file. Do not create an empty backend. Frontend-specific
`docs/`, manifests, lockfiles, configs, scripts, dependencies, and build/test
outputs belong under `frontend/`. All GitHub-specific configuration, including
workflows, project instructions, custom agents, skills, templates, and
Dependabot, lives in repository-root `.github/`. Nested `.github` directories
outside dependency, generated, and fixture subtrees are rejected by the
quality-integrity validator. Any new root exception requires an explicit
architectural reason, a validator allowlist update, and matching documentation
and tests.

## Artifact ownership and retention

| Category                                                           | Tracked                                                     | Ignored or cleanup-only                                | Owner                    |
| ------------------------------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------ | ------------------------ |
| Source, tests, configs, docs, skills, hooks                        | Yes                                                         | No                                                     | Frontend workspace       |
| Manifests and `pnpm-lock.yaml`                                     | Yes                                                         | No                                                     | Frontend workspace       |
| Build output, coverage, test reports, TypeScript metadata          | No                                                          | Ignore and delete                                      | Build and quality owners |
| Dependencies and package-manager state                             | No                                                          | Ignore and delete                                      | Local developer          |
| Environment files and credentials                                  | Sanitized templates and explicit non-secret demo files only | Ignore local secrets and delete                        | Local developer          |
| Graphify core outputs and dated snapshots                          | Yes                                                         | Retain shared impact artifacts                         | Repository governance    |
| Graphify caches, build state, pending labels, partition cache      | No                                                          | Ignore and delete                                      | Local developer          |
| README screenshots                                                 | Yes                                                         | Retain intentional assets                              | Documentation owner      |
| Generated contracts (`frontend/packages/contracts/src/generated/`) | Yes                                                         | Regenerate from root contracts                         | Contract owner           |
| Serialized `.vscode/` and `.serena/` configuration                 | Yes                                                         | Retain shared configuration                            | Repository governance    |
| Frozen `frontend/vendor/*.tgz` baseline                            | Yes                                                         | Retain migration-blocked baseline; ignore new archives | Repository governance    |
| FlowGraph runtime state (`.flowgraph/state/`)                      | No                                                          | Ignore and delete                                      | Local developer          |
| Temporary screenshots, archives, and logs                          | No                                                          | Ignore and delete                                      | Local developer          |

## Generated files and reproducibility

Ignore installed dependencies, package-manager caches/logs, generated Husky
runtime files, Serena caches and local overrides, TypeScript build metadata,
`frontend/packages/*/dist/` outputs, and coverage. Do not
ignore manifests or lockfiles:
`frontend/package.json`, `frontend/pnpm-lock.yaml`, and
`frontend/pnpm-workspace.yaml` are required for reproducible installs.

The legacy `frontend/vendor/` Nex UI tarball baseline is a frozen,
migration-blocked exception while official GitHub Packages publication and the
IMP-0052 migration are pending. Do not add, refresh, or replace vendored
tarballs; consume only an explicitly pinned published
`@gabrielalmeidaflores/nex-ui` release from GitHub Packages once available. The
baseline is not a disposable build output or permission to import sibling
source, publish, or commit. Preserve generated contracts under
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

Keep Graphify's generated graph, report, visualization, manifest, labels, root
marker, and dated snapshots eligible for version control because their
shared-tracking policy is not established. Ignore only confirmed transient
caches, build state, partition cache, and pending label state under both root
`graphify-out/` and `frontend/graphify-out/`. Never add a blanket directory exclusion without
verifying Git history and the current workflow. Keep `AGENTS.md`, skills,
Graphify instructions, and curated architecture documentation outside the
generated output directory. Follow the
[instruction-governance policy](AGENT_INSTRUCTION_GOVERNANCE.md) for
instruction-file placement.

## Temporary files and safe cleanup

Temporary root screenshots, package archives, and logs stay out of Git.
Graphify caches and transient build state are ignored at both the repository
root and `frontend/graphify-out/`; Graphify core outputs and dated snapshots
remain tracked. Do not use broad directory exclusions that hide source,
contracts, docs, generated contracts, shared configuration, or the vendor
baseline.

Run cleanup commands from the repository root. They target only generated or
ignored paths and never delete tracked source, tests, contracts, docs, or
intentional assets:

```sh
rm -rf frontend/node_modules frontend/dist frontend/coverage \
  frontend/packages/*/dist frontend/storybook-static frontend/test-results \
  frontend/playwright-report
rm -f frontend/tsconfig.tsbuildinfo frontend/*.tgz ./*.tgz ./*.log
rm -f ./.playwright-*.png ./playwright-*.png
rm -rf graphify-out/cache frontend/graphify-out/cache
rm -f graphify-out/.graphify_build_state.json \
  graphify-out/.graphify_partition_cache.json \
  graphify-out/.graphify_labels.pending.json \
  frontend/graphify-out/.graphify_build_state.json \
  frontend/graphify-out/.graphify_partition_cache.json \
  frontend/graphify-out/.graphify_labels.pending.json
pnpm --dir frontend install --frozen-lockfile
```

Never use `git clean -fdX` across the repository; it can remove intentional
local configuration or retained untracked assets.

## Reviewing ignore changes

Inspect the actual build, test, and tool configuration before adding patterns.
Use `git check-ignore -v --no-index <path>` for positive and negative probes,
then inspect `git status --short --ignored` and
`git ls-files -ci --exclude-standard`. Preserve source, tests, contracts,
configuration, docs, hooks, skills, and the vendor tarball. Never use ignore
rules to conceal failing checks or remove files from tracking; do not untrack
or delete existing files without verifying their ownership and purpose.
