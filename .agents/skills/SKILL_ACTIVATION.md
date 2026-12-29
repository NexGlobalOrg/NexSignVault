> Canonical skill tree: `.agents/skills/`. OpenCode discovery is configured
> by root `opencode.jsonc`; Clients that support `.agents/skills/` use the canonical tree directly.

# Project skill activation matrix

This matrix is discoverable with the native `.agents/skills/`
project-skill location supported by Copilot.

| Skill                                                                     | Activate when                                                                                                                                                                                              |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [repository-governance](./repository-governance/SKILL.md)                 | Mandatory for every implementation, bug fix, refactor, documentation, dependency, or configuration change; combine with applicable technical skills.                                                       |
| [frontend-source-documentation](./frontend-source-documentation/SKILL.md) | Creating, changing, reviewing, or auditing source declarations, behavior, schemas, modules, or architecture contracts.                                                                                     |
| [frontend-architecture](./frontend-architecture/SKILL.md)                 | Creating or restructuring web features, application state, dependency direction, reusable UI, or design-system components.                                                                                 |
| [frontend-motion-system](./frontend-motion-system/SKILL.md)               | Adding or changing transitions, presence, reduced-motion behavior, or motion tokens.                                                                                                                       |
| [frontend-mock-backend](./frontend-mock-backend/SKILL.md)                 | Changing mock API behavior, fixtures, persistence, browser-worker startup, or production/demo isolation.                                                                                                   |
| [frontend-quality-validation](./frontend-quality-validation/SKILL.md)     | A lint, type, test, coverage, dependency, security, contract, architecture, documentation, skill, or quality check reports a finding.                                                                      |
| [repository-release-validation](./repository-release-validation/SKILL.md) | Adding, updating, auditing, or troubleshooting Nex UI dependency, GitHub Packages registry/auth, consumer build, or vendor-tarball policy.                                                                 |
| [repository-compliance](./repository-compliance/SKILL.md)                 | Performing a comprehensive audit of repository requirements, source, configuration, tests, CI, hooks, documentation, skills, or Graphify.                                                                  |
| [frontend-development](./frontend-development/SKILL.md)                   | Implementing or auditing product capabilities, interactions, journeys, or feature coverage.                                                                                                                |
| [frontend-accessibility](./frontend-accessibility/SKILL.md)               | Mandatory for any visible UI/style change (page, component, form, dialog, table, pagination, upload, spacing/radius/token, theme, layout/copy) and for completing the visual quality gate and self-review. |
| [frontend-component-testing](./frontend-component-testing/SKILL.md)       | Adding, changing, or reviewing component, hook, module, or adapter tests; fixing defects with regression tests; or addressing coverage findings.                                                           |

Activate every skill whose scope applies. Frontend source documentation applies alongside implementation skills whenever
source declarations change. Frontend quality validation applies when a
mandatory check reports a finding. Repository compliance is reserved for
repository-wide audits; it does not replace the focused implementation
workflows.

Skills supplement repository `AGENTS.md` instructions and never override
mandatory quality or safety policies. See the [skill catalog](./README.md).

## Lifecycle activation

Apply the directly relevant skills at each lifecycle phase; select skills by task scope rather than activating unrelated skills. Reading a skill is not sufficient: apply its requirements and record its evidence.

| Lifecycle phase                   | Required or recommended skills                                                                                                                                                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial analysis                  | `repository-governance`, `repository-compliance`, `frontend-architecture`                                                                                                                      |
| Architecture discovery            | `frontend-architecture`, `frontend-mock-backend`, `frontend-source-documentation`                                                                                                              |
| Implementation planning           | `repository-governance`, `frontend-architecture`                                                                                                                                               |
| Independent plan review           | `repository-governance`, `frontend-architecture`, `repository-compliance`                                                                                                                      |
| Branch preparation                | `repository-governance`                                                                                                                                                                        |
| Implementation                    | `frontend-development`, `frontend-architecture`, `frontend-accessibility`, `frontend-motion-system`, `frontend-mock-backend`, `frontend-source-documentation`, `repository-release-validation` |
| Unit testing                      | `frontend-component-testing`                                                                                                                                                                   |
| Independent implementation review | `frontend-architecture`, `frontend-accessibility`, `frontend-source-documentation`, `repository-compliance`                                                                                    |
| Documentation                     | `frontend-source-documentation`, `frontend-development`, `frontend-accessibility`, `repository-compliance`                                                                                     |
| Security review                   | `repository-release-validation`, `frontend-mock-backend`, `repository-compliance`                                                                                                              |
| Canonical quality validation      | `frontend-quality-validation`, `frontend-component-testing`, `repository-governance`                                                                                                           |
| Commit preparation                | `repository-governance`                                                                                                                                                                        |
| Pull request creation             | `repository-governance`, `repository-release-validation`                                                                                                                                       |
| Independent PR review             | `repository-compliance`, `frontend-architecture`, `frontend-quality-validation`                                                                                                                |
| CI validation                     | `repository-governance`, `frontend-quality-validation`, `repository-release-validation`                                                                                                        |
| Post-merge verification           | `repository-governance`, `repository-compliance`                                                                                                                                               |
