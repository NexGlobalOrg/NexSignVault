---
id: IMP-0096
title: "Release and Git governance enforcement"
repository: nexsignvault/frontend
area: "governance"
type: "governance"
status: IN_PROGRESS
created: 2026-12-27
updated: 2026-12-27
completed: null
related_implementations: ["IMP-0093"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0096 — Release and Git governance enforcement

## 1. Executive Summary

Audit the Git and release governance built by previous records, add regression
fixtures that reproduce the GitHub-generated squash messages that previously
failed, and record the agent execution obligations in `AGENTS.md`.

## 2. Background and Context

Commitlint, the root Husky hooks, the implementation-governance validator, the
pull request template, commit-range validation, the release policy, and the
dependency policy already exist. Two historical GitHub squash shapes (the
multi-commit bullet list with two implementation references and the
single-commit co-author paragraph) failed before the validator supported both
generated footer layouts.

## 3. Problem Statement

Nothing pinned those historical message shapes in tests, so a change could
regress them, and the agent execution obligations were scattered across
documents.

## 4. Motivation

Regression fixtures and explicit agent obligations prevent recurrence of the
traceability, squash, and automation failures.

## 5. Objectives

Audit the existing rules, add fixtures for both historical squash shapes and a
negative case, document agent obligations, and run the canonical pipeline.

## 6. Non-Objectives

Do not rewrite any existing governance rule, hook, or validator contract.

## 7. Requirements

Fixtures assert both generated footer layouts validate with real frontend
implementation references and that a message without references still fails.

## 8. Acceptance Criteria

The regression suite passes; `pnpm quality` passes; `AGENTS.md` states the
agent obligations.

## 9. Existing Implementation Analysis

`parseSquashCommitSections`, `stripGeneratedFooter`,
`validateCommitTraceability`, `validateCommitRange`, `validatePullRequest`,
and the automated dependency policy already implement the contracts; the root
`AGENTS.md` lacked the Git-operation obligations.

## 10. Impact Analysis

`frontend/scripts/implementation-governance.test.mjs`, `AGENTS.md`,
`frontend/CHANGELOG.md`, and this record.

## 11. Architecture and Design

Fixtures live in the validator suite and exercise public helpers; no new
production code is required.

## 12. Alternatives Considered

New validator code was rejected because the audit found no functional gap.

## 13. Technical Decisions

Fixtures reproduce the multi-commit bullet shape with two implementation
references, the single-commit co-author paragraph, and a negative message.

## 14. Implementation Strategy

Add fixtures, document obligations, run focused tests and `pnpm quality`, then
commit and open the pull request.

## 15. Atomic Commit Plan

One commit: `test(governance): pin historical squash fixtures`.

## 16. Detailed Implementation

The fixtures assert section subjects, generated footer stripping, and the
traceability result for valid references.

## 17. Affected Files and Modules

See section 10.

## 18. Public API and Contract Changes

None.

## 19. Dependencies

None.

## 20. Data and State Changes

None.

## 21. Security Considerations

No gate is weakened; the negative fixture keeps invalid messages rejected.

## 22. Performance Considerations

None.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

Findings remain actionable through the existing messages.

## 27. Edge Cases

Multi-commit bullets, separator footer, co-author paragraph, and missing
references.

## 28. Unit Testing Strategy

Added fixtures extend the implementation-governance suite.

## 29. Actual Unit Test Results

`pnpm exec vitest run scripts/implementation-governance.test.mjs` → 1 file,
63 tests passed (three new historical squash fixtures).

## 30. Quality Gate Results

`pnpm quality` exited 0 with 105 web test files and 649 tests, web coverage
92.95% statements, 85.25% branches, 94.65% functions, and 93.48% lines.

## 31. Migration and Compatibility

No behavioural change.

## 32. Rollback Strategy

Revert the fixtures and documentation commit.

## 33. Risks and Mitigations

Risk: fixtures drift from the real messages — mitigated by copying the
recorded historical shapes.

## 34. Known Limitations

Fixtures reproduce the recorded message text rather than the full GitHub
payload.

## 35. Implementation Deviations

None.

## 36. Implementation Progress

2026-12-27: Audit completed; regression fixtures and agent obligations added;
validation executed.

## 37. Related Resources

`frontend/scripts/implementation-governance.test.mjs`, `AGENTS.md`, IMP-0093.

## 38. Final Outcome

The historical squash shapes and the agent obligations are pinned in tests and
documentation.

## 39. Validation Plan

Run `pnpm exec vitest run scripts/implementation-governance.test.mjs`,
`pnpm implementation:validate`, and `pnpm quality` in `frontend/`.

## 40. Mandatory Implementation Workflow

1. Read AGENTS and skills. 2. Audit completed. 3. Record and changelog created.
2. Fixtures and obligations added. 5. Focused tests run. 6. Canonical pipeline
   run. 7. Evidence recorded.
