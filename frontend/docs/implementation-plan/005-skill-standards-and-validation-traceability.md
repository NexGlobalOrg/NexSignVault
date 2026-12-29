---
id: IMP-005
title: "Standardize skills and validation traceability"
repository: nexsignvault/frontend
area: "governance"
type: "governance"
status: AWAITING_DELIVERY
created: 2026-12-29
updated: 2026-12-29
completed: null
related_implementations: []
related_issues: []
related_pull_requests:
  - "https://github.com/NexGlobalOrg/NexSignVault/pull/25"
  - "https://github.com/NexGlobalOrg/NexSignVault/pull/28"
related_decisions: []
depends_on: []
remediation_of:
  - IMP-001
  - IMP-002
  - IMP-003
  - IMP-004
remediation_reason: "IMP-001 baseline, IMP-002 commit-range validation, IMP-003 documentation standardization and IMP-004 vendor-neutral agent assets remain active delivery records; this governance implementation standardizes the recovered .agents skill tree and adds executable validation traceability without replacing their product behavior or delivery evidence."
breaking_change: false
affected_versions: []
---

# IMP-005 — Standardize skills and validation traceability

## 1. Executive Summary

Standardize every repository-owned NexSignVault skill under `.agents/skills/` with complete activation, ownership, prerequisite, implementation, prohibited-pattern, related-skill, validation, remediation, definition-of-done, and evidence sections; define lifecycle activation; add a validation traceability matrix; and extend the existing skill validator and tests to enforce the standard.

## 2. Background and Context

IMP-003 moved skills to `.agents/skills/`. `validate-skill-structure.mjs` validates metadata, four headings, line limits, catalog and activation links, reserved names, and OpenCode discovery. Engineering standards exist in AGENTS.md, frontend/docs/architecture, frontend/docs/engineering, configuration files, scripts, Husky hooks, and GitHub Actions.

## 3. Problem Statement

Skills do not expose scope, prerequisites, prohibited patterns, related skills, evidence, or exact repository commands consistently, and requirement-to-enforcement traceability is scattered across engineering documentation.

## 4. Motivation

Make repository-owned skills complete, discoverable, executable contracts whose requirements map to actual scripts, tests, and CI gates without inventing tools or mistaking semantic judgement for automated enforcement.

## 5. Objectives

Standardize all 11 skills; keep each under 200 lines; define the 16-phase lifecycle activation matrix; add `frontend/docs/engineering/skill-validation-traceability.md`; extend `validate-skill-structure.mjs` and tests; remove obsolete FlowGraph instructions from skills; preserve product behavior.

## 6. Non-Objectives

No product feature, UI, mock-backend, dependency, release, workflow, branch-protection, or contract changes; no new orchestration system; no browser/E2E suites; no weakening of existing gates or coverage thresholds.

## 7. Requirements

Every skill declares valid frontmatter and required headings; validation commands reference real frontend scripts; prohibited patterns and related skills are explicit; activation covers all lifecycle phases; traceability distinguishes automated from semantic review; validators reject missing sections, invalid validation commands, obsolete paths, and FlowGraph references; positive and negative tests cover each new rule.

## 8. Acceptance Criteria

All skills pass structural validation and line limits; activation matrix lists all lifecycle phases and skills; traceability document maps each standard to owning skill, documentation, enforcement, command, tests, and CI; validator tests prove positive and negative cases; focused tests, `make quality`, and `make repository-check` pass; atomic commit delivered through existing branch and PR workflow.

## 9. Existing Implementation Analysis

`validate-skill-structure.mjs` validates frontmatter, names, prefixes, required headings, line limits, catalog and activation indexes, reserved backend names, and OpenCode discovery. `frontend/package.json` and root `Makefile` define lint, test, coverage, architecture, duplication, dead-code, build, quality, contracts, and repository checks. Skills lack mandatory Scope, Prerequisites, Prohibited patterns, Related skills, Definition of done, and Evidence sections.

## 10. Impact Analysis

Affected: `.agents/skills/`, `frontend/docs/engineering/skill-validation-traceability.md`, `frontend/scripts/governance/validate-skill-structure.mjs` and tests, `frontend/CHANGELOG.md`, and this plan. Unaffected: product source, contracts, dependencies, workflows, release metadata, and branding.

## 11. Architecture and Design

Keep `.agents/skills/` as the sole canonical skill tree. Skills stay concise operational contracts linked to frontend canonical documents. The traceability matrix maps requirements to owning skills, documentation, enforcement, commands, tests, CI gates, and semantic-review limits. Existing skill validation remains the single enforcement entry point.

## 12. Alternatives Considered

