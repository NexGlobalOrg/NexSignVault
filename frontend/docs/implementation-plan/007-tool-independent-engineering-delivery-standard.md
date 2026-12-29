---
id: IMP-007
title: "Adopt the permanent tool-independent engineering delivery standard"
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
remediation_of: [IMP-001, IMP-002, IMP-003, IMP-004, IMP-005, IMP-006]
remediation_reason: "IMP-001 engineering baseline, IMP-002 commit-range validation, IMP-003 documentation standardization, IMP-004 vendor-neutral agent assets, IMP-005 skill standards and IMP-006 FlowGraph removal remain active delivery records; this change establishes the permanent tool-independent delivery standard without replacing those implementations."
breaking_change: false
affected_versions: []
---

# IMP-007 — Adopt the permanent tool-independent engineering delivery standard

## 1. Executive Summary

Adopt the permanent tool-independent engineering delivery standard in this repository without FlowGraph or another orchestration framework.

## 2. Background and Context

Organization IMP-006 defines the mandatory 18-step lifecycle. Repository instructions, docs, templates, skills and existing validators must express and enforce deterministic parts of it.

## 3. Problem Statement

Current lifecycle documentation is tied to removed FlowGraph automation and lacks explicit deterministic template and manual-merge safeguards.

## 4. Motivation

Every change type needs one durable, tool-independent delivery standard owned by the repository.

## 5. Objectives

Document the complete lifecycle; update AGENTS, engineering docs, implementation template, PR template and relevant skills; extend existing validators and regression tests.

## 6. Non-Objectives

Do not create a new orchestration tool, duplicate validators or skills, modify global Ralph agents, or automatically merge PRs.

## 7. Requirements

Cover all 18 lifecycle steps; preserve definitive AI resource layout; enforce deterministic template/traceability/manual-merge expectations in existing validators; add positive and negative regression tests; keep semantic review in existing skills.

## 8. Acceptance Criteria

All active instructions, docs, templates and skills state the standard; existing validators enforce deterministic markers and tests pass positive/negative cases; full canonical quality passes; branch/commit/PR delivery follows the standard without auto-merge.

## 9. Existing Implementation Analysis

Existing implementation workflow, traceability, quality-gate documents, implementation/PR templates, skills and governance validators were inspected.

## 10. Impact Analysis

Governance documentation, templates, skills, existing validator rules/tests, Graphify outputs, CHANGELOG and this record; no runtime behavior changes.

## 11. Architecture and Design

Use existing document/template owners and existing validators. Semantic criteria remain in existing review skills and reviews; deterministic markers are validated in existing validators.

## 12. Alternatives Considered

A new validator or new skill would duplicate existing governance and was rejected. Tool-specific workflow files were rejected by the standard.

## 13. Technical Decisions

Extend existing validator ownership to check required lifecycle/template/PR markers, with positive and negative tests, without weakening existing gates.

## 14. Implementation Strategy

Update docs/templates/skills, extend existing validators and tests, refresh Graphify, run focused and full canonical quality, independent reviews, deliver on dedicated branch.

## 15. Atomic Commit Plan

Commit 1 records the standard in AGENTS/docs/templates/skills with IMP-007 and changelog. Commit 2 extends existing validators and positive/negative regression tests with evidence.

## 16. Detailed Implementation

Implementation outcomes and observed command evidence are recorded as work proceeds.

## 17. Affected Files and Modules

root AGENTS.md and frontend/AGENTS.md, engineering docs, implementation plan template, PR template, relevant skills, existing governance validators and tests, Graphify outputs, CHANGELOG, IMP-007 record.

## 18. Public API and Contract Changes

No runtime API changes; repository governance contract adds the permanent delivery standard and deterministic template checks.

## 19. Dependencies

No new dependencies.

## 20. Data and State Changes

None.

## 21. Security Considerations

Preserves hooks, branch protection, required CI, security checks, traceability and never-auto-merge policy; prohibits bypass and suppression.

