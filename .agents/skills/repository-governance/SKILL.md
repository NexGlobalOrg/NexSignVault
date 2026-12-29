---
name: repository-governance
description: Maintain repository implementation records, changelog links, Conventional Commits, and Git-aware validation across repositories.
---

# Repository governance

Delivery follows the permanent tool-independent standard in
`frontend/docs/engineering/implementation-workflow.md`: dedicated branch from
the updated base, plan/changelog before code, independent plan review,
specialist implementation, independent implementation review, full canonical
quality, recorded evidence, atomic Conventional Commits through real Husky
hooks, PR with accurate scope/evidence, independent PR review of the actual
diff/reviewed HEAD/base/required CI, manual owner merge only (never auto-merge),
and post-merge verification/synchronization.

## When to activate

Use before substantive frontend work that changes behavior, architecture,
dependencies, tooling, CI, or engineering policy. Also use when reviewing a
record, changelog entry, commit message, hook, or commit-range finding.

## Prerequisites

Read root `AGENTS.md`, `frontend/AGENTS.md`, `frontend/docs/engineering/implementation-workflow.md`, `frontend/docs/engineering/implementation-traceability.md`, `frontend/docs/implementation-plan/TEMPLATE.md`, `commitlint.config.mjs`, and workflows.

## Implementation workflow

1. Read the
   [mandatory implementation workflow](../../../frontend/docs/engineering/implementation-workflow.md),
   [the canonical traceability policy](../../../frontend/docs/engineering/implementation-traceability.md),
   the record index, template, and applicable `AGENTS.md` instructions.
2. Allocate the next unused `IMP-###` identifier. Create a frontend-owned
   record with the mandatory workflow checklist and a linked `[Unreleased]`
   changelog entry before implementation. Keep both in `frontend/`.
3. Implement only the planned scope; add/update unit tests and execute
   applicable skills, lint, affected tests, type checks, and build/architecture
   checks. Fix every finding at its source.
4. Record only verified decisions, evidence, affected paths, tests, and
   limitations. Never claim an unexecuted command passed.
   Dependabot commits use the documented `build(deps): Bump <package>` shape
   over frontend dependency metadata only; pull requests still need a record
   change and the `Implementation:` trailer in the pull request body.
5. Use a scoped English Conventional Commit with a meaningful body and
   `Implementation: IMP-###` references against updated staged records for
   every change, including documentation, dependency, and configuration work.
   Root-only changes also carry a frontend-owned record when governance docs
   live there. Keep unrelated work out of the same commit.
6. Plan the squash message before opening a pull request: the pull request
   title is the Conventional Commit header and its body becomes the squash
   body, so it must end with one `Implementation: IMP-###` trailer per
   changed record, follow the 100-character body limit, and keep a reference in
   every GitHub multi-commit squash section.
7. Mark the record completed only after acceptance criteria and applicable
   checks pass. Preserve released changelog history and actual version dates.

## Prohibited patterns

Do not skip plans/changelog/trailers, stage unrelated files, rewrite history, bypass hooks, claim unrun checks, weaken CI, or change remote protections without authorization.

## Related skills

`frontend-quality-validation`, `repository-compliance`, `frontend-source-documentation`, `repository-release-validation`.

## Validation and remediation

- Run `pnpm implementation:validate` from `frontend/` for the working tree.
- Run `pnpm implementation:validate -- --staged` to validate the Git index,
  not unstaged or untracked content.
- Let the root `commit-msg` hook validate Commitlint for every commit and the
  staged implementation record when frontend paths change.
- Run `pnpm lint:commits -- <base-sha> <head-sha>` to reproduce CI range
  validation; CI fetches full history and passes raw `BASE_SHA`, `HEAD_SHA`,
  and `DEFAULT_BRANCH` values to the validator, which resolves ranges
  centrally. An explicit all-zero base validates full reachable history; an
  omitted/empty base or unresolvable head fails; a missing non-zero base tries
  the default-branch merge base and otherwise validates full reachable history.
  Regular commits and GitHub squash messages (pull request title and body, or
  the documented multi-commit `* subject` section shape) share one rule set:
  at least one implementation reference, and every reference must exist, be
  changed by that commit, and carry an `[Unreleased]` changelog entry.
- Run `pnpm implementation:pr -- <base-sha> <head-sha> <message-file>` to
  apply the same rules to a pull request title and body before the squash
  merge; CI runs it on pull requests.
- Fix the record, changelog, or commit at its source. Do not stage unrelated
  files, rewrite historical messages, suppress findings, or weaken CI.

Run from `frontend/`: `pnpm implementation:validate`, `pnpm lint:governance`, `pnpm lint:commits -- <base-sha> <head-sha>`, and `pnpm implementation:pr -- <base-sha> <head-sha> <message-file>`; run root `make quality` for repository-wide gates.

Validation scripts: `frontend/scripts/governance/validate-implementation-records.mjs`.
Configuration files: `commitlint.config.mjs`, `Makefile`, `.github/workflows/quality.yml`.
Regression tests: `frontend/scripts/governance/validate-implementation-records.test.mjs`, `frontend/scripts/governance/validate-quality-integrity.test.mjs`.

## Boundaries

This workflow owns frontend-local traceability; each affected repository owns
its own record. Frontend records, changelog, and documentation stay under
`frontend/`; repository-wide governance, AI instructions, shared
language-independent contracts under root `contracts/`, and the root Makefile
remain repository-root responsibilities. This skill does not itself authorize
commits, pushes, releases, GitHub rules, or staging unrelated baseline files.
On 2026-12-28, the explicitly authorized NexSignVault `main` protection task
created active repository ruleset `Protect main` (ID `30705768`); re-read live
GitHub settings rather than treating this dated skill statement as a guarantee.
See the current `Protect main` repository ruleset; live GitHub settings remain the source of truth.

## Lifecycle and sequencing governance

Use the existing frontmatter status field with `LOCALLY_VALIDATED` and `AWAITING_DELIVERY` added to planned/in-progress/blocked/completed/cancelled/superseded states. Require local test and quality evidence for locally validated work, a recorded delivery action or blocker for awaiting delivery, and precise blocker/action text for blocked work. Do not start unrelated implementation while mandatory work in the repository or dependency chain is incomplete. Independent repositories may run only when files, dependencies and delivery do not conflict.

## Definition of done

The applicable checks, tests, documentation, and traceability evidence pass with existing thresholds intact; remaining visual or semantic limitations are recorded explicitly.

## Evidence

Record plan ID, changelog entry, validation commands/results, commit and PR message checks, hook outcomes, CI evidence, and honest lifecycle metadata.
