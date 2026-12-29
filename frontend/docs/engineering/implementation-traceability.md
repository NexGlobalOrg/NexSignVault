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
[mandatory implementation workflow](./implementation-workflow.md). A numbered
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
`Implementation: IMP-###`. Keep body lines to 100 characters except
necessary URLs. Allowed types are `feat`, `fix`, `refactor`, `perf`, `docs`,
`test`, `build`, `ci`, `chore`, `style`, and `revert`. Scopes name the
architectural owner; do not freeze the scope list.

Breaking changes must follow Conventional Commits and the record must explain
the old and new contracts, consumers, migration, compatibility, and rollback.
Keep commits coherent and independently valid. The observed remote `main`
branch is protected by the active `Protect main` repository ruleset (ID
`30705768`), which requires the `quality` and `Analyze JavaScript and
TypeScript` status checks and allows squash merges only. Re-read live GitHub
settings instead of treating this dated statement as a guarantee, and do not
change remote policy without explicit authorization.

## Pull requests and squash merges

Delivery follows the permanent tool-independent standard in
[the implementation workflow](./implementation-workflow.md): work on a
dedicated branch from the updated base, never directly on `main`; open a pull
request with accurate scope, motivation, changes and validation evidence;
independently review the actual diff, traceability, architecture, security,
documentation, stale data, reviewed HEAD, base freshness and required CI
checks; correct findings and rerun validations; and leave the PR open for
manual owner merge. Never automatically merge, enable auto-merge or bypass
hooks and branch protection.

Both repositories are configured so a GitHub squash merge uses the pull
request title as the subject and the pull request body as the body, and `main`
accepts squash merges only. The pull request is therefore responsible for the
message that lands on `main`.

- Title the pull request with the Conventional Commit header: `type(scope):`
  plus an imperative description, at most 72 characters, no trailing
  punctuation.
- The pull request body becomes the squash body; keep every line within 100
  characters.
- End the body with one `Implementation: IMP-###` line per implementation
  record the pull request changes, kept as the final paragraph so Git parses
  them as trailers.
- Every referenced identifier must name an implementation record in the
  validated tree, that record must be changed by the same commit or pull
  request, and it must have an `[Unreleased]` changelog entry. Unknown,
  malformed, repeated, unchanged, or unreleased references fail.
- `.github/PULL_REQUEST_TEMPLATE.md` carries this contract, and the root
  `quality` workflow runs `pnpm implementation:pr -- <base-sha> <head-sha>
<message-file>` on pull requests, so the squash message is validated with
  the same rules as a local commit.

### GitHub multi-commit squash messages

GitHub can still generate its own multi-commit squash body: every source
commit is listed as a `* subject` section followed by a `---------` separator
and generated trailers. Range validation reads that documented shape section
by section:

- each section is validated as its own message, including Commitlint on its
  subject and body;
- each section must carry at least one valid `Implementation: IMP-###`
  trailer, and every referenced record must exist, be changed by the squash
  commit, and have an `[Unreleased]` changelog entry;
- several implementation identifiers are accepted, exactly like the pull
  request body form;
- any other message, including markdown bullet lists in an ordinary commit
  body, keeps the ordinary commit rules.

No blanket exception exists for historical commits, and historical messages
are never rewritten.

Automated dependency commits use `build(deps): Bump <package>` or
`build(deps-dev): Bump <package>` over frontend dependency metadata only;
`commitlint` ignores that exact subject shape and the automated dependency
policy validates the changed paths, while the pull request still carries the
Conventional subject, a body, and the `Implementation:` trailer with a record
changed by the same pull request.

GitHub squash-merge subjects carry the pull request title followed by the
generated ` (#NN)` pull request number. Commitlint keeps `header-max-length` at
72 characters but measures the header without that trailing suffix, so a pull
request title that fits before merge stays valid on `main`; every other
commitlint rule still runs on the complete message, and the pull request title
is validated without any suffix before merge.

Automated dependency updates, release operations, merges, and reverts require
narrowly documented handling; none is a generic bypass. Historical commit
messages are never rewritten.

## Validation ownership

