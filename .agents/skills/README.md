# NexSignVault AI skill catalog

These skills are owned at the repository-root `.agents/skills/` boundary and
are discovered from this repository. Agent clients discover `.agents/skills/`
natively; OpenCode discovers the same tree through root `opencode.jsonc`
(`"skills": ["./.agents/skills"]`). Open the monorepo root as the VS Code
workspace; it is the repository-wide tooling boundary, while `frontend/` remains
the only pnpm workspace.

Names use approved kebab-case ownership prefixes: `frontend-` for
frontend-application capabilities, `repository-` for cross-cutting repository
governance, compliance, and release validation, and `backend-` reserved for a
future backend application.

Use [SKILL_ACTIVATION.md](./SKILL_ACTIVATION.md) to choose workflows. Each skill
owns one implementation or review concern; applicable skills may be combined.

| Skill                                                                     | Primary responsibility                                                                                                                      | Does not own                                                    |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [frontend-source-documentation](./frontend-source-documentation/SKILL.md) | Accurate, complete English JSDoc/TSDoc for source declarations.                                                                             | Architecture decisions or compliance status.                    |
| [frontend-architecture](./frontend-architecture/SKILL.md)                 | Web feature boundaries, dependency inversion, reusable UI, and design-system use.                                                           | Mock API implementation or repository-wide auditing.            |
| [frontend-motion-system](./frontend-motion-system/SKILL.md)               | Accessible motion integration through Nex UI tokens and presence primitives.                                                                | Business state, request timing, or visual verification claims.  |
| [frontend-mock-backend](./frontend-mock-backend/SKILL.md)                 | Mock API, state stores, fixtures, and demo/production isolation.                                                                            | Web feature composition or shared contract ownership.           |
| [frontend-quality-validation](./frontend-quality-validation/SKILL.md)     | Root-cause remediation for concrete quality-gate findings.                                                                                  | Broad repository audits.                                        |
| [repository-governance](./repository-governance/SKILL.md)                 | Mandatory implementation workflow, records, changelog links, commit trailers, and validation.                                               | Product behavior or remote GitHub settings.                     |
| [repository-release-validation](./repository-release-validation/SKILL.md) | Published Nex UI exact pins, GitHub Packages registry/auth, and vendor-tarball consumption policy.                                          | Nex UI publication/versioning or product feature ownership.     |
| [repository-compliance](./repository-compliance/SKILL.md)                 | Evidence-based repository-wide requirement audits and in-scope corrections.                                                                 | Replacing specialized implementation workflows.                 |
| [frontend-development](./frontend-development/SKILL.md)                   | Product journeys, interaction coverage, and evidence-based completeness.                                                                    | Replacing architecture, backend, or quality workflows.          |
| [frontend-accessibility](./frontend-accessibility/SKILL.md)               | Product UX guidelines, accessibility, design quality requirements, page archetypes, responsive composition, themes, and visual self-review. | Replacing frontend architecture or component contracts.         |
| [frontend-component-testing](./frontend-component-testing/SKILL.md)       | Component and unit test design with Vitest and Testing Library, regression coverage, and coverage thresholds.                               | Production architecture, mock runtime ownership, or E2E suites. |

The mandatory implementation workflow applies to every feature, fix, refactor,
documentation, dependency, and configuration change; start with the
repository-governance skill and activate every applicable technical skill.

Every `SKILL.md` must have valid frontmatter, the required workflow sections,
and no more than 200 physical lines. `pnpm skills:check` validates skill
metadata, line limits, required sections, and catalog/matrix parity; it runs
through `pnpm agents:check` and the canonical `pnpm quality` pipeline.
