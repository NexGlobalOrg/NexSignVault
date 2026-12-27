<!--
The pull request title becomes the squash commit subject on main. Use a
Conventional Commit header with a required scope and at most 72 characters,
for example: fix(governance): validate GitHub squash merge messages
-->

## Change

Describe the frontend or repository change, and why it is needed.

## Verification

- [ ] `pnpm quality` passes from `frontend/`.
- [ ] Affected tests, documentation, and skills are updated.
- [ ] No credentials or unrelated changes are included.

## Implementation traceability

<!--
Keep every body line within 100 characters: this body becomes the squash commit
body. Keep the trailers below as the final paragraph and replace the
placeholder with one Implementation: IMP-#### line per implementation record
changed by this pull request. A missing, malformed, unknown, unchanged, or
unreleased reference fails the required quality check.
-->

Implementation: IMP-####