Creating a second validation script or orchestration system was rejected because existing `.agents` discovery and `validate-skill-structure.mjs` already own skill governance. Duplicating engineering documentation in skills was rejected to keep skills under the line limit.

## 13. Technical Decisions

Enforce the same section contract for every skill, validate `pnpm` scripts referenced in each Validation section against `frontend/package.json`, require lifecycle phases in `SKILL_ACTIVATION.md`, reject legacy paths and FlowGraph references in skills, and centralize standards in one traceability matrix.

## 14. Implementation Strategy

Create this plan and changelog entry; update skills; update catalog and activation matrix; add traceability document; extend validator and tests; format root-relative paths; run focused tests, repository quality, and governance checks; record evidence; commit and open a pull request.

## 15. Atomic Commit Plan

One implementation commit for skills, validator, tests, traceability document, plan evidence, and changelog; one follow-up documentation commit records the open pull request reference without changing code.

## 16. Detailed Implementation

Update each skill with complete headings and exact commands; add 16 lifecycle phases to SKILL_ACTIVATION.md; create skill-validation-traceability.md; extend validator checks and Vitest fixtures; update plan and changelog evidence.

## 17. Affected Files and Modules

`.agents/skills/*/SKILL.md`, `.agents/skills/README.md`, `.agents/skills/SKILL_ACTIVATION.md`, `frontend/docs/engineering/skill-validation-traceability.md`, `frontend/scripts/governance/validate-skill-structure.mjs`, `frontend/scripts/governance/validate-skill-structure.test.mjs`, `frontend/CHANGELOG.md`, and this plan.

## 18. Public API and Contract Changes

No public package or application API changes. Repository skill contracts gain mandatory sections and validation traceability.

## 19. Dependencies

No dependency changes. Existing Node, pnpm, Prettier, ESLint, Stylelint, Vitest, dependency-cruiser, JSCPD, Knip, and Graphify tooling remain unchanged.

## 20. Data and State Changes

No runtime data, mock persistence, or contract changes. Governance records and skill metadata change.

## 21. Security Considerations

Skills preserve secret, credential, mock-backend isolation, dependency, package, and validation policies; no sensitive data is introduced. Automated checks remain structural; security reviews remain semantic.

## 22. Performance Considerations

Validator additions are linear scans over repository text and add negligible runtime.

## 23. Accessibility Considerations

The accessibility skill retains mandatory visual and semantic review; no UI behavior changes.

## 24. Internationalization Considerations

No locale, translation, UTC, or timezone behavior changes; engineering instructions remain English.

## 25. Theme and UI/UX Considerations

No visual rendering changes. Motion, theme, and design contracts remain intact.

## 26. Error Handling

Validator findings identify the skill path, missing section, unknown command, obsolete path, or missing lifecycle phase and exit nonzero.

## 27. Edge Cases

Handle commands with `--` flags, `pnpm --filter`, and `pnpm exec`; preserve historical plan references outside skills.

## 28. Unit Testing Strategy

Extend `validate-skill-structure.test.mjs` with fixtures covering complete skills, missing sections, unknown validation scripts, lifecycle phase omission, obsolete paths, and FlowGraph references.

## 29. Actual Unit Test Results

2026-12-29: `pnpm exec vitest run scripts/governance/validate-skill-structure.test.mjs` passed (1 file / 37 tests); focused documentation and governance tests passed. Full replacement-head `make quality` passed: 6 files / 23 tests, 8 files / 52 tests, 18 files / 95 tests, 16 files / 202 tests, and 105 files / 715 tests (totals: 153 files / 1,087 tests).

## 30. Quality Gate Results

2026-12-29: `make quality` exited 0: lint (governance, quality-integrity zero suppressions, ESLint zero warnings, Stylelint, agents and skills checks, design, architecture, duplicates, dead code), Prettier check, typecheck, coverage (statements 92.92%, branches 85.4%, functions 94.56%, lines 93.52%), production build, and mock-isolation verification passed. `make repository-check` exited 0 (`quality:no-suppressions`, `agents:check`, `skills:check`, formatting); all 11 skills are within the 200-line limit and no FlowGraph reference or legacy skill path remains in `.agents/skills`. Every skill declares Validation scripts, Configuration files and Regression tests with existing repository-relative paths; missing declarations and missing paths are rejected by skill validation with positive/negative coverage. The FlowGraph-removal PR remains a separate dependency for repository-wide historical references.

## 31. Migration and Compatibility

All repository skills migrate together; no duplicate skill tree or compatibility alias is created. Existing agent skill references remain valid.

## 32. Rollback Strategy

