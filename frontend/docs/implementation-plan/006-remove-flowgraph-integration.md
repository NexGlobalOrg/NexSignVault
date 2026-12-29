---
id: IMP-006
title: "Remove FlowGraph integration from NexSignVault"
repository: nexsignvault/frontend
area: "governance"
type: "governance"
status: AWAITING_DELIVERY
created: 2026-12-28
updated: 2026-12-29
completed: null
related_implementations: []
related_issues: []
related_pull_requests:
  - "https://github.com/NexGlobalOrg/NexSignVault/pull/23"
related_decisions: []
depends_on: []
remediation_of: [IMP-001, IMP-002, IMP-003, IMP-004, IMP-005]
remediation_reason: "IMP-001 engineering baseline, IMP-002 commit-range validation, IMP-003 documentation standardization, IMP-004 vendor-neutral agent assets and IMP-005 skill standards remain active delivery records; this change removes obsolete FlowGraph governance dependencies without replacing those implementations."
breaking_change: false
affected_versions: []
---

# IMP-006 — Remove FlowGraph integration from NexSignVault

## 1. Executive Summary

Remove FlowGraph-specific instructions, documentation, configuration and validation from this repository while retaining independent engineering safeguards and historical delivery records.

## 2. Background and Context

The repository was created through an owner-authorized governance reset that centralized FlowGraph workflow ownership at the workspace level. FlowGraph integration is now being removed from the workspace and Organization.

## 3. Problem Statement

Active repository instructions, docs, package-manager configuration and validator rules still require or describe removed workspace FlowGraph tooling.

## 4. Motivation

Repository engineering rules must remain truthful, self-contained and executable without FlowGraph or another orchestration framework.

## 5. Objectives

Remove active FlowGraph references in this repository. Keep quality gates, hooks, security checks, traceability, skills and historical records intact.

## 6. Non-Objectives

Do not modify historical implementation records or changelog history. Do not add a replacement orchestration framework. Do not merge pull requests.

## 7. Requirements

Update all active references and remove the obsolete product-local FlowGraph directory guard and its fixtures while retaining the pre-existing IMP-005 skill-content rejection of retired FlowGraph guidance as defense-in-depth. Preserve canonical AI resource layout and unrelated pending changes. Add regression tests for changed validator behavior.

## 8. Acceptance Criteria

No active FlowGraph workflow requirements remain in repository instructions, docs, skills, config or validators, with only the retained IMP-005 skill-content rejection rule, negative fixtures, historical records and generated Graphify references allowed; focused tests and full canonical quality pass; Graphify outputs contain no active FlowGraph tooling nodes; changes are delivered on a dedicated branch.

## 9. Existing Implementation Analysis

Identified active references in AGENTS.md, engineering documentation, relevant skills, package-manager permission configuration and existing governance validators/tests.

## 10. Impact Analysis

Only governance documentation, skills, validator rules/tests, generated Graphify outputs and package-manager permission entries change; runtime code and independent quality gates are unaffected.

## 11. Architecture and Design

Remove obsolete requirements and rules from existing owners instead of adding validators or skills. Historical records remain unchanged.

## 12. Alternatives Considered

Keeping rejected FlowGraph directory guards was rejected because the plugin and workspace workflows are removed. A replacement orchestrator was rejected by scope.

## 13. Technical Decisions

Delete the product-local FlowGraph directory guard and its FlowGraph-specific fixtures, document the reduced defense-in-depth path in repository hygiene (retained root allowlist, nested GitHub and duplicate frontend configuration checks, `.agents`/skill ownership validation and the pre-existing IMP-005 skill-content rejection of retired FlowGraph guidance), and preserve unrelated configuration ownership checks.

## 14. Implementation Strategy

Edit active instructions, skills, docs and configuration; update existing validator and regression tests; refresh Graphify; run focused and full canonical gates; review and deliver on the dedicated branch.

## 15. Atomic Commit Plan

Commit 1 updates active docs, skills, AGENTS and package-manager configuration with the IMP-006 record and changelog. Commit 2 updates the existing governance validator and its positive/negative regression tests with the record evidence.

## 16. Detailed Implementation

Implementation outcomes and observed command evidence are recorded as work proceeds.

## 17. Affected Files and Modules

Repository AGENTS instructions, engineering docs, relevant skills, package-manager workspace configuration, existing governance validator and tests, Graphify outputs, CHANGELOG and IMP-006 record.

## 18. Public API and Contract Changes

No public runtime API changes; repository governance contracts remove only obsolete FlowGraph requirements.

## 19. Dependencies

No dependency additions. Remove obsolete FlowGraph package permission configuration if present.

## 20. Data and State Changes

None.

## 21. Security Considerations

No security gate or credential boundary is weakened; FlowGraph-specific dead rules are removed. Restore from the private Organization recovery backup if needed.

## 22. Performance Considerations

Validator work decreases by removing obsolete directory traversal; no runtime impact.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

Not applicable.

## 25. Theme and UI/UX Considerations

Not applicable.

## 26. Error Handling

Existing validator diagnostics remain actionable; changed validator tests cover the removed rule.

## 27. Edge Cases

