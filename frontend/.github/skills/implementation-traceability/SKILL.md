---
name: implementation-traceability
description: Maintain frontend implementation records, changelog links, Conventional Commits, and Git-aware validation.
---

# Implementation traceability

## When to activate

Use before substantive frontend work that changes behavior, architecture,
dependencies, tooling, CI, or engineering policy. Also use when reviewing a
record, changelog entry, commit message, hook, or commit-range finding.

## Implementation workflow

1. Read the
   [mandatory implementation workflow](../../../docs/engineering/IMPLEMENTATION_WORKFLOW.md),
   [the canonical traceability policy](../../../docs/engineering/IMPLEMENTATION_TRACEABILITY.md),
   the record index, template, and applicable `AGENTS.md` instructions.
2. Allocate the next unused `IMP-####` identifier. Create a frontend-owned
   record with the mandatory workflow checklist and a linked `[Unreleased]`
   changelog entry before implementation. Keep both in `frontend/`.
3. Implement only the planned scope; add/update unit tests and execute
   applicable skills, lint, affected tests, type checks, and build/architecture
   checks. Fix every finding at its source.
4. Record only verified decisions, evidence, affected paths, tests, and
   limitations. Never claim an unexecuted command passed.
5. Use a scoped English Conventional Commit with a meaningful body and one
   `Implementation: IMP-####` trailer against an updated staged record for
   every change, including documentation, dependency, and configuration work.
   Root-only changes also carry a frontend-owned record when governance docs
   live there. Keep unrelated work out of the same commit.
6. Mark the record completed only after acceptance criteria and applicable
   checks pass. Preserve released changelog history and actual version dates.

## Validation and remediation

- Run `pnpm implementation:validate` from `frontend/` for the working tree.
- Run `pnpm implementation:validate -- --staged` to validate the Git index,
  not unstaged or untracked content.
- Let the root `commit-msg` hook validate Commitlint for every commit and the
  staged implementation record when frontend paths change.
- Run `pnpm lint:commits -- <base-sha> <head-sha>` to reproduce CI range
  validation; CI fetches full history and must fail if a range cannot resolve.
- Fix the record, changelog, or commit at its source. Do not stage unrelated
  files, rewrite historical messages, suppress findings, or weaken CI.

## Boundaries

This workflow owns frontend-local traceability; each affected repository owns
its own record. It does not authorize commits, pushes, releases, GitHub rules,
or staging unrelated baseline files. NexSignVault currently has no release
workflow or hosted required-check ruleset.
