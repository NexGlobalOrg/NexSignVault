# Implementation traceability

This frontend policy supplements
[Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/),
[Semantic Versioning 2.0.0](https://semver.org/), and
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/). These are
external standards; repository-local identifiers, required record sections,
commit-body details, hooks, and validation rules are NexSignVault conventions.

## Mandatory workflow

Every feature, fix, refactor, documentation, dependency, and configuration
change follows the
[mandatory implementation workflow](./IMPLEMENTATION_WORKFLOW.md). A numbered
record and linked changelog entry are created and validated before edits;
implementation, tests, skills, lint, type checks, build/architecture checks,
violation correction, evidence, and atomic commits are mandatory steps.

## Record lifecycle

Create one descriptive record under `frontend/docs/implementation-plan/`
before substantive work. YAML frontmatter contains the identifier, title,
repository, area, type, status, dates, related references, breaking-change
state, and affected versions. Use the complete template structure; do not
invent missing issue, PR, ADR, release, or validation data.

Use `PLANNED`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `CANCELLED`, or
`SUPERSEDED`. Preserve real status transitions and progress. Complete a
record only after acceptance criteria and applicable quality gates pass.
Retrospective documentation must distinguish verified evidence from unknown
original intent.

## Changelog

Keep concise categorized entries in `frontend/CHANGELOG.md` under
`[Unreleased]`, with relative links to records. Use `Added`, `Changed`,
`Deprecated`, `Removed`, `Fixed`, or `Security`. A planning-only entry must
identify itself as planned and must not imply delivered behavior. Add a
released version and date only through an actual release.

## Commit policy

Use an English Conventional Commit subject `type(scope): imperative
description`, no longer than 72 characters and without trailing punctuation.
Include a focused, meaningful body, a blank line, and the trailer
`Implementation: IMP-####`. Keep body lines to 100 characters except
necessary URLs. Allowed types are `feat`, `fix`, `refactor`, `perf`, `docs`,
`test`, `build`, `ci`, `chore`, `style`, and `revert`. Scopes name the
architectural owner; do not freeze the scope list.

Breaking changes must follow Conventional Commits and the record must explain
the old and new contracts, consumers, migration, compatibility, and rollback.
Keep commits coherent and independently valid. This repository currently has
no remote default branch or merge policy; do not infer or configure one.

Automated dependency updates, release operations, merges, and reverts require
narrowly documented handling; none is a generic bypass. Historical commit
messages are never rewritten.

## Validation ownership

- `pnpm lint` runs source lint and static record/changelog governance.
- `pnpm implementation:validate` validates current frontend documents.
- `pnpm implementation:validate -- --staged` reads the Git index snapshot.
- The root `commit-msg` hook runs Commitlint for every commit and validates an
  implementation trailer against staged records when frontend paths change.
- The root `pre-push` hook runs the existing unit-only quality command and
  outgoing commit checks; frontend records are required only for commits that
  change frontend-owned files.
- GitHub Actions validates record/changelog state, commit conventions, the
  incoming range, and existing quality gates.

Checks must report actionable failures and exit nonzero. They never stage or
discard files, amend commits, or swallow errors. CI must fetch enough history
to resolve the incoming range and fail if it cannot.

## Release and hosted governance

The repository currently has no remote branch or release workflow. This
implementation may establish frontend changelog conventions but does not
publish packages, create tags, or alter remote branch settings. Because
hosted rulesets are absent, workflow checks cannot be described as required
merge protections until an authorized owner configures them.
