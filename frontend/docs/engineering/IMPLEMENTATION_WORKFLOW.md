# Mandatory implementation workflow

This document owns the validation contract for every NexSignVault change:
features, bug fixes, refactors, documentation changes, dependency changes, and
configuration or tooling changes. A change is complete only when every
applicable step has been executed successfully and its actual evidence is
recorded in the implementation record and changelog.

## Required sequence

1. Read every applicable `AGENTS.md` from the repository root to the changed
   path and activate applicable skills from
   [the skill catalog](../../../.github/skills/README.md) and
   [activation matrix](../../../.github/skills/SKILL_ACTIVATION.md).
2. Create the next numbered frontend implementation record from
   [the template](../implementation-plan/TEMPLATE.md) and one linked
   `frontend/CHANGELOG.md` `[Unreleased]` entry before substantive edits. Write
   a concrete Validation Plan with the mandatory workflow checklist and run
   `pnpm implementation:validate` before implementation begins.
3. Implement only the planned scope within the owning module and boundaries.
4. Add or update focused unit tests for every changed behavior, rule, or
   defect.
5. Execute every applicable skill and follow its remediation and boundary
   rules.
6. Execute relevant standard and custom lint validations, including
   `pnpm lint`, custom ESLint rules, Stylelint, source-comment checks, and
   architecture gates affected by the change.
7. Execute the affected unit tests.
8. Execute applicable type checking with `pnpm typecheck`.
9. Execute applicable build and architecture validations, including
   `pnpm lint:architecture`, workspace builds, contracts generation checks, and
   production/demo mock-isolation checks when affected.
10. Correct every introduced or affected violation at its root cause. Never
    suppress, skip, weaken, or bypass a finding.
11. Record exact commands and observed outcomes in the record's Actual Unit
    Test Results, Quality Gate Results, and progress sections; update the
    changelog summary to match verified delivery.
12. Create atomic Conventional Commits for coherent completed units, each with
    a meaningful body and `Implementation: IMP-####` trailer. Do not batch
    unrelated work. If the runtime prohibits Git mutation, leave changes
    unstaged and report exact staging commands and commit messages for the
    user.
13. When the change lands through a pull request, write the squash message
    there: a Conventional Commit title, a body within the 100-character limit,
    and one `Implementation: IMP-####` trailer per changed record as the final
    paragraph. `pnpm implementation:pr` validates that message in CI, and
    `main` accepts squash merges only.

## Applicability by change type

Every change requires steps 1, 2, 5, 6, 10, 11, and 12 and a recorded reason
for any inapplicable step. In addition:

| Change type                          | Required extra evidence                                                                                                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Feature, bug fix, refactor           | Focused unit tests for changed behavior, lint, typecheck, affected tests, architecture/build checks, and full `pnpm quality`                                                                     |
| Documentation or governance          | Documentation, link, source-comment, skill/agent, and formatting checks affected by the change; focused validator tests when validation logic changes; `pnpm docs:check` and `pnpm format:check` |
| Dependency or contract change        | Contract/schema generation checks, affected package tests, lint, typecheck, architecture, coverage, production build, mock isolation, and full `pnpm quality`                                    |
| Tooling, hooks, CI, or configuration | Focused tests for changed executable rules or validator behavior, lint, typecheck, affected unit tests, architecture/build checks, and full `pnpm quality`                                       |

When applicability is unclear, run the broader canonical check. Never report
an unexecuted command as passed; record it as not run with the reason.

## Hooks and CI enforcement

- Root `pre-commit` validates the staged implementation record/changelog,
  suppression integrity, documentation/agent/skill checks, and formatting.
- Root `commit-msg` runs Commitlint for every commit and verifies the
  `Implementation: IMP-####` references against staged records.
- Root `pre-push` and CI run `pnpm quality`; outgoing and incoming ranges
  validate commits and implementation records. GitHub squash messages are read
  in both documented shapes, and every referenced record must exist, be
  changed by that commit, and publish an `[Unreleased]` changelog entry.
- Pull request CI runs `pnpm implementation:pr -- <base-sha> <head-sha>
<message-file>` so the pull request title and body are validated as the
  squash commit message before merge. Historical messages are never rewritten.
- CI installs with the frozen lockfile and runs the same unit-only quality
  pipeline. Hooks propagate failures and must not be bypassed with
  `--no-verify`.

## Prohibited behavior

Do not weaken ESLint, TypeScript, Stylelint, coverage, documentation,
architecture, mock-isolation, or quality-integrity gates; do not add inline
suppressions, skipped tests, ignored dependencies, reduced thresholds,
success-shaped fallbacks, or optional commands. Do not add browser, E2E,
integration, visual-regression, screenshot-comparison, or acceptance test
suites. Do not stage unrelated changes, rewrite history, or publish/deploy
without explicit authorization.

## Evidence and completion

The implementation record is the durable evidence trail. It must contain the
plan and Validation Plan before edits, then actual validation commands and
results, deviations, and remaining limitations. Update the linked changelog
summary to verified delivery. Mark a record `COMPLETED` only when all
acceptance criteria and applicable gates pass. See
[quality gates](./QUALITY_GATES.md) and
[implementation traceability](./IMPLEMENTATION_TRACEABILITY.md) for canonical
commands and lifecycle rules.
