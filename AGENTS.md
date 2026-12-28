# NexSignVault repository instructions

## Inheritance and authority

Read this file and every `AGENTS.md` from the repository root through the
directory being changed. Applicable instructions accumulate; do not rely on an
assumed precedence order or on links being loaded automatically. Local rules
may specialize this guidance but must not weaken repository-wide requirements.

The [instruction-governance policy](frontend/docs/engineering/AGENT_INSTRUCTION_GOVERNANCE.md)
records verified discovery behavior, registered boundaries, and maintenance
rules.

## Repository ownership

- Root `.husky/`, `.serena/`, `.vscode/`, `.github/`, `.gitignore`, repository-specific `opencode.jsonc`, `commitlint.config.mjs`,
  `CONTRIBUTING.md`, `SECURITY.md`, this file, `README.md`, and `Makefile` govern the entire monorepo.
- FlowGraph delivery workflows are centralized in `nex-workspace/.flowgraph`,
  with a sanitized canonical copy in the organization staging; see
  [workflow automation](frontend/docs/engineering/WORKFLOW_AUTOMATION.md).
  NexSignVault has no `.flowgraph` directory or FlowGraph dependency and its
  quality gates remain independent of OpenCode/FlowGraph. Each repository keeps
  its own branch, commits, PR, review, CI, owner-controlled manual merge, and
  separate post-merge governance.
- Shared OpenCode orchestration settings live in global/workspace configuration;
  repository `opencode.jsonc` retains only repository-specific skills (and
  optional project-specific MCP integrations).
- `frontend/` is the only current JavaScript/TypeScript workspace and owns its
  manifests, lockfiles, dependencies, scripts, lint/type/build configuration,
  application source, packages (including the mock backend), tests, `docs/`,
  `CHANGELOG.md`, and implementation plans.
- Root `.github/` owns repository-wide GitHub configuration, including CI
  workflows, Copilot instructions, custom agent profiles, and skills.
- Root `contracts/` contains canonical language-independent API sources.
  `frontend/packages/contracts/` owns generated TypeScript types, runtime
  validation-facing constraints, generation scripts, and tests derived from
  those sources; do not duplicate manually maintained API contracts under
  `frontend/`.
- A future `backend/` owns equivalent backend-specific source, dependencies,
  tests, documentation, and configuration. Do not create a `backend/` directory
  until backend work is requested.
- Keep NexSignVault frontend documentation, changelog, and implementation plans
  under `frontend/`; repository-owned agents and skills live under root
  `.github/`. Add `AGENTS.md` files only where a directory has genuinely
  localized instructions.
- Use the root `Makefile` for install, development, lint, typecheck, test,
  build, quality, and contract commands. It delegates to `frontend/` and
  installs with the frozen lockfile; direct pnpm commands run from
  `frontend/`.
- Pin every GitHub Actions workflow dependency to a 40-character commit SHA
  with a `# vN` version comment, keep explicit top-level and job-level
  `permissions`, `timeout-minutes`, `concurrency`, and `ubuntu-latest` jobs,
  and verify workflow syntax with actionlint before merging.
- Keep root entries to the documented governance/orchestration allowlist.
  `make quality` checks actual filesystem entries, including ignored and
  hidden files. Update the validator, its tests, and repository hygiene docs
  together when an architectural exception is approved.
- Open the repository root in VS Code. Root workspace settings direct ESLint
  and TypeScript to the frontend configuration; Serena indexes the monorepo
  with TypeScript and Go language-server support.

## Engineering requirements

- Unit testing is the only authorized automated testing strategy across Nex
  UI, NexSignVault, frontend packages, mock backends, custom tooling, and future
  backend modules. Do not add E2E, integration, browser automation, visual
  regression, screenshot comparison, or acceptance suites without explicit
  user authorization to change this policy.
- Preserve package and feature boundaries; use public exports for cross-package
  and cross-feature dependencies. The canonical published Nex UI coordinate is
  `@nexglobalorg/nex-ui` from GitHub Packages with an exact version and
  authenticated install; follow
  [package release consumption](.github/skills/repository-release-validation/SKILL.md).
  Until that package is published and a registry-based clean-clone install is
  demonstrated, the frozen `@nex-ui/react` alias to the single active
  `frontend/vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz` artifact remains the
  documented exception; do not add obsolete package names, additional tarballs,
  credentials, or a sibling Nex UI checkout.
- Keep user-facing behavior accessible, localized, and aligned with existing
  architecture.
- Use UTC RFC 3339 timestamps with a literal `Z` for absolute instants across
  contracts, API, persistence, and mocks; preserve date-only `YYYY-MM-DD`
  calendar values without timezone conversion; render local presentation time
  only through shared locale + IANA timezone utilities. Follow the
  [UTC and timezone policy](frontend/docs/engineering/UTC_AND_TIMEZONE.md).
