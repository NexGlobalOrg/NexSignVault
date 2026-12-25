# NexSignVault AI skill catalog

These skills remain owned by the frontend at `frontend/.github/skills/`.
Open the monorepo root as the VS Code workspace; it is the repository-wide
tooling boundary, while `frontend/` remains the only pnpm workspace.

Use [SKILL_ACTIVATION.md](./SKILL_ACTIVATION.md) to choose workflows. Each skill
owns one implementation or review concern; applicable skills may be combined.

| Skill                                                                 | Primary responsibility                                                                | Does not own                                                   |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [source-code-documentation](./source-code-documentation/SKILL.md)     | Accurate, complete English JSDoc/TSDoc for source declarations.                       | Architecture decisions or compliance status.                   |
| [frontend-architecture](./frontend-architecture/SKILL.md)             | Web feature boundaries, dependency inversion, reusable UI, and design-system use.     | Mock API implementation or repository-wide auditing.           |
| [motion-system](./motion-system/SKILL.md)                             | Accessible motion integration through Nex UI tokens and presence primitives.          | Business state, request timing, or visual verification claims. |
| [mock-backend](./mock-backend/SKILL.md)                               | Mock API, state stores, fixtures, and demo/production isolation.                      | Web feature composition or shared contract ownership.          |
| [quality-gate-integrity](./quality-gate-integrity/SKILL.md)           | Root-cause remediation for concrete quality-gate findings.                            | Broad repository audits.                                       |
| [implementation-traceability](./implementation-traceability/SKILL.md) | Frontend implementation records, changelog links, commit trailers, and validation.    | Product behavior or remote GitHub settings.                    |
| [project-compliance-audit](./project-compliance-audit/SKILL.md)       | Evidence-based repository-wide requirement audits and in-scope corrections.           | Replacing specialized implementation workflows.                |
| [product-completeness](./product-completeness/SKILL.md)               | Product journeys, interaction coverage, and evidence-based completeness.              | Replacing architecture, backend, or quality workflows.         |
| [visual-quality](./visual-quality/SKILL.md)                           | Page composition, responsiveness, themes, typography, motion, and interaction polish. | Replacing frontend architecture or component contracts.        |

Every `SKILL.md` must have valid frontmatter, the required workflow sections,
and no more than 200 physical lines. `pnpm skills:check` validates skill
metadata, line limits, required sections, and catalog/matrix parity; it runs
through `pnpm agents:check` and the canonical `pnpm quality` pipeline.
