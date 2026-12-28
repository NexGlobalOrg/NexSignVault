# Repository hygiene and Git ignore policy

## Ownership

The root `.gitignore` owns workspace-wide exclusions. Add a nested `.gitignore`
only when a directory has distinct local artifacts; do not repeat root rules.
Repository-wide hooks and Serena configuration live at the root. Their
generated runtime files and machine-local Serena overrides remain ignored;
frontend-specific manifests and tool configuration stay inside `frontend/`.

## Monorepo ownership boundaries

NexSignVault separates repository governance from application ownership so
future applications can be added without duplicating policy or contracts.

- **Repository root** owns governance and repository-specific configuration:
  `.github/` workflows, instructions, agents, and skills; `.husky/` Git hooks;
  `.vscode/` and `.serena/` shared tooling; `commitlint.config.mjs`;
  `agents.config.json`; root `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, and
  `SECURITY.md`; `Makefile`; and shared language-independent API contracts under
  `contracts/`.
- **Frontend** owns the application: `frontend/src/`, workspace packages
  including the `frontend/packages/mock-backend/` mock backend, dependencies and
  lockfiles, frontend-specific scripts and lint/tool configuration, frontend
  tests, `frontend/docs/` (including architecture documentation and
  implementation plans), `frontend/CHANGELOG.md`, and frontend build
  configuration.
- **Future backend** owns equivalent backend-specific source, dependencies,
  tests, documentation, and configuration under `backend/`. Do not create an
  artificial `backend/` directory before implementation begins; it is accepted
  only when it contains `backend/go.mod` and at least one Go source file.
- **Shared contracts** live only in repository-root `contracts/` as
  language-independent OpenAPI and error-code sources.
  `frontend/packages/contracts/` owns generated TypeScript types, runtime
  constraint helpers, validation-facing consumers, generation scripts, and
  tests that derive from those sources. Manually maintained OpenAPI documents
  or error-code catalogs must not be duplicated under `frontend/`.

Keep `AGENTS.md` files only where a directory has genuinely localized
instructions, such as a workspace package, feature module, tooling directory,
or contract source boundary. Do not add instruction files to arbitrary
directories.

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
| `opencode.jsonc`     | Root repository-specific OpenCode discovery configuration pointing at canonical `.github/skills/`.               |
| `contracts/`         | Canonical language-independent API sources.                                                                      |
| `frontend/`          | Self-contained React application and sole JavaScript workspace.                                                  |
| `graphify-out/`      | Shared code graph and repository-wide impact visualization.                                                      |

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

### Repository-wide configuration ownership

Repository-wide configuration lives at the repository root: `.github/` (workflows,
instructions, agents, skills, templates, Dependabot), `.husky/` (Git hooks),
`.vscode/` (editor settings), `.serena/` (code intelligence),
`.flowgraph/` (OpenCode FlowGraph workflows), `opencode.jsonc`, `agents.config.json`,
`commitlint.config.mjs`, `Makefile`, and `.gitignore`. Git hooks and the
governance scripts invoke `pnpm exec commitlint` from `frontend/` so the
frontend-managed dependency is used while the root configuration is discovered;
no root `package.json` or root `node_modules` is created for tooling.

Frontend-owned configuration stays under `frontend/`: `package.json`,
`pnpm-lock.yaml`, `pnpm-workspace.yaml`, `node_modules`, `.npmrc`,
`eslint.config.mjs`, `tsconfig*.json`, `vite.config.ts`, `vitest*.ts`,
`.stylelintrc.json`, `.prettierignore`, `.jscpd.json`,
`.dependency-cruiser.mjs`, `tsdoc.json`, package configuration, and the
sanitized `.env` files (`demo`, `development`, `test`, `example`). Skill
reference documents live beside their skill under
`.github/skills/<name>/references/`, not under `frontend/skills/`.

The quality-integrity validator allows repository-specific root `opencode.jsonc`,
requires the repository-wide `commitlint.config.mjs` and `agents.config.json` at
the root, rejects repository configuration duplicated under `frontend/`
(`.github`, `.husky`, `.vscode`, `.serena`, `.flowgraph`, `skills`,
`commitlint.config.*`, or `agents.config.json`), and rejects product-local
`.flowgraph` directories and shared OpenCode orchestration keys. It also
requires canonical contract sources in root `contracts/` and generated contract
artifacts in `frontend/packages/contracts/`, rejects repository tooling inside
root `contracts/`, rejects manually duplicated OpenAPI or error-code sources
under `frontend/`, prevents frontend documentation, changelog, and
implementation plans from moving to the root, and rejects frontend pnpm
workspace files inside `backend/`.

## Artifact ownership and retention

| Category                                                               | Tracked                                                     | Ignored or cleanup-only                                  | Owner                    |
| ---------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------- | ------------------------ |
| Source, tests, configs, docs, skills, hooks                            | Yes                                                         | No                                                       | Frontend workspace       |
| Manifests and `pnpm-lock.yaml`                                         | Yes                                                         | No                                                       | Frontend workspace       |
| Build output, coverage, test reports, TypeScript metadata              | No                                                          | Ignore and delete                                        | Build and quality owners |
| Dependencies and package-manager state                                 | No                                                          | Ignore and delete                                        | Local developer          |
| Environment files and credentials                                      | Sanitized templates and explicit non-secret demo files only | Ignore local secrets and delete                          | Local developer          |
| Canonical Graphify core outputs (`graphify-out/`)                      | Yes                                                         | Retain shared impact artifacts                           | Repository governance    |
| Dated Graphify snapshots (`graphify-out/YYYY-MM-DD/`)                  | No                                                          | Ignore and remove after owner-authorized history reset   | Repository governance    |
| Graphify caches, build state, pending labels, partition cache          | No                                                          | Ignore and delete                                        | Local developer          |
| README screenshots                                                     | Yes                                                         | Retain intentional assets                                | Documentation owner      |
| Canonical contracts (`contracts/openapi/`, `contracts/errors/`)        | Yes                                                         | Never duplicate under frontend                           | Repository governance    |
| Generated contracts (`frontend/packages/contracts/src/generated/`)     | Yes                                                         | Regenerate from root contracts                           | Frontend contract owner  |
| Frontend docs, changelog, and implementation plans                     | Yes                                                         | Never relocate to repository root                        | Frontend workspace       |
| Serialized `.vscode/` and `.serena/` configuration                     | Yes                                                         | Retain shared configuration                              | Repository governance    |
| Single active `frontend/vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz` | Yes                                                         | Delete obsolete historical tarballs; ignore new archives | Repository governance    |
| FlowGraph runtime state (`.flowgraph/state/`)                          | No                                                          | Ignore and delete                                        | Local developer          |
| Temporary screenshots, archives, and logs                              | No                                                          | Ignore and delete                                        | Local developer          |

## Generated files and reproducibility

Ignore installed dependencies, package-manager caches/logs, generated Husky
runtime files, Serena caches and local overrides, TypeScript build metadata,
`frontend/packages/*/dist/` outputs, and coverage. Do not
ignore manifests or lockfiles:
`frontend/package.json`, `frontend/pnpm-lock.yaml`, and
`frontend/pnpm-workspace.yaml` are required for reproducible installs.

The legacy `frontend/vendor/` Nex UI baseline is now exactly one frozen,
migration-blocked artifact: `gabrielalmeidaflores-nex-ui-0.13.0.tgz`. The 34
obsolete historical tarballs were removed from the worktree, while Git history
remains intact. Official publication of `@nexglobalorg/nex-ui` is currently
absent from GitHub Packages, so the active artifact remains until a registry
install and clean-clone build are demonstrated. Do not add, refresh, or replace
vendored tarballs, and reject obsolete `@gabrielalmeidaflores/nex-ui` or
historical `@nex-ui/react` archive coordinates outside this active exception.
The baseline is not a disposable build output or permission to import sibling
source, publish, or commit credentials. Preserve generated contracts under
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

Repository-root `graphify-out/` is the single canonical Graphify artifact
location. Its graph covers `contracts/`, `frontend/`, root governance, and future
`backend/` sources as repository-relative path scopes. Keep the generated graph,
report, visualization, manifest, labels, and root marker eligible for version
control. `frontend/graphify-out/` was a redundant frontend-only subset and is
removed from tracking; nested `/*/graphify-out/` directories are ignored and
rejected by validation so separate generated reports cannot drift.

Ignore only confirmed transient caches, build state, partition cache, and
pending label state under `graphify-out/`. Dated snapshots are ignored by
default and were removed during the owner-authorized engineering-history reset.
Add one deliberately only when a current audit retention requirement exists,
document its purpose, and stage it explicitly. Never add a blanket exclusion for
the canonical root `graphify-out/`.
Keep `AGENTS.md`, skills, Graphify instructions, and curated architecture
documentation outside the generated output directory. Follow the
[instruction-governance policy](AGENT_INSTRUCTION_GOVERNANCE.md) for
instruction-file placement.

Generate and check the graph from the repository root with `make graphify` or
`graphify update .`, then `graphify check-update .`; from `frontend/`, run
`graphify update ..` and `graphify check-update ..` so output still lands in the
canonical root directory.

## Temporary files and safe cleanup

Temporary root screenshots, package archives, and logs stay out of Git.
Graphify caches and transient build state are ignored under root
`graphify-out/`; canonical Graphify core outputs remain tracked, while dated
snapshots stay ignored unless deliberately retained. Do not use broad directory exclusions that hide source,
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
rm -rf graphify-out/cache
rm -f graphify-out/.graphify_build_state.json \
  graphify-out/.graphify_partition_cache.json \
  graphify-out/.graphify_labels.pending.json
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

## Permanent structure enforcement

The quality-integrity, agent-instruction, skill-structure and monorepo-ownership
validators enforce the repository layout in `pnpm lint` / `pnpm quality`:

- root owns `.github/` and workflows, `.github/agents` and `.github/skills`,
  `.husky/`, `.serena/`, `.vscode/`, `contracts/`, root
  governance/instructions, `Makefile` and root configuration;
- `frontend/` owns source, packages, pnpm dependencies/lockfiles, build/lint
  config, scripts, tests, documentation, CHANGELOG and implementation plans;
- a future `backend/` follows the same application ownership model and cannot
  duplicate frontend pnpm workspace files;
- root `node_modules`, root frontend manifests/lockfiles, obsolete config paths,
  nested `.github` directories, duplicate/misplaced skills, root frontend docs
  or plans, and prohibited generated artifacts are rejected.

Dependencies, generated outputs, approved contracts, the active legacy vendor
artifact, sanitized environment files and legitimate fixtures are explicitly
exempted where appropriate. Existing positive and negative validator tests are
the executable contract; do not add duplicate validators or move frontend docs/
changelog/plans to the root.
