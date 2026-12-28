---
id: IMP-0103
title: "Centralize GitHub configuration at the repository root"
repository: nexsignvault/frontend
area: "quality-tooling"
type: "governance"
status: COMPLETED
created: 2026-12-27
updated: 2026-12-27
completed: 2026-12-27
related_implementations: ["IMP-0100", "IMP-0101"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0103 — Centralize GitHub configuration at the repository root

## 1. Executive Summary

Consolidate all GitHub-specific configuration into the repository-root
`.github/` directory: move the Copilot custom agents and skills from
`frontend/.github/` to `.github/`, merge the two `.github/AGENTS.md`
instruction files, update every reference and validator, and add a unit-tested
quality-integrity rule that rejects future nested `.github` directories.

## 2. Background and Context

The repository has two `.github` directories: the root `.github/` owns GitHub
Actions workflows, the pull request template, Dependabot, and CI instructions,
while `frontend/.github/` holds six Copilot custom-agent profiles, ten project
skills, the skill catalog, the activation matrix, and frontend customization
instructions. References, `agents.config.json`, governance validators, tests,
documentation, and skills encode the nested path.

## 3. Problem Statement

GitHub configuration is split across two boundaries, forcing validators and
documentation to know a frontend-nested `.github` location and allowing new
nested `.github` directories to appear.

## 4. Motivation

GitHub discovers repository custom agents and skills from the repository-root
`.github/` directory; keeping all GitHub configuration in one canonical root
directory makes discovery, ownership, validation, and documentation
consistent.

## 5. Objectives

Move agents, skills, and the customization instruction file to root `.github/`,
merge unique instructions without loss, update all references, config,
validators, lint rules, tests, and documentation, keep frontend-specific
documentation, changelog, plans, dependencies, and configuration inside
`frontend/`, ensure GitHub Actions working-directory values stay correct, and
enforce the absence of nested `.github` directories.

## 6. Non-Objectives

Do not change application code, product behavior, dependencies, build, test, or
release configuration, or move frontend documentation, plans, changelog, or
manifests to the repository root. Do not change quality thresholds, lint
severity, or add E2E tests.

## 7. Requirements

All GitHub-specific configuration lives in root `.github/`; no nested `.github`
directories remain outside legitimate fixtures or dependencies; existing
instructions are preserved and merged; every reference and validator path is
updated; repository hygiene rules and unit tests enforce the rule; agent and
skill discovery is verified; canonical gates pass.

## 8. Acceptance Criteria

`frontend/.github/` no longer exists; root `.github/` contains `AGENTS.md`,
`agents/*.agent.md`, `skills/**`, `workflows/`, `dependabot.yml`, and
`PULL_REQUEST_TEMPLATE.md`; `pnpm agents:check` discovers six agents and ten
skills from `.github/`; `agents.config.json`, validators, tests, docs, skills,
workflows, Makefile, and package scripts are consistent; a new quality-integrity
check with positive and negative tests rejects nested `.github` directories;
`make quality` / `pnpm quality` passes; implementation record and changelog are
valid.

## 9. Existing Implementation Analysis

Root `.github/AGENTS.md` holds CI workflow instructions. `frontend/.github/`
holds `AGENTS.md` (frontend AI customization instructions), six `.agent.md`
profiles, and `skills/` with README, activation matrix, and ten skills.
`agents.config.json` registers `frontend/.github` as a specialized boundary and
lists agent profiles and owning skills under `frontend/.github/`.
`validate-agent-instructions.mjs` and `validate-skill-structure.mjs` encode
`frontend/.github/...` paths; their tests use matching fixtures.
`validate-design-governance.mjs` references the visual-quality skill path.
Documentation, skills, agents, README files, and Markdown links reference
`frontend/.github/...`. Root `.github/workflows` already use
`working-directory: frontend` for frontend commands.

## 10. Impact Analysis

Moved files under `.github/agents` and `.github/skills`; merged `.github/AGENTS.md`;
updated `agents.config.json`; `frontend/scripts/governance/validate-agent-instructions.mjs`
and `.test.mjs`, `validate-skill-structure.mjs` and `.test.mjs`,
`validate-quality-integrity.mjs` and `.test.mjs`,
`frontend/scripts/documentation/validate-design-governance.mjs`; documentation
and skills; root and frontend AGENTS/README files; this record and CHANGELOG.
No source, dependency, or build config change.

## 11. Architecture and Design

Repository root `.github/` becomes the single GitHub configuration boundary:
`AGENTS.md` (merged CI and customization instructions), `agents/`, `skills/`,
`workflows/`, `dependabot.yml`, `PULL_REQUEST_TEMPLATE.md`. Validators switch
their canonical paths to repository-root `.github/...`. The quality-integrity
validator rejects nested `.github` directories outside dependency, generated,
and fixture exclusions.

## 12. Alternatives Considered

Keeping both directories was rejected because it duplicates discovery
locations and leaves nested configuration. Moving only skills but not agents
was rejected because Copilot discovery reads both from `.github/`.

## 13. Technical Decisions

All live references use repository-root `.github/...` paths; Markdown links use
relative paths to the new location. Historical implementation records keep
their prose but their Markdown link targets are updated to the moved files.
The nested-`.github` check walks physical directories with explicit dependency,
generated, and fixture exclusions so empty nested directories are also caught.

## 14. Implementation Strategy

Create this record and changelog entry, validate them, move the files, merge
instructions, update references and validators with tests, add the new
nested-directory validation, verify discovery, run `pnpm quality`, and deliver
through the workspace FlowGraph lifecycle.

## 15. Atomic Commit Plan

`refactor(github): centralize configuration and name agents and skills`
with `Implementation: IMP-0103` and `Implementation: IMP-0104`.

## 16. Detailed Implementation

Move `frontend/.github/agents` and `frontend/.github/skills` into `.github/`,
remove `frontend/.github`, merge the two `.github/AGENTS.md` files, rewrite
paths in configuration/validators/tests/docs, add
`inspectNestedGithubDirectories` with tests, update repository hygiene rules.

## 17. Affected Files and Modules

`.github/**`, removal of `frontend/.github/**`, `agents.config.json`,
`AGENTS.md`, `frontend/AGENTS.md`, `README.md`, `frontend/README.md`,
`frontend/docs/engineering/**.md`, `frontend/docs/ux/README.md`,
`frontend/packages/mock-backend/AGENTS.md`,
`frontend/scripts/governance/validate-agent-instructions.{mjs,test.mjs}`,
`frontend/scripts/governance/validate-skill-structure.{mjs,test.mjs}`,
`frontend/scripts/governance/validate-quality-integrity.{mjs,test.mjs}`,
`frontend/scripts/documentation/validate-design-governance.mjs`,
historical Markdown link targets, this record, `frontend/CHANGELOG.md`.

## 18. Public API and Contract Changes

None. Quality commands and agent/skill names are unchanged.

## 19. Dependencies

None.

## 20. Data and State Changes

None; configuration paths move from `frontend/.github` to `.github`.

## 21. Security Considerations

No secret, credential, or permission change; agent profiles keep their existing
tool restrictions.

## 22. Performance Considerations

No behavioral change; the new nested-directory scan excludes dependencies and
generated directories.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

Validators report the exact nested `.github` path and continue to report all
other findings.

## 27. Edge Cases

Empty nested `.github` directories, nested `.github` under `node_modules` or
generated/fixture directories, Markdown relative link depths, and test
fixtures that copy validators into temporary repository roots.

## 28. Unit Testing Strategy

Update agent-instruction and skill-structure fixtures to `.github/...`; add
positive and negative tests for the nested-`.github` check including
dependency/generated/fixture exclusions; existing documentation link tests
cover the moved links.

## 29. Actual Unit Test Results

`pnpm quality` passed with 106 test files and 674 tests after the migration,
including quality-integrity tests for nested `.github` detection (root/excluded
and nested cases) and updated agent/skill governance fixtures.

## 30. Quality Gate Results

`pnpm quality` exited 0: `pnpm agents:check` validates 18 AGENTS.md files, 6
custom agent profiles, and 11 skills discovered under root `.github/`;
governance, ESLint, Stylelint, workflow validation, design checks, architecture,
duplicates, dead-code, typecheck, coverage (92.98% statements, 85.24% branches,
94.66% functions, 93.55% lines), docs, formatting, build, and mock isolation
passed.

## 31. Migration and Compatibility

Configuration-only move; GitHub reads custom agents and skills from root
`.github/`; no command names change.

## 32. Rollback Strategy

Move `.github/agents` and `.github/skills` back under `frontend/.github`,
restore the split `.github/AGENTS.md`, revert validator/config/doc paths and
remove the nested-`.github` check.

## 33. Risks and Mitigations

Risk: missed references — mitigated by `pnpm agents:check`, documentation link
validation, and full `pnpm quality`. Risk: discovery regression — mitigated by
explicit discovery verification after migration.

## 34. Known Limitations

GitHub Copilot discovery of `.github/agents` and `.github/skills` at the
repository root is verified through the repository's validators and the
documented native discovery locations; no live Copilot session is started for
this check.

## 35. Implementation Deviations

Delivered together with IMP-0104 (agent and skill naming governance) because
the naming migration continues directly from the moved `.github` location.

## 36. Implementation Progress

2026-12-27: `frontend/.github` moved to root `.github`, instructions merged,
validators/tests/docs updated, nested-`.github` check added, discovery verified,
and `pnpm quality` passed.

## 37. Related Resources

`frontend/docs/engineering/AGENT_INSTRUCTION_GOVERNANCE.md`,
`frontend/docs/engineering/REPOSITORY_HYGIENE.md`,
`frontend/docs/engineering/IMPLEMENTATION_WORKFLOW.md`, IMP-0100, IMP-0101.

## 38. Final Outcome

GitHub-specific configuration is consolidated at root `.github/`, validators
and tests enforce the boundary and reject nested `.github` directories, and
`pnpm quality` passes.

## 39. Validation Plan

1. `pnpm implementation:validate` accepts this record and its changelog entry.
2. `pnpm agents:check` discovers six agents and ten skills under `.github/`.
3. `pnpm quality` passes (lint, unit tests, coverage, typecheck, docs,
   formatting, build, mock isolation) with unit tests for the nested-`.github`
   check.
4. Confirm no `frontend/.github` or other nested non-excluded `.github`
   directory exists and that Markdown links resolve.
5. Record actual results here and in the changelog.

## 40. Mandatory Implementation Workflow

1. Read AGENTS.md files and skills.
2. Create and validate this record and changelog entry.
3. Move configuration and update references.
4. Update and add unit tests.
5. Apply applicable skills.
6. Run lint through `pnpm quality`.
7. Run unit tests and coverage.
8. Run typecheck.
9. Run build and repository checks.
10. Correct findings at the root cause.
11. Record actual results.
12. Deliver through Conventional Commit, PR, CI, and squash merge.
