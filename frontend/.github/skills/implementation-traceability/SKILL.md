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

1. Read
   [the canonical policy](../../../docs/engineering/IMPLEMENTATION_TRACEABILITY.md),
   the record index, the template, and applicable `AGENTS.md` instructions.
2. Allocate the next unused `IMP-####` identifier. Create a frontend-owned
   record and linked `[Unreleased]` changelog entry before implementation.
   Keep both in `frontend/`; do not create a backend or move frontend docs.
3. Keep the record's status, evidence, decisions, affected files, tests, and
   limitations synchronized with verified progress. Do not invent historical
   intent, references, or successful checks.
4. Use a scoped English Conventional Commit with a meaningful body. Frontend
   changes also require the `Implementation: IMP-####` trailer and an updated
   staged record. Root-only commits use Commitlint but do not require a
   frontend record. Keep unrelated work out of the same commit.
5. Mark the record completed only after its acceptance criteria and applicable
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
