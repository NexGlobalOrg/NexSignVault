# Frontend AI customization instructions

- Keep agents and skills concise, task-oriented, and aligned with current repository
  commands and canonical policies.
- Keep each `SKILL.md` at or below 200 physical lines, with explicit
  activation, implementation, validation/remediation, and boundary guidance.
- Maintain `skills/README.md` as the skill catalog and
  `skills/SKILL_ACTIVATION.md` as the activation matrix;
  `pnpm skills:check` validates their parity.
- Keep each `.agent.md` profile aligned with the required responsibility,
  workflow, and constraint sections; `pnpm agents:check` validates its
  frontmatter, skill owner, and permissions.
- Skills supplement applicable `AGENTS.md` instructions; they do not override
  mandatory quality or safety requirements.
- Use the [instruction-governance policy](../docs/engineering/AGENT_INSTRUCTION_GOVERNANCE.md)
  when adding, moving, or consolidating skill guidance.
- Update linked skills when their procedures or enforcement tools change.
- Skills and instructions implement the [mandatory implementation workflow](../docs/engineering/IMPLEMENTATION_WORKFLOW.md); keep catalog, activation matrix, and skill procedures in sync when it changes.
