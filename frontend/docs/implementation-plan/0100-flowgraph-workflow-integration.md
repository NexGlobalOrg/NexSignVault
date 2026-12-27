---
id: IMP-0100
title: "FlowGraph workflow integration"
repository: nexsignvault/frontend
area: "quality-tooling"
type: "tooling"
status: COMPLETED
created: 2026-12-27
updated: 2026-12-27
completed: 2026-12-27
related_implementations: ["IMP-0099", "IMP-0097"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0100 — FlowGraph workflow integration

## 1. Executive Summary

Add project-local OpenCode FlowGraph workflow definitions to NexSignVault so a
short objective drives the full delivery lifecycle: preparation,
Ralph-Coordinator implementation, canonical quality gates, parallel
architecture and security review, Git delivery, independent pull request
review, CI monitoring, human merge approval, squash merge, and post-merge
validation. The repository root allowlist, hygiene documentation, tests,
`.gitignore`, and `AGENTS.md` are extended for the new `.flowgraph/` entry.

## 2. Background and Context

NexSignVault owns its canonical quality commands through the root `Makefile`
and `frontend/` workspace scripts, and its quality-integrity validator enforces
an explicit root-entry allowlist over physical filesystem entries. OpenCode
FlowGraph 2.0.1 discovers only project-local definitions under `.flowgraph/`.

## 3. Problem Statement

Every delivery prompt had to restate preparation, validation, review, Git, pull
request, and merge requirements, duplicating repository policy and allowing
steps to be skipped.

## 4. Motivation

Declarative workflows keep the delivery sequence deterministic while durable
requirements remain in `AGENTS.md`, engineering documentation, and skills.

## 5. Objectives

Provide feature delivery, bug fixes, refactoring, documentation, code review,
repository audit, quality validation, dependency updates, and release
validation workflows; compose shared definitions; keep runtime state out of
Git; register the new root entry; document usage and recovery.

## 6. Non-Objectives

Do not change product code, quality gates, coverage thresholds, lint rules,
dependencies, commands, or GitHub workflows. Do not replace existing
validators or create a custom orchestration engine.

## 7. Requirements

Workflow files live directly in `.flowgraph/` with file stems matching names;
use only supported FlowGraph schema fields; resolve existing agents; keep
`.flowgraph/state/` ignored; update the root allowlist, validator tests,
hygiene documentation, and `AGENTS.md`; leave canonical commands unchanged.

## 8. Acceptance Criteria

`.flowgraph/` contains the documented workflows; FlowGraph native validation
reports every workflow valid with resolved agents; the root allowlist accepts
`.flowgraph/` and rejects `frontend/.flowgraph/`; `.gitignore` excludes
`.flowgraph/state/`; docs and `AGENTS.md` are updated; the record and
changelog are valid; `pnpm quality` passes.

## 9. Existing Implementation Analysis

The repository root is governed by an explicit allowlist in
`frontend/scripts/governance/validate-quality-integrity.mjs`; unknown root
entries fail quality. No `.flowgraph/` directory existed. Quality runs through
`make quality` at the root and `pnpm quality` in `frontend/`.

## 10. Impact Analysis

New `.flowgraph/` definitions, `.gitignore` runtime-state exclusion, validator
allowlist and duplicate-tooling rule, validator tests, hygiene documentation,
a short `AGENTS.md` update, workflow-automation documentation, this record, and
the changelog entry. No source or dependency change.

## 11. Architecture and Design

Workflows: `feature-delivery.yaml` (preparation → ralph-coordinator →
`quality-validation` call → parallel architecture/security fork with
`nex-review-integrator` join → nex-git-manager delivery → independent PR
review → nex-ci-monitor → human merge-approval → squash merge →
nex-post-merge-validator), `quality-validation.yaml`, `code-review.yaml`,
`repository-audit.yaml`, `release-validation.yaml`, and composed wrappers
`bug-fix.yaml`, `refactoring.yaml`, `documentation.yaml`, and
`dependency-update.yaml` calling `feature-delivery`.

## 12. Alternatives Considered

Duplicating the full graph per workflow was rejected in favor of nested
composition. Placing workflows under `frontend/` was rejected because
FlowGraph resolves them from the project directory (`frontend/` is the pnpm
workspace root, not the project root).

## 13. Technical Decisions

Nodes use global `nex-*` agents and the unchanged `ralph-coordinator`. Limits
bound steps, time, retries, recovery, and repeated transitions. The merge node
starts behind a human approval gate until automatic merge is authorized.

## 14. Implementation Strategy

Create workflows, extend the root allowlist and duplicate-tooling rule with
tests, add the ignore rule, update documentation and `AGENTS.md`, validate
with FlowGraph native validation, then run the canonical quality pipeline.

## 15. Atomic Commit Plan

`feat(tooling): integrate FlowGraph delivery workflows` with
`Implementation: IMP-0100`.

## 16. Detailed Implementation

Workflow files use only supported schema fields (`version`, `name`,
`description`, `entry`, `limits`, node `agent`/`label`/`next`/`routes`/`human`/
`fork`/`join`/`workflow`). The validator `allowedRootEntryKinds` gains
`.flowgraph`, `inspectFrontendGlobalTooling` rejects `frontend/.flowgraph`.

## 17. Affected Files and Modules

`.flowgraph/*.yaml`, `.gitignore`, `AGENTS.md`, `README.md`,
`frontend/docs/architecture/ARCHITECTURE_COMPLIANCE.md`,
`frontend/docs/engineering/REPOSITORY_HYGIENE.md`,
`frontend/docs/engineering/WORKFLOW_AUTOMATION.md`,
`frontend/scripts/governance/validate-quality-integrity.mjs`,
`frontend/scripts/governance/validate-quality-integrity.test.mjs`,
`frontend/docs/implementation-plan/0100-flowgraph-workflow-integration.md`,
`frontend/CHANGELOG.md`.

## 18. Public API and Contract Changes

None. Make and pnpm commands are unchanged.

## 19. Dependencies

No dependency is added by IMP-0100. IMP-0101 adds the exact pinned
`@alvarolorentedev/opencode-flowgraph@2.0.1` development dependency for the
standalone validator; the OpenCode plugin itself remains a global installation.

## 20. Data and State Changes

FlowGraph run state is written to `.flowgraph/state/`, which is ignored.

## 21. Security Considerations

Workflows reuse least-privilege global agents. FlowGraph blocks workflow-node
mutation of `.git`, `.github`, `.opencode`, `.flowgraph`, `AGENTS.md`, and
`opencode.json(c)`. No credentials live in workflow files.

## 22. Performance Considerations

No product or pipeline performance change.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None; no visual change.

## 26. Error Handling

Workflow outcomes route failures back to implementation; limits bound loops
and retries; blocked and failed runs retain durable evidence.

## 27. Edge Cases

Validator tests cover the allowed root entry, duplication under `frontend/`,
and the ignored state directory; workflow routes cover dirty trees, changed PR
heads, interruptions, and human rejection.

## 28. Unit Testing Strategy

Extend `validate-quality-integrity.test.mjs` with positive and negative cases
for `.flowgraph/` root ownership and duplicate-tooling rejection; existing
documents and link validators cover the new documentation.

## 29. Actual Unit Test Results

Final `pnpm quality` ran 106 web test files and 668 web tests (including the
FlowGraph workflow validation suite added by IMP-0101), plus the workspace
package suites. The quality-integrity tests cover the `.flowgraph/` root entry,
the `frontend/.flowgraph/` duplication rejection, and the runtime-state ignore
rule. The ESLint duplicate-literal rule required shared `flowgraphDirectoryName`
constants in the validator and its test.

## 30. Quality Gate Results

`make quality` (which delegates to `pnpm quality`) exited 0 on 2026-12-27:
lint (governance, ESLint, Stylelint, FlowGraph workflow validation,
agents/skills, design, architecture, duplicates, dead code), typecheck,
formatting, unit tests and coverage (92.99% statements, 85.3% branches, 94.68%
functions, 93.54% lines), contract generation, production build, and mock
isolation all passed with thresholds unchanged.

FlowGraph native validation for the NexSignVault project location reported 9
of 9 workflows valid and `feature-delivery` resolved all 10 agents, including
`ralph-coordinator`; the node label length limit (80 characters) was corrected
during validation.

## 31. Migration and Compatibility

Additive; hooks, CI, and commands are unchanged.

## 32. Rollback Strategy

Remove `.flowgraph/`, the allowlist and tooling-rule changes with their tests,
the ignore rule, documentation, and the record with its changelog entry.

## 33. Risks and Mitigations

Risk: root allowlist drift — mitigated by validator tests and hygiene
documentation. Risk: committed runtime state — mitigated by `.gitignore`.

## 34. Known Limitations

FlowGraph 2.0.1 has no global workflow discovery and does not serialize
concurrent runs in one checkout; run one write workflow per checkout.

## 35. Implementation Deviations

The initial implementation session had no Git mutation authorization, so the
planned single-record commit was consolidated with IMP-0101: the lint
validation gate depends on the workflows added here. Git delivery runs through
the repository `feature-delivery` workflow in Conventional Commits and one
pull request whose final paragraph carries the `Implementation: IMP-0100` and
`Implementation: IMP-0101` trailers.

## 36. Implementation Progress

2026-12-27: Plan created and validated; nine workflows, the root allowlist
and duplicate-tooling rule with tests, the ignore rule, the hygiene and
workflow-automation documentation, and the `AGENTS.md` update were added;
FlowGraph native validation confirmed all workflows and resolved agents.
Review follow-up made the `.flowgraph/state/` ignore rule a required hygiene
pattern with a negative test, aligned wrapper descriptions with the shared
lifecycle, and recorded `.flowgraph/` in the root architecture and README
inventories. Final `make quality` passed with 668 web tests and 92.99%
statement coverage.

## 37. Related Resources

`frontend/docs/engineering/QUALITY_GATES.md`,
`frontend/docs/engineering/IMPLEMENTATION_WORKFLOW.md`,
`frontend/docs/engineering/REPOSITORY_HYGIENE.md`, IMP-0099, IMP-0097.

## 38. Final Outcome

NexSignVault now owns project-local FlowGraph workflows, a registered
`.flowgraph/` root entry enforced by the quality-integrity validator and its
tests, ignored runtime state, and workflow documentation. Canonical Make and
pnpm commands are unchanged and `pnpm quality` passes.

## 39. Validation Plan

1. FlowGraph native validation for the NexSignVault project location: every
   workflow valid with resolved agents.
2. `git check-ignore` confirms `.flowgraph/state/` ignored and workflow YAML
   tracked-eligible.
3. Run `pnpm implementation:validate` and `pnpm quality` in `frontend/` (or
   `make quality` at root) including the extended quality-integrity tests.
4. Confirm `AGENTS.md` and `frontend/AGENTS.md` limits remain satisfied and
   Markdown links resolve.
5. Record actual results in this record and the changelog.

## 40. Mandatory Implementation Workflow

1. Read applicable AGENTS.md files and skills.
2. Create and validate this record and its changelog entry.
3. Implement the workflows, validator, and documentation.
4. Add focused unit tests.
5. Execute applicable skills.
6. Run lint and governance validations.
7. Run affected tests through `pnpm quality`.
8. Run type checking through `pnpm quality`.
9. Run build and contract checks through `pnpm quality`.
10. Correct findings at the root cause.
11. Record actual results in this record and the changelog.
12. Create atomic Conventional Commits when Git delivery is authorized.
