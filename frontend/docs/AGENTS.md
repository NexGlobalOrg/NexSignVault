# Frontend documentation instructions

- Keep technical requirements canonical, actionable, and aligned with
  executable repository configuration.
- Put architecture evidence and ownership boundaries in `architecture/`;
  place engineering policies and verification commands in `engineering/`.
- Keep audits evidence-based: distinguish verified implementation from intent,
  mock/demo behavior from production, and measured results from estimates.
- Avoid duplicating policy text. Link to the authoritative policy and update
  related references when that source changes.
- Validate local Markdown references and use source links that support claims.
- Follow [repository hygiene](./engineering/REPOSITORY_HYGIENE.md) for ignore
  ownership, generated artifacts, secrets, and lockfile preservation.
- Use `pnpm docs:check` and `pnpm format:check` for documentation changes.
