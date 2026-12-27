---
id: IMP-0104
title: "Agent and skill naming governance"
repository: nexsignvault/frontend
area: "quality-tooling"
type: "governance"
status: COMPLETED
created: 2026-12-27
updated: 2026-12-27
completed: 2026-12-27
related_implementations: ["IMP-0103", "IMP-0100"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0104 — Agent and skill naming governance

## 1. Executive Summary

Rename every repository-owned custom agent and skill under `.github/` to a
descriptive kebab-case ownership name, add the missing
`frontend-component-testing` skill, and enforce the naming, ownership,
reference, and discovery rules in the governance validators with unit tests.

## 2. Background and Context

After IMP-0103 the repository-root `.github/` directory holds six custom agent
profiles and ten project skills. Their names mixed role nouns
(`frontend-architect`, `quality-gate-engineer`), unprefixed capability names
(`mock-backend`, `motion-system`, `visual-quality`), and frontend-prefixed names
for cross-cutting repository concerns (`project-compliance-audit`,
`package-release-consumption`, `implementation-traceability`).

## 3. Problem Statement

Names did not identify ownership (frontend application versus repository-wide
governance/compliance/release), several capability names lacked the approved
prefix, and no validation prevented unprefixed or reserved names.

## 4. Motivation

Consistent ownership-prefixed names make agent and skill discovery,
activation, and responsibility unambiguous, reserve `backend-` for a future
backend application, and allow validators to reject drift.

## 5. Objectives

Rename agents and skills to approved descriptive names, add
`frontend-component-testing`, update catalogs, activation matrix, agents
configuration, references, documentation, and links, add unit-tested naming,
ownership, reference, and discovery validation, and keep all quality gates
green.

## 6. Non-Objectives

Do not change behavior of skills or agents, create backend agents or skills,
modify global Ralph agents, change product code or dependencies, add E2E tests,
or weaken existing validation.

## 7. Requirements

Approved prefixes are `frontend-` (frontend application capabilities),
`repository-` (cross-cutting repository governance, compliance, release
validation), and reserved `backend-` until a backend application exists
(`backend/go.mod`). Names are lowercase kebab-case, the skill directory name
matches the skill metadata name, agents live under `.github/agents/` with the
`.agent.md` suffix, skills live under `.github/skills/` with a `SKILL.md` file,
and no duplicate copies exist.

## 8. Acceptance Criteria

All six agents and eleven skills use approved ownership-prefixed names;
catalogs and activation matrix match; `agents.config.json` references the new
paths; validators reject unprefixed names, kebab violations, and premature
`backend-` names with unit tests; `pnpm agents:check` discovers 6 agents and 11
skills; documentation links resolve; `pnpm quality` passes.

## 9. Existing Implementation Analysis

Agents: compliance-auditor, frontend-architect, mock-backend-engineer,
motion-specialist, quality-gate-engineer, source-documentation. Skills:
frontend-architecture, implementation-traceability, mock-backend, motion-system,
package-release-consumption, product-completeness, project-compliance-audit,
quality-gate-integrity, source-code-documentation, visual-quality. Validators
checked kebab-case and directory parity but not ownership prefixes; no
component-testing skill existed.

## 10. Impact Analysis

`.github/agents/**`, `.github/skills/**`, `.github/skills/{README,SKILL_ACTIVATION}.md`,
`.github/AGENTS.md`, `agents.config.json`, `AGENTS.md`, `README.md`,
`frontend/AGENTS.md`, `frontend/README.md`, `frontend/docs/**`, `.husky/AGENTS.md`,
governance and documentation validators and their tests, historical Markdown
link targets, this record, and `CHANGELOG.md`. No source or dependency change.

## 11. Architecture and Design

Naming taxonomy: `frontend-architecture`, `frontend-development`,
`frontend-motion-system`, `frontend-component-testing`,
`frontend-accessibility`, `frontend-source-documentation`,
`frontend-quality-validation`, `frontend-mock-backend`, `repository-governance`,
`repository-compliance`, `repository-release-validation`. Six agent profiles
pair with their owning capabilities; three frontend skills and no backend
artifacts remain skill-only.

## 12. Alternatives Considered

Keeping role-noun agent names was rejected because agents and skills could not
share an ownership vocabulary. Creating backend agents or skills was rejected
because no backend application exists.

## 13. Technical Decisions

Skill/agent naming validation uses prefix sets plus kebab checks instead of a
single nested-quantifier regex. `backend-` names are rejected unless
`backend/go.mod` exists. Validator file discovery filters tracked paths to
existing working-tree files so unstaged deletions do not create false missing
reads. Relative links in moved skill documents were recalculated to
`frontend/docs/...`.

## 14. Implementation Strategy

Rename directories and agent files, update metadata/catalogs/config/docs/links,
add the new skill, extend validators and tests, then run `pnpm quality`.

## 15. Atomic Commit Plan

`refactor(github): centralize configuration and name agents and skills`
with `Implementation: IMP-0103` and `Implementation: IMP-0104` in one commit.

## 16. Detailed Implementation

Mapping: skills `implementation-traceability`→`repository-governance`,
`mock-backend`→`frontend-mock-backend`, `motion-system`→`frontend-motion-system`,
`package-release-consumption`→`repository-release-validation`,
`product-completeness`→`frontend-development`,
`project-compliance-audit`→`repository-compliance`,
`quality-gate-integrity`→`frontend-quality-validation`,
`source-code-documentation`→`frontend-source-documentation`,
`visual-quality`→`frontend-accessibility`; agents `frontend-architect`→
`frontend-architecture`, `mock-backend-engineer`→`frontend-mock-backend`,
`motion-specialist`→`frontend-motion-system`, `source-documentation`→
`frontend-source-documentation`, `quality-gate-engineer`→
`frontend-quality-validation`, `compliance-auditor`→`repository-compliance`.
New skill: `frontend-component-testing`.

## 17. Affected Files and Modules

`.github/**`, `agents.config.json`, root/frontend `AGENTS.md` and `README.md`,
`frontend/docs/engineering/*.md`, `frontend/docs/ux/*.md`,
`frontend/scripts/governance/validate-agent-instructions.{mjs,test.mjs}`,
`frontend/scripts/governance/validate-skill-structure.{mjs,test.mjs}`,
`frontend/scripts/governance/validate-quality-integrity.{mjs,test.mjs}`,
`frontend/scripts/documentation/validate-design-governance.{mjs,test.mjs}`,
historical Markdown link targets, this record, `CHANGELOG.md`.

## 18. Public API and Contract Changes

None; agent and skill identifiers are repository tooling names only.

## 19. Dependencies

None.

## 20. Data and State Changes

None.

## 21. Security Considerations

Custom-agent tool restrictions and read-only constraints are preserved; the new
validation adds checks only.

## 22. Performance Considerations

Validation remains linear in repository files; the nested-`.github` scan skips
dependency and generated subtrees.

## 23. Accessibility Considerations

`frontend-accessibility` retains the visual self-review and design governance
phrases enforced by `validate-design-governance`.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

Validators report actionable findings naming the offending agent or skill;
all tests exercise positive and negative cases.

## 27. Edge Cases

Unstaged deleted files in Git's index, skill directory/metadata mismatch,
reserved `backend-` prefix before a backend exists, duplicate catalog entries,
and relative link depth after the directory move.

## 28. Unit Testing Strategy

Added positive and negative tests for ownership prefixes, reserved backend
names, skill metadata matching, agent frontmatter naming, and nested-`.github`
detection; updated fixtures to approved names.

## 29. Actual Unit Test Results

`pnpm quality` passed with 106 test files and 674 tests. Focused suites passed:
`validate-agent-instructions.test.mjs`, `validate-skill-structure.test.mjs`,
`validate-quality-integrity.test.mjs` (101 tests including new naming rules);
`validate-documentation.test.mjs` passed after historical link targets were
updated.

## 30. Quality Gate Results

`pnpm quality` exited 0: governance, ESLint, Stylelint, workflow-definition
validation, `pnpm agents:check` discovering **6 custom agent profiles and 11
skills**, design checks, architecture, duplicates, dead-code, typecheck,
coverage (92.98% statements, 85.24% branches, 94.66% functions, 93.55% lines),
docs, formatting, production build, and mock isolation all passed.

## 31. Migration and Compatibility

File and identifier renames only; `agents.config.json`, catalogs, and
documentation are updated in the same change. Historical records keep original
prose and get updated link targets.

## 32. Rollback Strategy

Rename directories and profiles back, restore catalogs/config/docs/validator
paths, remove `frontend-component-testing`, and revert the naming rules.

## 33. Risks and Mitigations

Risk: missed references — mitigated by `pnpm agents:check`, document link
validation, and full `pnpm quality`. Risk: agent/skill mismatch — mitigated by
registry and owner-skill validation.

## 34. Known Limitations

Discovery is verified through the repository validators and the documented
repository-root `.github/agents` and `.github/skills` locations; no external
Copilot session is launched. Only `frontend-*` and `repository-*` names exist
because no backend application exists yet.

## 35. Implementation Deviations

The delivery combines IMP-0103 (GitHub configuration centralization) and
IMP-0104 (naming governance) in one coherent branch/PR because the naming
migration builds directly on the moved `.github` location.

## 36. Implementation Progress

2026-12-27: Names migrated, catalogs/config/docs/links updated,
`frontend-component-testing` added, naming validators and tests added,
`pnpm agents:check` and `pnpm quality` passed.

## 37. Related Resources

`frontend/docs/engineering/AGENT_ECOSYSTEM.md`,
`frontend/docs/engineering/AGENT_INSTRUCTION_GOVERNANCE.md`,
`.github/AGENTS.md`, IMP-0103, IMP-0100.

## 38. Final Outcome

All repository-owned agents and skills use approved ownership-prefixed
kebab-case names under root `.github/`, validated by tested governance rules
and full quality gates.

## 39. Validation Plan

1. `pnpm implementation:validate` accepts IMP-0103/IMP-0104 records.
2. `pnpm agents:check` discovers 6 agent profiles and 11 skills with valid
   names, owners, catalog, and activation matrix.
3. Naming negative cases are unit-tested: unprefixed names, non-kebab names,
   and reserved `backend-` names without `backend/go.mod`.
4. `pnpm quality` passes with thresholds unchanged.
5. Record actual results here and in the changelog.

## 40. Mandatory Implementation Workflow

1. Read AGENTS.md files and skills.
2. Create and validate records and changelog entry.
3. Rename agents/skills and add the new skill.
4. Add and update unit tests.
5. Apply applicable skills.
6. Run lint.
7. Run unit tests and coverage.
8. Run typecheck.
9. Run build and quality gates.
10. Correct findings at the root cause.
11. Record actual results.
12. Deliver through Conventional Commit, PR, CI, and squash merge.
