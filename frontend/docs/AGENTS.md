# Frontend documentation instructions

- Keep technical requirements canonical, actionable, and aligned with
  executable repository configuration.
- Keep product UX authority in `ux/README.md`; page archetypes, guidelines,
  and anti-patterns must link through that index rather than duplicate one
  another.
- Put architecture evidence and ownership boundaries in `architecture/`;
  place engineering policies and verification commands in `engineering/`.
- Keep audits evidence-based: distinguish verified implementation from intent,
  mock/demo behavior from production, and measured results from estimates.
- Avoid duplicating policy text. Link to the authoritative policy and update
  related references when that source changes.
- Keep the mandatory asynchronous loading-state standard in
  [async-feedback.md](./engineering/async-feedback.md) authoritative; UI,
  component, and skill guidance must link to or reflect it without inventing
  parallel loading policies.
- Validate local Markdown references and use source links that support claims.
- Follow [repository hygiene](./engineering/repository-hygiene.md) for ignore
  ownership, generated artifacts, secrets, and lockfile preservation.
- Use `pnpm docs:check` and `pnpm format:check` for documentation changes.
- Organize maintained frontend documentation by enduring subject; use descriptive lowercase kebab-case directory/file names while preserving `AGENTS.md`, `README.md`, `CHANGELOG.md`, `TEMPLATE.md`, numbered implementation plans/ADRs, screenshots and intentional assets.
- Do not add date-based, timestamp-based, temporary milestone, consolidation/readiness snapshot, empty or duplicate documentation directories. Keep audit findings and validation evidence in implementation records, CHANGELOG and Git history; update the authoritative document instead of creating dated copies.
