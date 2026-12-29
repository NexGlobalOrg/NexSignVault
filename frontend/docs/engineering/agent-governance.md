# Agent governance

## Scope and discovery

Run tooling from the repository root or `frontend/` workspace; editor-specific
settings are intentionally not stored in the repository. Repository-owned
custom agents and skills live in the repository-root `.agents/agents/` and
`.agents/skills/` directories. The six profiles below own existing frontend and
repository capabilities only. No backend directory or backend agent is defined.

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

## Purpose and inheritance

`AGENTS.md` files describe meaningful instruction boundaries, not filesystem
boundaries. Read the repository root file and every applicable `AGENTS.md`
from the root through the target directory. Treat applicable instructions as
cumulative; avoid conflicts rather than relying on a precedence order. A child
file may specialize an ancestor rule but must not silently weaken it.

The [official VS Code custom-instructions reference](https://code.visualstudio.com/docs/agents/reference/custom-instructions-reference)
documents that the Copilot harness discovers root, working-directory,
intermediate, and target-path `AGENTS.md` files and combines applicable
instructions without a general precedence order. VS Code's separate Local
harness requires `chat.useAgentsMdFile` for root instructions and
`chat.useNestedAgentsMdFiles` for nested files; nested discovery is
experimental and disabled by default. Since the workspace cannot guarantee
which harness or settings a user selects, the explicit ancestor-reading
workflow remains mandatory. Links to other files are references, not proof
that the linked content has been loaded.

## Boundary registry

[`agents.config.json`](../../../agents.config.json) is the machine-readable
source of truth. The [governance checker](../../scripts/governance/validate-agent-instructions.mjs)
enforces required placement, registered boundaries, structural discovery,
references, names, and size.

| Boundary                          | Ownership and reason                                                                                                   |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                       | Repository-wide engineering, architecture, authorization, and quality requirements.                                    |
| `contracts/`                      | Language-independent API sources are owned outside the frontend workspace.                                             |
| `frontend/`                       | Independently managed web application and sole JavaScript workspace.                                                   |
| `frontend/docs/`                  | Shared documentation ownership and canonical-source rules.                                                             |
| `frontend/packages/<package>/`    | Each direct-child package manifest defines an independently maintained workspace package.                              |
| `frontend/src/modules/contacts/`  | Owns contact application ports, contract-backed HTTP adapters, and contact collection workflows.                       |
| `frontend/src/modules/envelopes/` | Owns envelope application contracts, API/validation adapters, display models, forms, and workflows.                    |
| `frontend/src/modules/documents/` | Owns workspace document ports, HTTP validation, and file-library presentation.                                         |
| `frontend/src/modules/templates/` | Owns template application ports, contract-backed HTTP adapters, and template lifecycle workflows.                      |
| `.agents/`                        | Repository-root vendor-neutral AI instructions, custom-agent profiles, and skill workflows.                            |
| `.github/`                        | Repository-root GitHub configuration: CI workflows and templates.                                                      |
| `.husky/`                         | Repository-root Git hooks route validation for the monorepo and affected frontend paths.                               |
| `frontend/scripts/`               | Repository governance and quality tooling uses specialized parsing, physical root ownership checks, and focused tests. |

The registry requires each explicit boundary to have a meaningful
justification. Packages are discovered from direct-child
`frontend/packages/*/package.json` files rather than a duplicated package
inventory. A module with files under `domain/` or `application/` is a
structural candidate; register it with a reason before adding its
module-level `AGENTS.md`. The current `dashboard` area has no domain or application layer; its
presentation and demo data inherit `frontend/AGENTS.md` rather than creating
another instruction boundary.

See [Frontend agent ecosystem](./agent-governance.md) for role ownership,
activation, complexity, handoff, permissions, and current limitations.

## Placement rules

- Add a file only at a required, discovered, or explicitly registered
  boundary. Do not create files in every directory, component, hook, or
  architectural layer.
- Do not add a `frontend/src/AGENTS.md` that repeats the application rules.
  Add a module file only for distinct domain/application responsibility.
- Keep independent package guidance at the package root. Subdirectories
  inherit it unless they have a separately approved invariant that cannot be
  expressed there.
- Keep frontend documentation under `frontend/docs/`; GitHub-specific
  configuration belongs to the repository-root `.github/` directory;
  repository-owned AI instructions, agent profiles, and skills live in root
  `.agents/`. Do not create nested `.github` directories; the quality-integrity
  validator rejects them outside dependency, generated, and fixture subtrees.
  No `backend/` directory is created by this policy.
- Keep Serena project configuration at the repository root. Add an `AGENTS.md`
  only when a distinct instruction boundary needs specialized rules;
  configuration directories do not automatically require one.
- Do not add project instruction files to generated output, caches, vendored
  content, or third-party dependency directories. Put generation guidance at
  the owning source boundary.

## Naming and ownership

- Repository-owned agents and skills use descriptive lowercase kebab-case names
  with an approved ownership prefix: `frontend-` for frontend-application
  capabilities, `repository-` for cross-cutting repository governance,
  compliance, and release validation, and `backend-` for a future backend
  application.
- `backend-` names are reserved and rejected while the backend application does
  not exist (`backend/go.mod` absent); do not create empty backend agents or
  skills prematurely.
- Cross-cutting skills use repository-wide names instead of an incorrect
  `frontend-` or `backend-` prefix.
- Canonical discovery paths are repository-root `.agents/agents/<name>.agent.md`
  and `.agents/skills/<name>/SKILL.md`; the skill directory and metadata name
  must match, and skill reference documents live beside the skill under
  `.agents/skills/<name>/references/` (never in `frontend/skills/`). Do not maintain duplicate copies at nested `.github` locations or
  in tool-specific directories; `AGENTS.md`, `AGENTS.md`-based agents, and the
  repository skills are the single source consumed by supported integrations.
- `pnpm agents:check` validates agent and skill naming, ownership prefixes,
  owner-skill references, and discovery paths; the quality-integrity validator
  rejects nested `.github` directories.

## Content and validation

- Keep every `AGENTS.md` non-empty and at or below 200 physical lines; this is
  a ceiling, not a target.
- State only actionable, scope-specific rules. Link to canonical policies
  rather than duplicating global requirements.
- Use exact `AGENTS.md` capitalization. Keep Markdown references and
  repository-root `.agents/skills/<name>/SKILL.md` references valid. Custom
  agents belong in repository-root `.agents/agents/<name>.agent.md` and must
  have valid agent frontmatter. The repository validators enforce the canonical
  `.agents` layout; `.github/` remains for GitHub-specific workflows and
  templates.
- `agents.config.json` discovers package roots and domain/application module
  candidates, validates explicit justification, rejects stale registrations,
  and rejects unregistered instruction files. `pnpm agents:check` also
  validates custom agent metadata and referenced skills.
- Extend [`validate-agent-instructions.test.mjs`](../../scripts/governance/validate-agent-instructions.test.mjs) when
  changing discovery or policy. Tests cover missing boundaries, inheritance
  without redundant files, specialization, stale/new packages and modules,
  references, filename case, generated/external paths, empty files, and line
  limits.
- `pnpm agents:check` runs placement governance and skill validation.
  `pnpm docs:check` invokes it in local checks, Husky hooks, CI, and the full
  `pnpm quality` pipeline.

## Maintenance and semantic review

Before adding, moving, or removing an instruction file, read it fully, identify
unique guidance, compare it with its ancestor and canonical documentation,
preserve valid information, update references, and add or revise focused
governance tests. A new package is structurally required to own an instruction
file; a new business module must first be reviewed and registered with an
evidence-based reason. Remove registry entries when their boundaries cease to
exist.

Static checks cannot determine whether a business boundary is semantically
important or whether its instructions are complete. Reviewers must justify
those decisions from actual architecture evidence; do not treat a successful
checker as proof of semantic completeness.

Refresh Graphify after instruction ownership or source relationships change
from the repository root with `make graphify` or `graphify update . --force`,
then run `graphify check-update .` to verify that no semantic re-extraction is
pending. From `frontend/`, run `graphify update ..` and `graphify check-update ..`
so output lands in the canonical root `graphify-out/`; never create a nested
frontend graph. A non-forced `graphify update .` can additionally confirm that
the structural graph has no changes.
