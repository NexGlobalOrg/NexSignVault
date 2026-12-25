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

- Root `.husky/`, `.serena/`, `.vscode/`, `.github/`, `.gitignore`, this file,
  `README.md`, and `Makefile` govern the entire monorepo.
- `frontend/` is the only current JavaScript/TypeScript workspace and owns its
  manifests, lockfile, dependencies, ESLint and TypeScript configuration,
  application code, docs, agents, and skills.
- Root `contracts/` contains canonical language-independent API sources.
  Generated TypeScript belongs in `frontend/packages/contracts/`.
- Keep NexSignVault docs and skills under `frontend/`. Do not create a
  `backend/` directory until backend work is requested.
- Use the root `Makefile` for install, development, lint, typecheck, test,
  build, quality, and contract commands. It delegates to `frontend/` and
  installs with the frozen lockfile; direct pnpm commands run from
  `frontend/`.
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
  and cross-feature dependencies.
- Keep user-facing behavior accessible, localized, and aligned with existing
  architecture.
- Prefer public Nex UI skeleton compositions for predictable pending content.
  NexSignVault owns loading state, accessible labels, and localized copy; do not
  replace cached content during background refresh or expose fake controls.
  Keep ordinary loading feedback in the affected region or action rather than
  duplicating it in a page-level banner; reserve space for pending content.
- Keep randomized response timing inside the mock MSW boundary. Only validated
  mock-mode settings may configure it; production HTTP adapters and deterministic
  unit handlers must not wait.
- Preserve the zero-validation-suppression policy and source documentation
  standard in the linked canonical policies.
- Create or update a frontend-owned implementation record and linked changelog
  entry before substantive work. Follow
  [implementation traceability](frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md)
  for frontend changes, commit trailers, and staged/range validation. Root-only
  commits still use Conventional Commits but do not require a frontend record.
- Documentation comments must explain verified behavior or purpose; a JSDoc
  block, metadata label, or tag alone does not satisfy the standard.
- Update relevant skills, documentation, tests, and Graphify when their
  responsibilities or source relationships change.
- Choose applicable workflows through
  `frontend/.github/skills/SKILL_ACTIVATION.md`.
- Run repository-wide checks through `make repository-check` when changes are
  limited to shared instructions or tooling; use the root `Makefile` for
  technology-independent orchestration.
- Run the smallest relevant checks during implementation and `make quality`
  before completion when feasible; report blockers rather than bypassing gates.

## Canonical policies

- [Quality gates](frontend/docs/engineering/QUALITY_GATES.md)
- [Zero validation suppression](frontend/docs/engineering/ZERO_VALIDATION_SUPPRESSION.md)
- [Source code documentation](frontend/docs/engineering/SOURCE_CODE_DOCUMENTATION.md)
- [Repository hygiene](frontend/docs/engineering/REPOSITORY_HYGIENE.md)
- [Implementation traceability](frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md)
