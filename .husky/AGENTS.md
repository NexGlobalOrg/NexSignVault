# Repository Git hooks

## Responsibility

These root hooks govern Git operations for the entire NexSignVault monorepo.
They keep Node.js dependencies in `frontend/` and route frontend-specific
validation only when staged or outgoing commits change `frontend/`.

## Workflow

- Keep hooks executable, deterministic, and limited to validation.
- Use `frontend/` as the working directory for pnpm, Commitlint, and
  repository-governance commands. The repository-wide `commitlint.config.mjs`
  lives at the repository root and is resolved through Commitlint's supported
  configuration lookup; its dependencies remain owned by `frontend/`.
- Run repository-wide ownership, instruction, and formatting checks for
  root-only changes; run frontend implementation and quality checks when
  frontend paths are affected.
- Keep pre-push quality checks unit-only and preserve outgoing-range
  validation.

## Constraints

- Do not add a root package manifest, root dependencies, or root
  `node_modules`.
- Do not bypass, suppress, stage, or discard validation results.
- Keep application-specific commands behind the root `Makefile` when an
  interactive or CI entry point is needed.

- Enforce the [mandatory implementation workflow](../frontend/docs/engineering/IMPLEMENTATION_WORKFLOW.md): staged plan/changelog validation, formatting, documentation/agent/skill checks, Commitlint, implementation trailer validation, and full quality on pre-push. Every change type uses the same plan and trailer contract.