Dependency, generated-output and fixture directories remain excluded by existing structural checks; unrelated pending changes stay untouched.

## 28. Unit Testing Strategy

Run focused existing governance validator tests covering removed rules and retained positive/negative cases under the unit-only policy.

## 29. Actual Unit Test Results

Reconciled-branch focused `validate-documentation.test.mjs`, `validate-quality-integrity.test.mjs` and `validate-skill-structure.test.mjs` passed (3 files / 116 tests), including positive and negative delivery-standard marker cases. Full `make quality` passed: contracts 6 files / 23 tests, validation 8 / 52, mock-backend 18 / 95, eslint-plugin 16 / 202, web 105 / 716; total 153 test files / 1,090 tests, web coverage 92.95/85.45/94.55/93.54.

## 30. Quality Gate Results

`pnpm implementation:validate`, `pnpm format:check`, Graphify update and `graphify check-update .` passed. Full `make quality` exited 0 with lint, governance, quality-integrity zero-suppression checks, ESLint, Stylelint, architecture, dead-code, typecheck, coverage, production build and mock-isolation verification. `make repository-check` exited 0 (569 files checked, 19 AGENTS.md files, 6 agent profiles, 11 skills).

## 31. Migration and Compatibility

No consumer migration required. Documentation now describes repository-owned quality gates without FlowGraph.

## 32. Rollback Strategy

Revert the dedicated branch/commits or restore resources from the verified private Organization backup without rewriting history.

## 33. Risks and Mitigations

Risk of stale references or broken links; mitigated by targeted searches, link checks, focused tests and full quality gates.

## 34. Known Limitations

The pull request remains open for independent review, required CI on the final reviewed HEAD/base, and owner-controlled manual merge; no remote completion is claimed before merge and post-merge verification.

## 35. Implementation Deviations

None.

## 36. Implementation Progress

2026-12-29: Recreated the approved FlowGraph-removal delivery on current main as a reconciled update to PR https://github.com/NexGlobalOrg/NexSignVault/pull/23; original branch `4f933d7` backed up locally as `backup/pr-23-chore-remove-flowgraph-integration-4f933d7`, tag `backup-pr-23-4f933d7` and external Git bundle before rewrite. Reconciled lowercase documentation paths, `.agents/skills` layout, current IMP records, package-manager permissions and Graphify outputs; status advanced to `AWAITING_DELIVERY` after focused tests, full `make quality` and `make repository-check` passed. Independent review, required CI on the final reviewed HEAD/base and owner-controlled manual merge remain pending.

2026-12-29: Independent PR review follow-up wrapped the shared pull request template checklist lines within the 100-character commitlint body limit while preserving required delivery markers; formatting, marker validation and hook validation were rerun.

## 37. Related Resources

Organization FlowGraph-removal plan, Organization recovery backup policy, repository traceability and quality-gate documentation.

## 38. Final Outcome

AWAITING_DELIVERY: reconciled implementation, documentation, skills, templates, validator rules and tests are complete on updated PR https://github.com/NexGlobalOrg/NexSignVault/pull/23 with actual local validation evidence recorded. Independent review, required CI for the final reviewed HEAD/base, manual owner-controlled merge and separate post-merge verification remain pending. The record remains `AWAITING_DELIVERY` until observed merge and post-merge evidence exist.

## 39. Validation Plan

Run focused existing governance validator tests covering the removed FlowGraph rule and delivery-standard markers, `pnpm implementation:validate`, `pnpm format:check`, Graphify refresh/check, and full `pnpm quality`; verify no active FlowGraph references remain in instructions/docs/skills/config/validators, run independent review and required PR checks. Do not merge the PR.

## 40. Mandatory Implementation Workflow

- [x] 1. Read applicable AGENTS.md files and skills.
- [x] 2. Validate the problem, requirements, scope, impact, dependencies and acceptance criteria.
- [x] 3. Create a dedicated branch from the appropriate updated base; never work on main.
- [x] 4. Create and validate this numbered plan and its CHANGELOG entry before edits.
- [x] 5. Obtain independent plan review before implementation.
- [x] 6. Begin implementation only after successful plan review.
- [x] 7. Implement with appropriate specialists, preventing concurrent writes and preserving unrelated changes.
- [x] 8. Run independent implementation reviews and applicable skills.
- [x] 9. Run full canonical lint, formatting, typecheck, tests, coverage, architecture, security checks, builds and quality gates.
- [x] 10. Correct all findings and rerun affected validations.
- [x] 11. Record actual validation evidence in this plan and CHANGELOG.md.
- [x] 12. Create atomic Conventional Commits with descriptive scopes, meaningful bodies and Implementation trailers.
- [x] 13. Execute real Husky hooks; never use --no-verify or validation bypasses.
- [x] 14. Push the dedicated branch and create a pull request with accurate scope, motivation, changes and validation evidence.
- [ ] 15. Obtain independent PR review of actual diff, traceability, architecture, security, documentation, stale data, reviewed HEAD/base and required CI checks.
- [ ] 16. Correct PR findings and rerun required validations.
- [ ] 17. Leave the pull request open for manual owner merge; never automatically merge.
- [ ] 18. After owner merge, verify actual main CI, synchronize safely and finalize delivery evidence.
