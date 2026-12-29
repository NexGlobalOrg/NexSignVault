# Quality gates

Every change type follows the
[mandatory implementation workflow](./implementation-workflow.md). The sections
below define the repository-specific commands that implement its mandatory
validation steps.

`frontend/` is the only pnpm workspace. Run pnpm commands from that directory;
the root `Makefile` provides repository-level delegates and
`make repository-check` validates root-only instruction and tooling changes.

## Canonical commands

- `pnpm lint` — governance, custom plugin build, workspace dependency build, full zero-warning ESLint, Stylelint, and FlowGraph workflow validation.
- `pnpm lint:affected` — graph-backed affected lint via `scripts/shared/affected-module-validation.mjs lint`.
- `pnpm test` — workspace and web unit tests.
- `pnpm test:affected` — affected unit tests via `scripts/shared/affected-module-validation.mjs test`.
- `pnpm typecheck` — workspace dependency build and recursive TypeScript checking.
- `pnpm quality` — comprehensive frontend quality pipeline below; mandatory before closure, merge, or release.
- `pnpm quality:affected` — affected lint, typecheck, tests, and architecture via `scripts/shared/affected-module-validation.mjs quality`.

`pnpm validate:affected` and the `*:incremental` scripts remain compatibility helpers and reuse the same validation cache and affected script. `pnpm quality` is the canonical frontend quality pipeline. It runs suppression
scanner tests, zero-validation-suppression checks, source documentation,
AGENTS and skill-system validation, zero-warning ESLint, formatting,
TypeScript, style and dependency architecture checks, duplicate-code and
dead-code analysis, coverage-enforced unit tests, and the production build.
Unit tests are the only authorized automated testing strategy; the same policy
applies to Nex UI, mock backend packages, custom tooling, and future backend
modules.

The root `Makefile` exposes `install`, `dev`, `lint`, `typecheck`, `test`,
`test-coverage`, `build`, `quality`, `contracts-check`, and `repository-check`
targets, plus matching `frontend-*` targets. All commands delegate to the
frontend workspace; install uses the frozen lockfile. Use `make quality` from
the repository root for the canonical full pipeline and `make contracts-check`
to regenerate, build, and test the API contracts.

`pnpm quality:no-suppressions` (also reached through `pnpm lint` via
`lint:governance`) validates the explicit physical root
allowlist. It enumerates filesystem entries directly, so ignored or hidden
root-level dependencies and build outputs cannot evade the policy. It also
rejects nested `.github` directories outside dependency, generated, and
fixture subtrees; GitHub configuration belongs only to the repository-root
`.github/` boundary. It also requires the repository-wide
`commitlint.config.mjs` and `agents.config.json` at the root, rejects
repository-level configuration duplicated under `frontend/`, verifies canonical
API contract sources in root `contracts/` with generated TypeScript artifacts
in `frontend/packages/contracts/`, rejects duplicated manual OpenAPI or
error-code sources under `frontend/`, keeps frontend documentation, changelog,
and implementation plans under `frontend/`, and rejects frontend pnpm workspace
files inside a future `backend/`.

`pnpm test` runs the workspace's Vitest unit tests.
`pnpm test:coverage` runs every package unit suite and the web application's
unit suite with coverage over all application TypeScript/TSX and governance
scripts. It enforces minimums of 90% statements, 90% lines, 90% functions, and
85% branches without configured source exclusions. `pnpm lint` enforces
test-framework imports through ESLint and repository-wide strategy governance
through `lint:governance`; historical audit prose is not treated as an active
test configuration.

`pnpm lint` begins with `pnpm lint:governance`, which validates frontend
implementation records and their `[Unreleased]` changelog links, then runs the
full `pnpm quality:no-suppressions` repository-integrity scanner. `pnpm quality`
composes `pnpm lint` without repeating that scanner.
`pnpm implementation:validate -- --staged` reads the Git index in the root
pre-commit hook for every commit; that hook also runs `pnpm lint:affected` and
`pnpm test:affected` when frontend files are staged. Pre-push and CI run
comprehensive `pnpm quality`. `commit-msg` always runs Commitlint and
verifies the implementation trailer and staged record update for every commit;
use `pnpm implementation:validate` or `--staged` for the exact snapshot. Pre-push retains the existing quality check; outgoing range validation
requires frontend records only for commits that modify `frontend/`.
GitHub Actions fetches full history, validates the incoming range in the
`quality` job through the centralized `resolveCommitRange` resolver using raw
`BASE_SHA`, `HEAD_SHA`, and `DEFAULT_BRANCH` event values, and then runs
`pnpm quality`.

