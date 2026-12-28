# Frontend agent ecosystem

## Scope and discovery

Open the repository root as the VS Code workspace; the shared editor settings
resolve frontend tools from `frontend/`. Copilot custom agents and skills are
discovered from the repository-root `.github/agents/` and `.github/skills/`
directories. The six profiles below own existing frontend and repository
capabilities only. No backend directory or backend agent is defined.

## Activation and ownership matrix

| Request or finding                                                      | Agent                           | Canonical skill                 | Mode           |
| ----------------------------------------------------------------------- | ------------------------------- | ------------------------------- | -------------- |
| Feature composition, module ownership, dependency direction             | `frontend-architecture`         | `frontend-architecture`         | Implementation |
| Mock API, persistence, fixtures, demo isolation                         | `frontend-mock-backend`         | `frontend-mock-backend`         | Implementation |
| Accessible transitions, presence, reduced motion                        | `frontend-motion-system`        | `frontend-motion-system`        | Implementation |
| Source declarations, OpenAPI, generated contract documentation          | `frontend-source-documentation` | `frontend-source-documentation` | Implementation |
| A concrete lint, type, architecture, dependency, or unit-test failure   | `frontend-quality-validation`   | `frontend-quality-validation`   | Implementation |
| Implementation records, changelog, commit trailers, or Git range checks | `frontend-quality-validation`   | `repository-governance`         | Implementation |
| Repository-wide policy or requirement assessment                        | `repository-compliance`         | `repository-compliance`         | Read-only      |

Names use approved ownership prefixes: `frontend-` for frontend-application
capabilities, `repository-` for repository-wide governance, compliance, and
release validation, and `backend-` reserved for a future backend application.
The `frontend-development` and `frontend-accessibility` and
`frontend-component-testing` skills have no dedicated agent profile; they are
activated by the owning implementation agent for that work.

Use the `repository-compliance` agent to gather evidence, not to make changes.
Choose one implementation owner for a bounded change and involve the
`frontend-quality-validation` agent only when a concrete gate finding needs
remediation. Combine skills
when a task crosses responsibilities; the skill remains the detailed
procedure, while the agent profile identifies ownership and constraints.

## Complexity and boundaries

- **Low:** isolated unit-tested behavior within one owning feature or package;
  one specialist agent is sufficient.
- **Medium:** behavior crossing frontend modules or shared UI boundaries;
  identify the owning module first and add the architecture skill when needed.
- **High:** OpenAPI/generated contracts, package boundaries, or centralized
  quality policy; keep the canonical owner explicit and validate each affected
  consumer.

These complexity labels guide scope selection; they do not authorize broader
changes. Root `contracts/` remains the canonical API source outside the
frontend workspace. There is no dedicated contract-generation agent yet;
use the `frontend-source-documentation` agent only for documentation tasks and
escalate contract-generation ownership rather than inventing a new workflow.

## Handoff and permissions

The profiles do not declare automatic `handoffs` or an orchestrator. Pass a
concise handoff containing the requirement, changed paths, evidence, remaining
risks, and exact validation status when changing roles. Implementation profiles
use the editor's default tool access and must follow their profile constraints.
The `repository-compliance` agent is restricted to `read` and `search` tools and must not
edit files or invoke mutating commands.

All roles preserve the permanent unit-test-only strategy across both
repositories, every current frontend package, mock backends, custom tooling,
and future backend modules. Agents must not recommend or generate E2E,
integration, browser automation, visual-regression, screenshot-comparison, or
acceptance suites. Archived audit reports may describe earlier automation but
do not override this current policy. The standard quality pipeline runs unit
tests with enforced coverage and static governance checks.

## Validation and known limitations

`pnpm agents:check` validates registered boundaries, profile frontmatter,
required profile sections, capability ownership, read-only tools, and skill references. It also invokes
`pnpm skills:check`, which validates skill structure and catalog/matrix parity.
These checks do not prove that the VS Code UI loaded a profile; editor
discovery must be confirmed by opening `frontend/` and reviewing its agent and
skill lists.

There are no frontend agents for a backend, production API, authentication,
signature execution, legal evidence, or other unimplemented prototype
capabilities. Add a profile only when an owned implementation boundary and a
separate capability justify it; record that boundary and its owner before
introducing a new role.
