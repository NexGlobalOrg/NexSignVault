---
name: repository-compliance
description: Audit repository-wide NexSignVault requirements against implementation, enforcement, and verifiable evidence.
---

# Repository compliance

## When to activate

Use this workflow for a comprehensive audit of repository architecture,
engineering, documentation, testing, security, or quality requirements. Do not
use it for a single localized review that can be completed from a small set of
files.

## Prerequisites

Read root and frontend AGENTS.md files, `.agents/AGENTS.md`, `frontend/docs/engineering` policies, `.agents/skills` catalog, `agents.config.json`, workflows, hooks, and configuration files.

## Implementation workflow

1. Read the root `AGENTS.md` and each applicable instruction file along the
   target paths; do not assume every client discovers nested files
   automatically. Consult
   `docs/engineering/AGENT_INSTRUCTION_GOVERNANCE.md` when instruction
   boundaries or inheritance are in scope.
2. Inventory requirements from architecture contracts, engineering standards,
   workspace manifests, every `.gitignore`, ESLint and other tool configuration,
   CI, hooks, tests, skills, and product documentation. Record
   `git status --short --ignored`, `git ls-files -ci --exclude-standard`, and
   `git check-ignore -v --no-index` evidence where Git metadata is available.
   Also run `pnpm quality:no-suppressions` from `frontend/` to verify the
   physical root allowlist; Git-visible file lists do not reveal all hidden or
   ignored entries.
3. Inspect implementation and enforcement together. Trace public exports,
   adapter bindings, feature ownership, external-library boundaries, mock/demo
   behavior, and relevant runtime entry points.
4. From `frontend/`, establish a baseline with `pnpm quality:no-suppressions`,
   `pnpm lint`, `pnpm agents:check`, `pnpm skills:check`, `pnpm lint:architecture`, and
   `pnpm lint:dead-code`; run `pnpm quality` for the final complete baseline.
5. For each requirement, record the implementation, direct evidence, status,
   severity, affected files, enforcement, and smallest corrective action.
   Separate verified facts, assumptions, and unverified claims.
6. Fix confirmed in-scope violations at their root cause. Preserve contracts
   and behavior; do not suppress a finding or weaken a gate.
7. Re-run affected checks, refresh Graphify after relationship changes, and
   repeat the full quality pipeline before reporting completion.

## NexSignVault architecture checks

- Verify monorepo ownership boundaries: repository governance (`.github/`,
  `.agents/`, `.husky/`, `.serena/`, root AI configuration, root
  instructions, `Makefile`, and shared `contracts/`) stays at the root;
  application source, packages, mock backend, dependencies, lockfiles, scripts,
  lint/build/test configuration, docs, changelog, and implementation plans stay
  in `frontend/`; any future `backend/` owns only backend-specific
  responsibilities and must not contain a placeholder.
- Treat repository-root `contracts/` as the only canonical language-independent
  API source. `frontend/packages/contracts/` owns generated TypeScript types,
  runtime validation-facing constraints, generation scripts, and tests; reject
  duplicated manually maintained OpenAPI documents or error-code catalogs.
- Confirm localized `AGENTS.md` files exist only where a directory has genuine
  local instructions and that instruction ownership matches the boundary.

- Application dependencies are application-owned ports bound to concrete HTTP
  adapters only in `frontend/src/app/composition/`.
- Feature-to-feature imports use public `application/index.js` or
  `presentation/index.js` exports; display models belong to presentation.
- Generic controls and icon vendors are isolated in the independent Nex UI
  package. The active frozen `@nex-ui/react` alias consumes 0.13.0 locally until
  the canonical `@nexglobalorg/nex-ui` package is published to GitHub Packages;
  frontend imports use its public entry point and semantic CSS tokens; direct
  Lucide imports, obsolete package names, package deep paths, and raw CSS color
  literals are prohibited.
- Mock browser services start only in mock development/demo modes. Verify
  production bundle exclusion and demo runtime behavior separately.
- Every `SKILL.md` must have accurate activation guidance and no more than 200
  physical lines. Catalog and activation matrix must match discovered skills.

## Prohibited patterns

Do not claim compliance from docs alone, weaken gates, delete unidentified files, infer licenses/ownership, alter unrelated repositories, or treat structural checks as semantic proof.

## Related skills

`frontend-quality-validation`, `repository-governance`, `frontend-architecture`, `frontend-source-documentation`, `repository-release-validation`.

## Validation and remediation

Use source, tests, configuration, build artifacts, and executed commands as
evidence; documentation alone does not prove runtime behavior. Record each
quality command's result and distinguish warnings from failures. Refresh
Graphify from the repository root with `make graphify` or
`graphify update . --force`, then run `graphify check-update .` to verify that
no semantic re-extraction is pending; from `frontend/`, use the `..` path so the
output remains the canonical root `graphify-out/`. Do not create nested
Graphify outputs or ad-hoc dated snapshots. Do not add or invoke E2E/browser
suites. A non-forced `graphify update .` can additionally confirm that the
structural graph has no changes.

Apply only authorized changes. Request approval for destructive operations,
breaking contracts, paid services, unresolved architectural conflicts, or
substantial scope expansion. Report genuine blockers rather than claiming
compliance.

For repository hygiene, follow
[REPOSITORY_HYGIENE.md](../../../frontend/docs/engineering/REPOSITORY_HYGIENE.md). Do not
remove files from tracking or delete local files until ownership and purpose
are verified.

Refer to [frontend-quality-validation](../frontend-quality-validation/SKILL.md) for
remediation of individual gate findings.

Run from the repository root `make quality` and `make repository-check`; from `frontend/` run `pnpm agents:check`, `pnpm skills:check`, `pnpm implementation:validate`, and `pnpm quality` as applicable.

Validation scripts: `frontend/scripts/governance/validate-agent-instructions.mjs`, `frontend/scripts/governance/validate-skill-structure.mjs`, `frontend/scripts/governance/validate-quality-integrity.mjs`.
Configuration files: `Makefile`, `frontend/package.json`, `opencode.jsonc`, `agents.config.json`.
Regression tests: `frontend/scripts/governance/validate-agent-instructions.test.mjs`, `frontend/scripts/governance/validate-skill-structure.test.mjs`.

## Boundaries

This skill owns repository-wide evidence gathering and compliance findings. It
does not replace focused implementation workflows or authorize changes beyond
the requested scope.

## Permanent structural enforcement

Verify root ownership (`.github`, agents/skills, `.husky`, editor/Serena
configuration, `contracts/`, governance docs, Makefile) versus frontend
application ownership (source, packages, dependencies/lockfiles, build/lint
config, scripts, tests, docs, CHANGELOG, implementation plans) and future
backend equivalence. Ensure no root `node_modules`, root frontend manifest,
nested `.github`, duplicate skill definition, obsolete configuration path,
misplaced documentation/plans, or prohibited generated artifact is accepted.

## Completion-state compliance

Verify lifecycle evidence and sequencing: no completion declaration from a generated file or lint-only result; local quality does not prove remote delivery; blocked records state blocker and resolution action; awaiting-delivery records state the pending delivery action; strict prospective sequencing blocks later active or completed work behind an earlier active record unless every earlier blocker is named in documented non-circular remediation; legitimate blockers remain non-completed.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record exact commands and outputs, verified findings with file evidence, corrections, unresolved blockers, Graphify freshness, and explicit automated-versus-semantic limits.