The observed NexSignVault remote `main` branch is protected by the active
`Protect main` repository ruleset (ID `30705768`) with required `quality` and
`Analyze JavaScript and TypeScript` checks and squash-only merges. Live GitHub
settings remain the source of truth. NexSignVault has no release workflow; do
not infer or create one as part of local traceability validation. See
[implementation traceability](./implementation-traceability.md) for record,commit, and lifecycle requirements.

`pnpm lint` builds the custom ESLint plugin and workspace dependencies, then
runs the full configured ESLint policy and Stylelint over source CSS. This
includes custom semantic-color checks for literal colors, unknown public Nex UI
tokens, and theme-specific selectors/media queries, alongside the source and
declaration-documentation rules.
`pnpm docs:check`
also validates the registered `AGENTS.md` boundaries, instruction placement,
local documentation and skill references, the skill catalog, activation
matrix, metadata, required workflow sections, and 200-physical-line limit.
`pnpm design:check` validates that the canonical UX design governance documents
keep the design quality requirements, the acceptable and unacceptable
composition examples, the existing-pattern inspection step, and the visual
self-review boundary; it does not certify rendered visual quality.
The [instruction-governance policy](agent-governance.md) documents
the registry and inheritance model. The pre-commit and pre-push hooks and the
CI quality workflow run `docs:check`; those hooks also run the broader
repository quality-integrity check. The ESLint Flat Config rejects inline
configuration, and zero-warning linting fails on ignored directives. The
broader quality-integrity scanner also covers comments in excluded/generated
source, CSS, and shell files.

After a clean installation, `prepare` builds the plugin for lint and editor
integration. Run ESLint from `frontend/` or configure an editor externally to
use the `frontend/` workspace and its installed TypeScript SDK; editor-specific
settings are intentionally not stored in the repository.

Root `.serena/project.yml` scopes analysis to the monorepo and configures both
TypeScript and Go language servers. Go analysis requires `gopls` to be
installed; the backend directory is intentionally absent until implementation
begins.

The ESLint policy permits only JSDoc/TSDoc source comments. The independent
`pnpm quality:no-suppressions` integrity check validates actual comment tokens
across repository source, including files ESLint excludes, and ignores
comment-like text inside strings and templates.

The web ESLint policy includes
`nexsignvault/no-cross-feature-private-imports`, which requires public feature
indexes and limits direct adapter bindings to the app composition root.
`pnpm lint:architecture` separately checks package, application, UI, domain,
and adapter dependency direction with dependency-cruiser.
The Stylelint contract is also available directly through
`pnpm lint:styles`; `pnpm test:semantic-colors` tests its shared scanners.

Dead-code analysis runs as `knip --no-suppressions
--treat-config-hints-as-errors`. This analyzes the configured workspace graph
without loading Knip suppression files and fails on stale configuration hints.
The integrity checker rejects Knip ignore options in manifests and config
files; resolve unused-dependency findings through real workspace ownership and
imports instead.

No mandatory check may use optional execution, `continue-on-error`, command
fallbacks, or an ignore mechanism designed to hide findings. See
[zero-validation-suppression.md](./zero-validation-suppression.md).

## Affected-module validation

Use `pnpm lint:affected`, `pnpm test:affected`, or `pnpm quality:affected` (optionally `pnpm quality:affected -- --base <ref>`) during frontend development. `pnpm validate:affected` is a compatibility alias for the quality mode. The command resolves a base (`--base`, `origin/main`, `main`, or `HEAD`) and unions committed branch changes, staged changes, unstaged changes, and untracked files. Changed paths map to workspace packages through package manifests, expanding to all transitive workspace dependents. Root `contracts/` paths map to `@nexsignvault/contracts`; frontend paths outside the packages map to the web application.