- `pnpm lint` runs source lint and static record/changelog governance.
- `pnpm implementation:validate` validates current frontend documents.
- `pnpm implementation:validate -- --staged` reads the Git index snapshot.
- The root `commit-msg` hook runs Commitlint for every commit and validates the
  implementation references against staged records when frontend paths change.
- `pnpm implementation:pr -- <base-sha> <head-sha> <message-file>` validates a
  pull request title and body as its future squash commit message. Changed
  paths come from the merge base of base and head; an unresolvable base uses
  the same default-branch merge-base fallback, and when no merge base exists
  validation fails closed instead of treating every frontend path in the head
  tree as changed.
- The root `pre-push` hook runs the existing unit-only quality command and
  outgoing commit checks; frontend records are required only for commits that
  change frontend-owned files. A new-branch push resolves its base from
  `refs/remotes/<remote>/<branch>`, then the merge base with the default
  branch, then the all-zero full-history base.
- GitHub Actions validates record/changelog state, commit conventions, the
  incoming range, the pull request message on pull requests, and existing
  quality gates. The `quality` workflow passes raw `BASE_SHA`, `HEAD_SHA`, and
  `DEFAULT_BRANCH` event values to `pnpm lint:commits`; range resolution is
  centralized in `resolveCommitRange` inside the frontend governance validator.
  An explicit all-zero base validates full reachable history including the root
  commit and never consults a merge base. A resolvable non-zero base validates
  exactly `base..head`, or the head commit itself when that range is empty. A
  missing non-zero base (such as a rewrite-era `github.event.before`) tries the
  merge base with `refs/remotes/origin/<default>`, then
  `refs/heads/<default>`, and otherwise validates full reachable history. An
  unresolvable head, empty/omitted base, or unexpected Git failure throws with
  command context. The default branch comes from `options.defaultBranch`, then
  `DEFAULT_BRANCH`, then `main`.

Checks must report actionable failures and exit nonzero. They never stage or
discard files, amend commits, or swallow errors. CI must fetch enough history
to resolve the incoming range and fail if it cannot.

## Release and hosted governance

The repository has no release workflow and this change does not publish
packages, create tags, or alter remote branch settings. The observed remote
`main` branch is protected by repository ruleset `Protect main` (ID `30705768`)
with required `quality` and `Analyze JavaScript and TypeScript` checks and
squash-only merges; live GitHub settings remain the source of truth.

## Lifecycle evidence and sequencing

Status values distinguish planned, in-progress, locally validated, awaiting
delivery, blocked, and completed work. `LOCALLY_VALIDATED` requires completed
unit-test and quality evidence; `AWAITING_DELIVERY` records the pending commit,
pull request, CI, or merge action or precise blocker; `COMPLETED` requires the
repository completion date and observed delivery/post-merge evidence. Strict
prospective sequencing blocks later active or completed work behind an earlier
active record. A later record may proceed only when its frontmatter lists every
earlier active blocker in `remediation_of` and provides a substantive
`remediation_reason`; earlier-only targets prevent circular remediation chains.
Only the current `IMP-###` records participate in governance validation.

## Repository tooling ownership

Repository quality commands are self-contained and do not depend on external
workflow orchestration or sibling repositories. `NexSignVault` owns its repository-specific
tooling and OpenCode configuration; shared workspace/global configuration is
outside this repository.

## Configuration ownership

- **Global:** `~/.config/opencode/opencode.jsonc` owns user-global MCP servers,
  global plugins, and global agents/skills in `~/.config/opencode/`.
- **Workspace:** `nex-workspace/opencode.jsonc` owns shared workspace
  configuration and shared skill sources.
- **Repository:** this repository's root `opencode.jsonc` retains only
  repository-specific discovery. Shared orchestration keys such as `plugins`
  and global MCP servers must not be duplicated here. Project-specific MCP
  integrations may still be configured under `mcp.servers` when they are not
  shared global servers.

## Validation

`pnpm lint` validates repository-specific configuration ownership, documentation
references, and policy consistency without requiring external orchestration.

See [repository hygiene](./repository-hygiene.md) and [quality gates](./quality-gates.md).
