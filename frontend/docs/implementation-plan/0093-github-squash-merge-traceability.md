---
id: IMP-0093
title: "GitHub squash merge and commit traceability"
repository: nexsignvault/frontend
area: "implementation-traceability"
type: "governance"
status: COMPLETED
created: 2026-12-27
updated: 2026-12-27
completed: 2026-12-27
related_implementations: ["nex-ui:IMP-0099", "IMP-0083"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0093 — GitHub squash merge and commit traceability

## 1. Executive Summary

Make NexSignVault implementation traceability compatible with GitHub squash
merges by adapting the validated Nex UI policy: squash commits use the pull
request title and body, the pull request message is validated before merge,
GitHub's documented multi-commit squash shape is read section by section, and
several valid implementation references are accepted while missing, malformed,
unknown, unchanged, or unreleased references still fail.

## 2. Background and Context

`main` accepts squash merges only and the repository is configured with
`squash_merge_commit_title: PR_TITLE` and `squash_merge_commit_message:
PR_BODY`. The frontend governance validator required exactly one trailer parsed
by `git interpret-trailers`, which cannot read implementation references that
GitHub nests inside its own multi-commit squash bullet blocks.

## 3. Problem Statement

A squash merge created by GitHub can place `Implementation:` lines inside
`* subject` sections, so the generated commit no longer carries a parseable
trailer and the incoming-range check rejects reviewed work.

## 4. Motivation

Pull requests must land on `main` with the same Conventional Commit and
implementation-traceability guarantees that local commits satisfy, without
rewriting history or weakening validation.

## 5. Objectives

Adapt the Nex UI solution to the monorepo layout; validate the pull request
message in CI; accept both squash shapes and multiple references; keep strict
reference validation; add positive and negative unit tests; document the
contract in the frontend policies.

## 6. Non-Objectives

Do not rewrite history or force-push; do not add a blanket historical
exception; do not relax Commitlint rules; do not change remote rules or
settings; do not duplicate workflows outside the repository-level `.github`.

## 7. Requirements

Same canonical rules locally, in the root hooks, in pull request validation and
on `main`; each referenced identifier must exist as a frontend record, be
changed by the same commit or pull request, and carry an `[Unreleased]` changelog
entry; malformed or repeated references fail.

## 8. Acceptance Criteria

`pnpm implementation:validate`, Commitlint, the governance unit tests and
`pnpm quality` pass in `frontend/`; a pull request message without a valid
reference fails; the root `quality` workflow validates the pull request
message; repository squash settings remain pull request title and body.

## 9. Existing Implementation Analysis

`frontend/scripts/governance/validate-implementation-records.mjs` validated one trailer per
commit, `validateCommitRange` passed only head records, and the root
`.github/workflows/quality.yml` validated only commit ranges. No nested
`frontend/.github/workflows` file exists, so the repository-level workflow is
the single canonical definition.

## 10. Impact Analysis

Frontend governance validator, `frontend/package.json` scripts, governance unit
tests, the root workflow, a new root pull request template, frontend
engineering documentation, `AGENTS.md` files, the traceability skill, the
changelog and this record.

## 11. Architecture and Design

One traceability rule set serves every environment: `parseSquashCommitSections`
detects the documented multi-commit shape, `implementationReferences` extracts
identifiers, `validateImplementationReferences` validates each identifier
against records, changed frontend paths and Unreleased changelog identifiers,
and `validatePullRequest` applies the same rules to a pull request message.

## 12. Alternatives Considered

A historical exception for squash commits was rejected because the message
shape is documented and supportable; disabling trailer checks was rejected
because it weakens governance; keeping GitHub's default squash message was
rejected because it discards pull request trailers.

## 13. Technical Decisions

Reuse the Nex UI implementation adapted to frontend-relative paths and the
monorepo repository root; run Commitlint on each squash section; accept one or
more valid references instead of exactly one; add the `implementation:pr`
command and a workflow step.

## 14. Implementation Strategy

Mirror the validated Nex UI helpers in the frontend validator, add the pull
request command, extend the root workflow, add tests for both squash shapes and
every rejection path, update the policies and skill, then run the full
pipeline.

## 15. Atomic Commit Plan

One commit: `fix(governance): validate GitHub squash merge messages`.

## 16. Detailed Implementation

`parseSquashCommitSections` requires `* subject` blocks followed by a
`---------` separator and generated trailer lines; anything else keeps ordinary
commit rules. Each section needs its own reference, and Commitlint runs on each
section message as well as the whole commit.

## 17. Affected Files and Modules

`frontend/scripts/governance/validate-implementation-records.mjs`,
`frontend/scripts/governance/validate-implementation-records.test.mjs`,
`frontend/package.json`, `.github/workflows/quality.yml`,
`.github/PULL_REQUEST_TEMPLATE.md`,
`frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md`,
`frontend/docs/engineering/IMPLEMENTATION_WORKFLOW.md`,
`frontend/.github/skills/implementation-traceability/SKILL.md`, `AGENTS.md`,
`frontend/AGENTS.md`, `frontend/CHANGELOG.md`, this record.

## 18. Public API and Contract Changes

New exported validator helpers and the `implementation:pr` command; existing
finding texts are preserved apart from the trailer-count message.

## 19. Dependencies

None.

## 20. Data and State Changes

None; repository squash settings were already corrected and remain unchanged.

## 21. Security Considerations

No permission or rule change; validation runs inside the existing root quality
workflow.

## 22. Performance Considerations

Section parsing and reference checks are linear in message size; range
validation adds one Commitlint call per squash section.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

Findings name the offending section, identifier, or missing changelog entry;
no failure is swallowed and no gate is skipped.

## 27. Edge Cases

Ordinary bodies containing markdown bullets, missing separator, malformed
`Implementation:` values, repeated identifiers, unknown records, unchanged
records, identifiers without Unreleased changelog entries, and root-only
commits or pull requests that change no frontend files.

## 28. Unit Testing Strategy

Vitest suites cover both squash shapes, multiple references, every rejection
path, changelog collection, and ordinary-commit behaviour.

## 29. Actual Unit Test Results

`pnpm exec vitest run scripts/governance/validate-implementation-records.test.mjs` → 1 file,
60 tests passed (49 existing plus 11 new squash, footer, and reference cases).

## 30. Quality Gate Results

Full `pnpm quality` executed in `frontend/`; results recorded in section 36.

## 31. Migration and Compatibility

Existing ordinary commits keep working; no historical commit needs an
exception.

## 32. Rollback Strategy

Revert the commit; the previous single-trailer validator returns unchanged
repository behaviour.

## 33. Risks and Mitigations

Risk: a markdown bullet list mimics the squash shape — mitigated by requiring
the separator, trailer-only footer, and per-section references. Risk: an
unrelated record could be referenced — mitigated by requiring the record to be
changed by the same commit, to be frontend-owned, and to have an Unreleased
changelog entry.

## 34. Known Limitations

The section parser accepts only GitHub's documented bullet layout; other
generated layouts fall back to ordinary commit rules.

## 35. Implementation Deviations

The rule changed from exactly one trailer to one or more valid references so a
pull request can cover several implementation records.

## 36. Implementation Progress

2026-12-27: validator helpers, pull request command, root workflow step, pull
request template, documentation, skill, and tests updated; full quality
pipeline executed; repository squash settings verified unchanged.

2026-12-27: the first merged pull request squash commit (`8a255a2`) showed the
GitHub footer shape: the generated `---------` separator and `Co-authored-by`
trailer follow the pull request body, so Git's trailer parser saw only the
footer and the implementation references disappeared. `stripGeneratedFooter`
now removes the generated footer before trailer parsing: either the
`---------` separator followed exclusively by trailer lines, or the trailing
`Co-authored-by` paragraph GitHub appends without a separator. Both merged
squash commits (`8a255a2` and `ed92f0d`) validate in the ordinary range check
without any historical exception. Positive and negative tests cover both
layouts; `pnpm exec vitest run scripts/governance/validate-implementation-records.test.mjs`
passes with 60 tests.

## 37. Related Resources

`frontend/scripts/governance/validate-implementation-records.mjs`, `.github/workflows/quality.yml`,
`nex-ui:IMP-0099`, IMP-0083.

## 38. Final Outcome

Pull request and squash messages are validated with the same canonical rules as
local commits across hooks, CI, and the monorepo root workflow.

## 39. Validation Plan

Run `pnpm exec vitest run scripts/governance/validate-implementation-records.test.mjs`,
`pnpm implementation:validate`, `pnpm lint`, `pnpm typecheck`,
`pnpm lint:architecture`, `pnpm test`, and `pnpm quality` in `frontend/`;
confirm the root workflow validates pull request messages and that repository
squash settings remain pull request title and body.

## 40. Mandatory Implementation Workflow

1. Read AGENTS instructions and skills. 2. Record created. 3. Validator adapted.
2. Tests added. 5. Focused suites run. 6. Governance, lint, typecheck and
   architecture checks run. 7. Full `pnpm quality` run. 8. Findings corrected.
3. Evidence recorded. 10. Changes committed through a pull request.
