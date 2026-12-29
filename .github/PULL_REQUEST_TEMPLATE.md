<!--
The pull request title becomes the squash commit subject on main. Use a
Conventional Commit header with a required scope and at most 72 characters,
for example: fix(governance): validate GitHub squash merge messages
-->

## Change

Describe the scope, motivation and frontend or repository changes, including
why they are needed.

## Validation evidence

List the exact commands and checks actually run with their results and CI links.

- [ ] Full canonical `pnpm quality` passes from `frontend/`.
- [ ] Applicable implementation, architecture, security and documentation checks pass.
- [ ] Affected tests, documentation, and skills are updated.
- [ ] No credentials or unrelated changes are included.

## Independent review and merge ownership

- [ ] Independent PR review verified the actual diff, traceability, architecture,
      security, documentation, stale data, reviewed HEAD/base and required CI checks.
- [ ] All PR findings were corrected and required validations rerun.
- [ ] This PR remains open for manual owner merge. Never automatically merge or enable
      auto-merge; never bypass hooks or branch protection.

## Implementation traceability

<!--
Keep every body line within 100 characters: this body becomes the squash commit
body. Keep the trailers below as the final paragraph and replace the
placeholder with one Implementation: IMP-### line per implementation record
changed by this pull request. A missing, malformed, unknown, unchanged, or
unreleased reference fails the required quality check.
-->

Implementation: IMP-###
