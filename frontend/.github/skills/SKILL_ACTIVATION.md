# Project skill activation matrix

This matrix is discoverable with the native `frontend/.github/skills/`
project-skill location supported by Copilot.

| Skill                                                                 | Activate when                                                                                                                             |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| [source-code-documentation](./source-code-documentation/SKILL.md)     | Creating, changing, reviewing, or auditing source declarations, behavior, schemas, modules, or architecture contracts.                    |
| [frontend-architecture](./frontend-architecture/SKILL.md)             | Creating or restructuring web features, application state, dependency direction, reusable UI, or design-system components.                |
| [motion-system](./motion-system/SKILL.md)                             | Adding or changing transitions, presence, reduced-motion behavior, or motion tokens.                                                      |
| [mock-backend](./mock-backend/SKILL.md)                               | Changing mock API behavior, fixtures, persistence, browser-worker startup, or production/demo isolation.                                  |
| [quality-gate-integrity](./quality-gate-integrity/SKILL.md)           | A lint, type, test, coverage, dependency, security, contract, architecture, documentation, skill, or quality check reports a finding.     |
| [implementation-traceability](./implementation-traceability/SKILL.md) | Starting or reviewing frontend implementation records, changelog entries, hooks, commit messages, or commit-range checks.                 |
| [project-compliance-audit](./project-compliance-audit/SKILL.md)       | Performing a comprehensive audit of repository requirements, source, configuration, tests, CI, hooks, documentation, skills, or Graphify. |
| [product-completeness](./product-completeness/SKILL.md)               | Implementing or auditing product capabilities, interactions, journeys, or feature coverage.                                               |
| [visual-quality](./visual-quality/SKILL.md)                           | Auditing page composition, responsiveness, themes, typography, motion, and interaction polish.                                            |

Activate every skill whose scope applies. Source-code documentation applies
alongside implementation skills whenever source declarations change.
Quality-gate integrity applies when a mandatory check reports a finding.
Compliance audit is reserved for repository-wide audits; it does not replace
the focused implementation workflows.

Skills supplement repository `AGENTS.md` instructions and never override
mandatory quality or safety policies. See the [skill catalog](./README.md).
