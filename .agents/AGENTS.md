# Repository AI configuration instructions

## CI workflows

- Keep mandatory quality commands required and fail the workflow on errors.
- Do not use `continue-on-error`, optional commands, or shell fallbacks to hide
  validation failures.
- Keep CI checks aligned with the canonical `frontend/package.json` quality
  scripts and [quality-gate policy](../frontend/docs/engineering/QUALITY_GATES.md).
- Run frontend workspace commands with `working-directory: frontend` and pin
  actions to full commit SHAs with least-privilege permissions.
- Update this boundary only while changing CI behavior; general repository
  policies are inherited from the root instructions.

## Custom agents and skills

- Keep agents and skills concise, task-oriented, and aligned with current repository
  commands and canonical policies.
- Keep each `SKILL.md` at or below 200 physical lines, with explicit
  activation, implementation, validation/remediation, and boundary guidance.
- Maintain `.agents/skills/README.md` as the skill catalog and
  `.agents/skills/SKILL_ACTIVATION.md` as the activation matrix;
  `pnpm skills:check` validates their parity.
- Keep each `.agent.md` profile aligned with the required responsibility,
  workflow, and constraint sections; `pnpm agents:check` validates its
  frontmatter, skill owner, and permissions.
- Skills supplement applicable `AGENTS.md` instructions; they do not override
  mandatory quality or safety requirements.
- Use the
  [instruction-governance policy](../frontend/docs/engineering/AGENT_INSTRUCTION_GOVERNANCE.md)
  when adding, moving, or consolidating skill guidance.
- Update linked skills when their procedures or enforcement tools change.
- Skills and instructions implement the
  [mandatory implementation workflow](../frontend/docs/engineering/IMPLEMENTATION_WORKFLOW.md);
  keep catalog, activation matrix, and skill procedures in sync when it changes.
- Use descriptive kebab-case names with approved ownership prefixes:
  `frontend-` for frontend capabilities, `repository-` for cross-cutting
  repository governance, compliance, and release validation, and `backend-`
  reserved until a backend application exists. Do not create empty backend
  agents or skills prematurely.
- Keep GitHub-specific configuration in root `.github/`; keep AI instructions,
  agents, and skills in root `.agents/`. Do not create nested `.github`
  directories or duplicate copies for other AI tools.