The targeted command runs:

- ESLint on the affected package directories (web `src`/`scripts`/`tests` when present).
- Incremental Stylelint validation when CSS files changed.
- Incremental workspace TypeScript checking (`pnpm typecheck`), including workspace dependency builds.
- Full unit tests for directly affected workspace packages and all transitive packages.
- Full web unit tests when a shared package change affects web consumers; otherwise Vitest `related` tests for changed web source files plus directly changed test files.
- The full dependency-cruiser architecture check (`pnpm lint:architecture`).

The command falls back to comprehensive `pnpm quality` when changes touch ESLint/custom-rule configuration, shared TypeScript config, package manifests, lockfiles, dependency versions, validation/tooling scripts, hooks/CI, governance or documentation ownership paths, or unmapped paths; it also falls back when Git or workspace graph inspection fails. When an affected module cannot be determined reliably, comprehensive validation runs instead of skipping checks.

Limitations: workspace graph expansion is reliable for declared package dependencies but cannot see dynamic imports, external package internals, generated code, or every semantic public API effect. `vitest related` cannot see tests without a static module edge. The affected command is for development feedback only; comprehensive `pnpm quality` remains mandatory before final implementation closure, merge, or release.

## GitHub Actions workflows

Root workflows pin every third-party action to a 40-character commit SHA with a
`# vN` version comment, declare explicit top-level and job-level
`permissions`, set `timeout-minutes` on every job, run on `ubuntu-latest`, and
cancel superseded runs through `concurrency`. `actions/checkout` v7,
`actions/setup-node` v7, `pnpm/action-setup` v6, and `github/codeql-action` v4
run on the current Node runtime. `scripts/governance/validate-quality-integrity.test.mjs`
asserts this policy during `pnpm quality`; actionlint is the recommended local
linter for workflow syntax. Also test whether GitHub matches with fake Node.js
runtime — all actions must be Node 24-compatible.

## Canonical lint responsibilities

`pnpm lint` is the single static entry point: implementation governance and
quality integrity, the custom ESLint plugin build, workspace package builds,
zero-warning ESLint, Stylelint, agents and skills checks, design governance,
dependency-cruiser architecture,
duplicate-code detection, and Knip dead-code analysis. `docs:check` delegates to `pnpm lint`. `pnpm quality` stays
authoritative and no longer repeats those commands: it runs
`quality:no-suppressions`, `lint`, formatting, typecheck, coverage, the
production build, and mock-isolation verification.

`pnpm lint:affected` and `pnpm test:affected` remain the scoped development
commands; configuration, shared tooling, governance, and unmapped changes
still fall back to comprehensive validation. Use `pnpm lint` for all static
checks and `pnpm quality` before final closure.

## FlowGraph workflow validation

FlowGraph validation is centralized at the workspace/organization level using
the pinned native CLI and runtime/canonical parity checks. NexSignVault has no
`.flowgraph` directory or FlowGraph dependency, so its quality gates do not
require OpenCode, FlowGraph, or a sibling workspace. See
[workflow automation](./implementation-traceability.md).

## Code quality policy

Quality findings must be resolved at their root cause. Do not hide, bypass,
ignore, suppress, or weaken findings through comments, configuration, skipped
tests, artificial entry points, reduced thresholds, optional commands, or
success-shaped fallbacks.

Use strict TypeScript, zero-warning ESLint, tested architectural boundaries,
and meaningful documentation. Preserve business behavior and public contracts.
If a genuine tool incompatibility cannot be fixed without changing centralized
policy, report evidence and request approval before changing it.

Declare each external dependency in the workspace that directly imports or
executes it. When Knip reports a dependency as unused, inspect its owning
manifest and trace imports with `pnpm exec knip --trace-dependency <name>`;
never add an artificial import or `ignoreDependencies` entry to retain it.

See [zero-validation-suppression.md](./zero-validation-suppression.md),
[source-code-documentation.md](./source-code-documentation.md), and
[quality-gates.md](./quality-gates.md).
