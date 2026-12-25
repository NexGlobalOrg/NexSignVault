# Quality gates

`frontend/` is the only pnpm workspace. Run pnpm commands from that directory;
the root `Makefile` provides repository-level delegates and
`make repository-check` validates root-only instruction and tooling changes.
`pnpm quality` is the canonical frontend quality pipeline. It runs suppression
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

`pnpm quality:no-suppressions` also validates the explicit physical root
allowlist. It enumerates filesystem entries directly, so ignored or hidden
root-level dependencies and build outputs cannot evade the policy.

`pnpm test` runs the workspace's Vitest unit tests.
`pnpm test:coverage` runs every package unit suite and the web application's
unit suite with coverage over all application TypeScript/TSX and governance
scripts. It enforces minimums of 90% statements, 90% lines, 90% functions, and
85% branches without configured source exclusions. `pnpm lint` enforces
test-framework imports through ESLint and repository-wide strategy governance
through `lint:governance`; historical audit prose is not treated as an active
test configuration.

`pnpm lint` begins with `pnpm lint:governance`, which validates frontend
implementation records and their `[Unreleased]` changelog links.
`pnpm implementation:validate -- --staged` reads the Git index for frontend
changes in the root pre-commit hook. `commit-msg` always runs Commitlint and
verifies the implementation trailer only when the commit changes frontend
paths. Pre-push retains the existing quality check; outgoing range validation
requires frontend records only for commits that modify `frontend/`.
GitHub Actions fetches full history,
validates the incoming range in the `quality` job, and then runs
`pnpm quality`.

The NexSignVault remote currently has no default branch or ruleset. CI
validation is therefore a repository workflow check, not a configured
required-merge protection. NexSignVault has no release workflow; do not infer
or create one as part of local traceability validation. See
[implementation traceability](./IMPLEMENTATION_TRACEABILITY.md) for record,
commit, and lifecycle requirements.

`pnpm lint` builds the custom ESLint plugin and workspace dependencies, then
runs the full configured ESLint policy and Stylelint over source CSS. This
includes custom semantic-color checks for literal colors, unknown public Nex UI
tokens, and theme-specific selectors/media queries, alongside the source and
declaration-documentation rules.
`pnpm docs:check`
also validates the registered `AGENTS.md` boundaries, instruction placement,
local documentation and skill references, and the skill catalog, activation
matrix, metadata, required workflow sections, and 200-physical-line limit.
The [instruction-governance policy](AGENT_INSTRUCTION_GOVERNANCE.md) documents
the registry and inheritance model. The pre-commit and pre-push hooks and the
CI quality workflow run `docs:check`; those hooks also run the broader
repository quality-integrity check. The ESLint Flat Config rejects inline
configuration, and zero-warning linting fails on ignored directives. The
broader quality-integrity scanner also covers comments in excluded/generated
source, CSS, and shell files.

After a clean installation, `prepare` builds the plugin so VS Code's ESLint
integration can load the canonical Flat Config. Open the repository root as
the VS Code workspace; root `.vscode/settings.json` pins ESLint's working
directory and TypeScript SDK to `frontend/`.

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
[ZERO_VALIDATION_SUPPRESSION.md](./ZERO_VALIDATION_SUPPRESSION.md).
