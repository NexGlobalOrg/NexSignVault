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

- Application dependencies are application-owned ports bound to concrete HTTP
  adapters only in `frontend/src/app/composition/`.
- Feature-to-feature imports use public `application/index.js` or
  `presentation/index.js` exports; display models belong to presentation.
- Generic controls and icon vendors are isolated in the independent
  `@nex-ui/react` package. Frontend imports use its public entry point and
  semantic CSS tokens; direct Lucide imports, package deep paths, and raw CSS
  color literals are prohibited.
- Mock browser services start only in mock development/demo modes. Verify
  production bundle exclusion and demo runtime behavior separately.
- Every `SKILL.md` must have accurate activation guidance and no more than 200
  physical lines. Catalog and activation matrix must match discovered skills.

## Validation and remediation

Use source, tests, configuration, build artifacts, and executed commands as
evidence; documentation alone does not prove runtime behavior. Record each
quality command's result and distinguish warnings from failures. Refresh
Graphify with `graphify update . --force`, then run `graphify check-update .`
to verify that no semantic re-extraction is pending. Do not add or invoke
E2E/browser suites. A non-forced
`graphify update .` can additionally confirm that the structural graph has no
changes.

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

## Boundaries

This skill owns repository-wide evidence gathering and compliance findings. It
does not replace focused implementation workflows or authorize changes beyond
the requested scope.
