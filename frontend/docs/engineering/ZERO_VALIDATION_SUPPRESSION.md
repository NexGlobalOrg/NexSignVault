# Zero validation suppression policy

## Purpose

Every validation finding is actionable evidence. Resolve the cause without
silencing the tool, weakening its configuration, or concealing the affected
code from the check.

## Scope

This policy applies to source files, tests, scripts, build configuration,
infrastructure, documentation checks, and all current or future workspace
packages. It covers ESLint, TypeScript, Knip, dependency-cruiser, duplication
analysis, coverage, security analysis, API contracts, test runners, and other
mandatory quality gates.

## Prohibited workarounds

- Do not add inline or file-level suppression directives or comments.
- Do not add ignore patterns, ignored dependencies, artificial entry points,
  artificial imports, skipped tests, reduced thresholds, optional checks, or
  success-shaped fallbacks to hide findings.
- Knip must not use `ignoreDependencies`, other `ignore*` configuration, or
  suppression files. Its quality command disables suppression-file loading
  and treats configuration hints as errors.
- Do not lower rule severity or disable a rule globally to make validation
  pass.
- Do not edit generated output to hide tool findings; correct its generator,
  source configuration, or report the incompatibility.

ESLint Flat Config must retain `noInlineConfig: true`,
`reportUnusedDisableDirectives: "error"`, and
`reportUnusedInlineConfigs: "error"`. ESLint must run with zero tolerated
warnings. The independent directive checker must inspect source comments and
run in the canonical quality command, Git hooks, and CI.

## Required resolution process

1. Reproduce the finding with the original validation command.
2. Read the affected implementation, configuration, and relevant tool
   documentation.
3. Identify whether the cause is implementation, configuration, dependency
   ownership, or a genuine tool incompatibility.
4. Correct the underlying issue while preserving business behavior.
5. Add a focused regression test when behavior or detection is changed.
6. Rerun the original check and related quality gates.
7. Update relevant `AGENTS.md` files, engineering documentation, skills, and
   Graphify when validation mechanisms or architectural responsibilities
   change.

If no compliant correction exists, report the exact blocker and request
approval for a centralized policy decision. Approval never permits an inline
suppression.

## Verification

Run `pnpm quality:no-suppressions`, `pnpm agents:check`, and `pnpm quality`
from `frontend/`, the only pnpm workspace.
The standalone check is designed to parse actual source comments rather than
matching documentation or string contents. Its tests must cover both active
directives and false-positive cases. Files excluded from normal lint execution
remain in scope for the independent check.

The independent integrity checker also inspects package manifests and Knip
configuration for suppression options, enforces the strict Knip command, and
keeps the dead-code check reachable from canonical quality and CI.

See `.github/skills/frontend-quality-validation/SKILL.md` for the operational procedure.