## 22. Performance Considerations

Validator additions are small static document checks; no runtime impact.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

Not applicable.

## 25. Theme and UI/UX Considerations

Not applicable.

## 26. Error Handling

Validator diagnostics identify missing lifecycle/template/PR markers and fail closed.

## 27. Edge Cases

Planning-only records remain PLANNED; active records satisfy prospective sequencing; historical records remain untouched.

## 28. Unit Testing Strategy

Add focused positive and negative tests in each existing governance validator test suite under the unit-only policy.

## 29. Actual Unit Test Results

Reconciled-branch focused `validate-documentation.test.mjs`, `validate-quality-integrity.test.mjs` and `validate-skill-structure.test.mjs` passed (3 files / 116 tests), including positive and negative delivery-standard marker cases. Full `make quality` passed: contracts 6 files / 23 tests, validation 8 / 52, mock-backend 18 / 95, eslint-plugin 16 / 202, web 105 / 716; total 153 test files / 1,090 tests, web coverage 92.95/85.45/94.55/93.54.

## 30. Quality Gate Results

`pnpm implementation:validate`, `pnpm format:check`, Graphify update and `graphify check-update .` passed. Full `make quality` exited 0 with lint, governance, quality-integrity zero-suppression checks, ESLint, Stylelint, architecture, dead-code, typecheck, coverage, production build and mock-isolation verification. `make repository-check` exited 0 (569 files checked, 19 AGENTS.md files, 6 agent profiles, 11 skills).

## 31. Migration and Compatibility

Existing repositories retain their effective AI resource layout; no duplicate trees or runtime migration.

## 32. Rollback Strategy

Revert the dedicated branch/commits without rewriting history.

## 33. Risks and Mitigations

Risk of brittle marker checks or stale docs; mitigated by positive/negative tests, semantic review skills and full quality gates.

## 34. Known Limitations

The pull request remains open for independent review, required CI on the final reviewed HEAD/base, and owner-controlled manual merge; organization/workspace configuration changes remain outside this repository PR.

## 35. Implementation Deviations

None.

## 36. Implementation Progress

2026-12-29: Recreated the approved delivery-standard work on current main as a reconciled update to PR https://github.com/NexGlobalOrg/NexSignVault/pull/23 after backing up the original branch `4f933d7` locally, with tag and external Git bundle. Added the 18-step permanent tool-independent standard to workflow/traceability docs, root and frontend AGENTS.md instructions, implementation and PR templates, and relevant skills; extended existing documentation and governance validators with positive/negative tests; refreshed Graphify; advanced status to `AWAITING_DELIVERY` after full local validation. Independent review, required CI on the final reviewed HEAD/base and owner-controlled manual merge remain pending.

2026-12-29: Independent PR review follow-up wrapped the new pull request template checklist lines onto continuation lines so every template body line stays within the 100-character commitlint limit while preserving all required marker phrases; formatting, marker validation and hook validation were rerun.

## 37. Related Resources

Organization delivery-standard plan, Organization implementation-lifecycle documentation, repository traceability and quality-gate documentation, global Ralph agents preserved unchanged.

## 38. Final Outcome

AWAITING_DELIVERY: reconciled permanent tool-independent delivery standard, templates, skills and deterministic validator coverage are complete on updated PR https://github.com/NexGlobalOrg/NexSignVault/pull/23 with actual local validation evidence recorded. Independent review, required CI for the final reviewed HEAD/base, manual owner-controlled merge and separate post-merge verification remain pending. The record remains `AWAITING_DELIVERY` until observed merge and post-merge evidence exist.

## 39. Validation Plan

Run focused governance, quality-integrity and skill positive/negative tests, `pnpm implementation:validate`, `pnpm format:check`, Graphify refresh/check, `make quality`, and `make repository-check`; verify standard markers and template checks, run independent review and required PR checks. Do not merge the PR.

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
