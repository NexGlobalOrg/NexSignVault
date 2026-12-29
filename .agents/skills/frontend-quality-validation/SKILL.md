---
name: frontend-quality-validation
description: Diagnose and fix NexSignVault frontend quality findings without suppressing or weakening validation.
---

# Frontend quality validation

## When to activate

Use this workflow whenever ESLint, TypeScript, tests, coverage, dependency
analysis, duplication detection, security checks, contracts, documentation, or
architecture validation reports a finding.

## Prerequisites

Read `frontend/docs/engineering/QUALITY_GATES.md`, `ZERO_VALIDATION_SUPPRESSION.md`, `CODE_QUALITY_POLICY.md`, `frontend/package.json`, root `Makefile`, and relevant configuration.

## Implementation workflow

1. Re-run the exact failing command and capture the full diagnostic.
2. Read the
   [mandatory implementation workflow](../../../frontend/docs/engineering/IMPLEMENTATION_WORKFLOW.md),
   the finding's source, callers, owning package, tests, configuration, and
   applicable root-to-target `AGENTS.md` chain.
3. Determine whether the cause is an implementation defect, stale code, a
   missing test, incorrect tool configuration, or a genuine incompatibility.
4. Fix the root cause while preserving behavior and package boundaries. Do not
   hide a finding with comments, ignore patterns, excluded files, skipped
   tests, synthetic references, lowered thresholds, optional commands, or
   disabled rules.
   Never use `.gitignore` to hide source, tests, or quality-gate artifacts.
5. Permit only JSDoc/TSDoc source comments. Enforce this with the NexSignVault ESLint
   rule and the independent source-token integrity check, including files
   excluded from ESLint; strings and templates are not comments.
6. Add a focused regression test when behavior or an enforcement mechanism
   changes. For custom ESLint rules, cover valid and invalid cases with
   RuleTester.
7. Update applicable `AGENTS.md` files, skills, canonical documentation, and
   Graphify whenever policy or dependency relationships change. When
   instruction boundaries change, update `agents.config.json`, its governance
   tests, and `docs/engineering/AGENT_INSTRUCTION_GOVERNANCE.md`.
8. For repository structure changes, keep `pnpm lint` and `pnpm docs:check` as canonical entry points and reject product-local workflow directories through existing governance validation.
9. For record, changelog, hook, Commitlint, or CI range findings, follow
   [implementation traceability](../repository-governance/SKILL.md) and
   verify the precise worktree, index, or commit snapshot required by the gate.

## Prohibited patterns

Do not add suppressions, disable rules, lower thresholds or severities, skip tests, ignore dependencies/entry points, weaken hooks or CI, or replace validators with success-shaped fallbacks.

## Related skills

`frontend-architecture`, `frontend-component-testing`, `repository-governance`, `repository-compliance`, `frontend-source-documentation`.

## Validation and remediation

- Run pnpm commands from `frontend/`, the only pnpm workspace.
- Run the smallest relevant test or check, then rerun the original failing
  command.
- Use `pnpm lint:architecture`, `pnpm lint:duplicates`, and
  `pnpm lint:dead-code` for their respective boundaries; do not treat one as a
  substitute for another.
- Run `pnpm agents:check` and `pnpm skills:check`. `pnpm quality` is the
  canonical unit-test-only quality gate and must enforce the configured
  coverage thresholds; do not treat browser suites as a prerequisite.
- Custom source policy includes `nexsignvault/no-simulated-async-delay`;
  resolve findings by driving loading from actual API promises rather than
  adding timer-based request completion.
- The quality-integrity gate checks root ownership from physical filesystem
  entries, including ignored and hidden paths; do not rely on Git-visible files
  alone when diagnosing workspace-boundary findings.
- When ignore rules change, verify representative paths with
  `git check-ignore -v --no-index` and inspect tracked ignored files.
- For Knip findings, trace actual imports and package entry points. Configure a
  real source entry point when analysis cannot see a supported public export;
  never add `ignore*` options or suppression files.
- For dependency-cruiser, ESLint, or TypeScript configuration problems, consult
  the installed tool's documentation and preserve all existing requirements.
- If a legitimate incompatibility cannot be resolved without changing
  centralized policy, report evidence and request explicit approval. Do not
  manufacture compliance.

Validation scripts: `frontend/scripts/governance/validate-quality-integrity.mjs`, `frontend/scripts/governance/validate-skill-structure.mjs`, `frontend/scripts/governance/validate-agent-instructions.mjs`.
Configuration files: `frontend/package.json`, `Makefile`, `frontend/eslint.config.mjs`.
Regression tests: `frontend/scripts/governance/validate-quality-integrity.test.mjs`, `frontend/scripts/governance/validate-skill-structure.test.mjs`.

## Boundaries

This skill owns remediation of a concrete quality finding. Use
[repository-compliance](../repository-compliance/SKILL.md) for a
repository-wide requirements audit, and
[frontend-source-documentation](../frontend-source-documentation/SKILL.md) whenever
source declarations or architectural contracts change.

Canonical policy:
`docs/engineering/ZERO_VALIDATION_SUPPRESSION.md`.

## Tooling ownership

Keep repository validators in their responsibility subdirectories and source
rules in the local ESLint plugin. `pnpm lint` runs all static and governance
checks including full quality-integrity validation; `pnpm quality` composes it
with formatting, typecheck, coverage, build and mock isolation without repeating
the full scanner.

## Lifecycle validation reporting

Report local validation separately from delivery and completion. A passing `pnpm lint` is not full quality; full quality is not commit/PR/CI/merge/post-merge completion. Update the implementation status to `LOCALLY_VALIDATED` or `AWAITING_DELIVERY` only with recorded evidence and a precise pending action or blocker; keep `COMPLETED` for observed merged and post-merge results.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record failing output, root cause, correction, regression test, rerun of original command, dependent gates still executing, and `pnpm quality`/`make quality` results.