- Prefer public Nex UI skeleton compositions for predictable pending content.
  NexSignVault owns loading state, accessible labels, and localized copy; do not
  replace cached content during background refresh or expose fake controls.
  Keep ordinary loading feedback in the affected region or action rather than
  duplicating it in a page-level banner; reserve space for pending content.
- Keep randomized response timing inside the mock MSW boundary. Only validated
  mock-mode settings may configure it; production HTTP adapters and deterministic
  unit handlers must not wait.
- Every asynchronous API operation must expose loading feedback derived from
  its actual pending promise: skeletons matching loaded geometry for initial
  reads/new query keys, preserved cached content and busy state for background
  revalidation, loading indicators and duplicate-submission guards on actions,
  and distinct loading, success, empty, and error states. Never fabricate
  loading with frontend timers; follow the mandatory loading-state standard in
  [async feedback](frontend/docs/engineering/ASYNC_FEEDBACK.md).
- Preserve the zero-validation-suppression policy and source documentation
  standard in the linked canonical policies.
- Every implementation, bug fix, refactor, documentation change, dependency
  change, and configuration change follows the
  [mandatory implementation workflow](frontend/docs/engineering/IMPLEMENTATION_WORKFLOW.md).
  Create and validate a frontend-owned implementation record and linked
  changelog entry before edits; execute applicable skills, lint, affected unit
  tests, type checks, and build/architecture checks; correct every finding;
  record actual results; and create atomic Conventional Commits with the
  implementation trailer.
- Follow
  [implementation traceability](frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md)
  for record lifecycle, commit trailers, staged validation, and CI ranges.
- Pull requests land on `main` as squash commits whose subject and body are
  the pull request title and body. Title the pull request with the
  Conventional Commit header, end its body with one
  `Implementation: IMP-###` trailer per changed record, and keep every body
  line within 100 characters; `.github/PULL_REQUEST_TEMPLATE.md` carries the
  contract and the root `quality` workflow validates the message.
- Documentation comments must explain verified behavior or purpose; a JSDoc
  block, metadata label, or tag alone does not satisfy the standard.
- Update relevant skills, documentation, tests, and Graphify when their
  responsibilities or source relationships change. The repository-root
  `graphify-out/` is the single canonical graph artifact covering `contracts/`,
  `frontend/`, root governance, and future `backend/` sources. Run
  `make graphify` / `graphify update .` from the repository root, or
  `graphify update ..` from `frontend/`; do not create nested graph outputs.
- Choose applicable workflows through
  `.github/skills/SKILL_ACTIVATION.md`.
- Run repository-wide checks through `make repository-check` when changes are
  limited to shared instructions or tooling; use the root `Makefile` for
  technology-independent orchestration.
- Run the smallest relevant checks during implementation and `make quality`
  before completion when feasible; report blockers rather than bypassing gates.
- Use `pnpm lint:affected` and `pnpm test:affected` while developing, `pnpm lint`
  for every static validation, and the complete `pnpm quality` before final
  completion; preserve coverage thresholds, correct failures instead of
  suppressing them, and report the actual commands you executed.

## Canonical policies

- [Quality gates](frontend/docs/engineering/QUALITY_GATES.md)
- [Zero validation suppression](frontend/docs/engineering/ZERO_VALIDATION_SUPPRESSION.md)
- [Source code documentation](frontend/docs/engineering/SOURCE_CODE_DOCUMENTATION.md)
- [Repository hygiene](frontend/docs/engineering/REPOSITORY_HYGIENE.md)
- [Implementation traceability](frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md)
- [UTC and timezone policy](frontend/docs/engineering/UTC_AND_TIMEZONE.md)
- [Mandatory implementation workflow](frontend/docs/engineering/IMPLEMENTATION_WORKFLOW.md)

- Implementation lifecycle states are `PLANNED`, `IN_PROGRESS`, `LOCALLY_VALIDATED`, `AWAITING_DELIVERY`, `BLOCKED`, and `COMPLETED`; `LOCALLY_VALIDATED` requires unit-test and quality evidence, `AWAITING_DELIVERY` requires a recorded pending delivery action or blocker, `BLOCKED` requires the precise blocker and resolution action, and `COMPLETED` requires observed delivery and post-merge evidence. Strict prospective sequencing applies to the current IMP-### records; later active/completed work requires documented non-circular remediation of every earlier active blocker. See `frontend/docs/engineering/IMPLEMENTATION_WORKFLOW.md`.

- Workspace FlowGraph delivery automation uses existing Nex agents and unchanged Ralph-Coordinator for objective/repository/dependency/skill discovery, independent plan validation and approval, implementation, independent implementation review, canonical local quality, `AWAITING_DELIVERY` record readiness, Git delivery, PR validation/required checks and completion ready for owner-controlled manual merge. Delivery never merges, auto-merges, enqueues merges or bypasses repository protections, hooks and required checks; post-merge verification and safe local synchronization are a separate explicitly invoked workflow, and records remain `AWAITING_DELIVERY` until observed owner merge and post-merge evidence.