Revert the implementation commit on the dedicated delivery branch without rewriting history; restore prior skill files from the commit parent if needed.

## 33. Risks and Mitigations

Risk of breaking existing skills or validators: mitigated by fixing all skills and adding positive/negative tests before running full quality. Risk of false claims: traceability distinguishes automated enforcement from semantic review.

## 34. Known Limitations

Historical FlowGraph references in other active PRs and baseline records are owned by the FlowGraph-removal pull request; this change removes FlowGraph instructions from skills and records the dependency. Visual and semantic reviews remain human review responsibilities.

## 35. Implementation Deviations

Validator additionally rejects obsolete legacy skill paths and retired FlowGraph guidance in skills, validates pnpm scripts referenced by skills against `frontend/package.json`, requires explicit Validation scripts, Configuration files and Regression tests declarations whose repository-relative paths exist, requires 16 lifecycle phases, and requires traceability matrix markers. The explicit reference declarations close the review gap where skills named commands without naming their governing scripts, configuration and regression tests. Coverage was raised above the branch threshold by adding validator branch tests rather than lowering thresholds. The skill process fixture moved under `node_modules/.skill-check-fixture` so its temporary repository cannot collide with documentation scans.

## 36. Implementation Progress

2026-12-29: Created plan and changelog entry before edits; standardized all 11 skills, updated catalog and lifecycle activation matrix, added the traceability matrix, extended validator and tests, corrected lint/coverage findings, and reran canonical gates. Atomic commit `e7050cf` is on `chore/skill-standards-traceability`; PR https://github.com/NexGlobalOrg/NexSignVault/pull/25 is open against the stacked `.agents` migration branch `chore/repository-skill-agent-ownership` (PR #24). Independent review, required CI and owner-controlled merge remain pending.

2026-12-29: Review gap closure added Validation scripts, Configuration files and Regression tests declarations to every skill and extended skill validation/tests to require non-empty declarations and existing repository-relative paths; no gate was weakened. The reviewed head also retained the explicit no-E2E/visual-regression-suite prohibition in the accessibility skill within the 200-line limit.

2026-12-29: Recovered the stacked skill-standards delta onto current main as replacement branch `feature/replacement-skill-standards`; resolved skill conflicts, reconciled lowercase documentation and traceability-document names to current main, updated validator/test paths, renumbered existing records in remediation metadata (IMP-001 through IMP-004), refreshed Graphify, and passed replacement-head `make quality` (153 files / 1,087 tests; coverage 92.92/85.4/94.56/93.52) and `make repository-check`. Replacement PR https://github.com/NexGlobalOrg/NexSignVault/pull/28 is pending independent review, required CI and manual owner merge; original PR https://github.com/NexGlobalOrg/NexSignVault/pull/25 will be closed as superseded after the replacement merges.

## 37. Related Resources

`frontend/docs/engineering/implementation-workflow.md`, `frontend/docs/engineering/quality-gates.md`, `frontend/docs/architecture/architectural-contracts.md`, `.agents/skills/SKILL_ACTIVATION.md`.

## 38. Final Outcome

All skills, lifecycle activation, traceability documentation, validator rules, and positive/negative tests are implemented and locally validated with canonical `make quality` and `make repository-check` passing. Replacement PR https://github.com/NexGlobalOrg/NexSignVault/pull/28 is pending independent review, required CI verification, and manual owner squash merge; original PR https://github.com/NexGlobalOrg/NexSignVault/pull/25 will be closed as superseded after the replacement merges. No automatic merge is permitted.

## 39. Validation Plan

Run focused `pnpm exec vitest run scripts/governance/validate-skill-structure.test.mjs`, `pnpm skills:check`, `pnpm agents:check`, `pnpm implementation:validate`, `pnpm format:check`, `make quality`, and `make repository-check` from the documented repository/frontend directories. Verify every skill has required sections and valid commands, all lifecycle phases exist, traceability references resolve, and positive/negative validator tests pass.

## 40. Mandatory Implementation Workflow

- [x] 1. Read applicable AGENTS.md files and skills.
- [x] 2. Create and validate this numbered plan and its CHANGELOG entry before edits.
- [x] 3. Implement the changes.
- [x] 4. Add or update relevant unit tests.
- [x] 5. Execute applicable skills.
- [x] 6. Execute relevant standard and custom lint validations.
- [x] 7. Execute affected unit tests.
- [x] 8. Execute applicable type checking.
- [x] 9. Execute applicable build and architecture validations.
- [x] 10. Correct all introduced or affected violations.
- [x] 11. Record actual validation results.
- [x] 12. Create atomic Conventional Commits.
