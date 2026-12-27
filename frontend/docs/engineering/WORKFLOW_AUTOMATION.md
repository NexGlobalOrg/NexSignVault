# Workflow automation

OpenCode FlowGraph orchestrates the NexSignVault delivery lifecycle. Workflow
definitions live in [`.flowgraph/`](../../../.flowgraph) at the repository
root and compose the global `nex-*` agents and skills with the unchanged Ralph
implementation agents. The root `Makefile` and `frontend/` workspace commands
remain the authoritative quality gates; workflows only decide execution order
and route failures back to implementation.

## Global prerequisites

The FlowGraph plugin is installed in the global OpenCode configuration
(`~/.config/opencode/opencode.jsonc`) with an exact version (`2.0.1`, the
current non-prerelease `latest` channel). Global agents (`nex-preparation`,
`nex-quality-reviewer`, `nex-architecture-reviewer`, `nex-security-reviewer`,
`nex-review-integrator`, `nex-git-manager`, `nex-pull-request-reviewer`,
`nex-ci-monitor`, `nex-post-merge-validator`) and global skills
(`quality-validation`, `architecture-review`, `pull-request-review`,
`github-delivery`, `post-merge-verification`) are shared across repositories.
The `ralph-*` agents are unchanged and `ralph-coordinator` is invoked directly
as the implementation node.

## Available workflows

| Workflow             | Purpose                                                                                              |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| `feature-delivery`   | Full lifecycle: preparation, implementation, quality, parallel reviews, delivery, merge, post-merge. |
| `bug-fix`            | Composed wrapper that runs the shared delivery lifecycle for bug fixes.                              |
| `refactoring`        | Composed wrapper that runs the shared delivery lifecycle for refactoring.                            |
| `documentation`      | Composed wrapper that runs the shared delivery lifecycle for documentation changes.                  |
| `dependency-update`  | Composed wrapper that runs the shared delivery lifecycle for dependency updates.                     |
| `code-review`        | Read-only independent review of the current pull request or branch diff.                             |
| `repository-audit`   | Read-only quality, architecture, and security audit with evidence.                                   |
| `quality-validation` | Canonical quality gates only; also called by `feature-delivery`.                                     |
| `release-validation` | Release and dependency-consumption metadata, shared contracts, and vendor baseline checks.           |

The project directory is the repository root, so workflows run repository
commands through the root `Makefile` (`make lint`, `make test`,
`make quality`) or the `frontend/` workspace scripts that the agents discover
from `AGENTS.md` and this documentation. Every definition must stay valid
under FlowGraph's own validator (schema, reachable nodes, resolved agents,
called workflows); do not add another workflow parser.

## Validation

`pnpm lint` (and therefore `pnpm quality` and `make quality`) runs
`node scripts/governance/validate-workflow-definitions.mjs` from `frontend/`.
The script executes the official standalone FlowGraph CLI from the pinned
`@alvarolorentedev/opencode-flowgraph@2.0.1` development dependency against the
monorepo-root `.flowgraph/` directory and reports its diagnostics for any
invalid workflow. The check needs no OpenCode service, credentials, or global
configuration, so it behaves identically locally and in CI.

The same CLI can be run directly from `frontend/`:

```sh
pnpm exec flowgraph --project .. list --json
pnpm exec flowgraph --project .. validate feature-delivery
```

The standalone validator is structural: it checks YAML syntax, schema keys,
route targets, workflow references, and recursive calls, and reports agent
compatibility as unchecked. Verify agent resolution locally with the OpenCode
plugin validation when changing workflow structure.

## Running

Start a workflow from the OpenCode session opened at the repository root:

```text
/flowgraph list
/flowgraph run feature-delivery "Add a settings timezone selector"
/flowgraph runs
/flowgraph graph <runID>
```

The objective is only a short change description; preparation discovers the
canonical commands, implementation record, changelog entry, and branch from
the repository instructions.

Monitoring and control use the installed FlowGraph surfaces: the TUI
`/flowgraph` panel (inspect the active session, select a session, use workflow
controls, answer human decisions) and the FlowGraph RPC (`getRun`,
`getRunGraph`, `pauseRun`, `resumeRun`, `respondRun`, `cancelRun`). The human
`merge-approval` node in `feature-delivery` blocks until a person answers
`approved` or `rejected`; keep this gate until automatic merging is explicitly
authorized.

## Failure, retry, and recovery

- Every node reports a structured outcome through `flowgraph_report`; the
  workflow routes `changes_requested`, `blocked`, or failed quality calls back
  to implementation and a new review cycle.
- `limits` bound steps, wall-clock time, node time, result retries, recovery
  attempts, and repeated transitions; a repeated transition sequence fails the
  run instead of looping.
- Pausing drains active nodes and resumes from a checkpoint; cancelling is
  terminal. An interrupted run is reconciled when the plugin restarts and
  blocks conservatively when native execution cannot be confirmed stopped.
- Workflow nodes cannot modify `.git`, `.github`, `.opencode`, `.flowgraph`,
  `AGENTS.md`, or `opencode.json(c)`; make those edits in a normal session.

## Concurrency and state

Run one write workflow per checkout at a time: parallel runs share the working
tree and FlowGraph does not serialize them. Independent read-only review
branches inside one run are safe. FlowGraph runtime state is written to
`.flowgraph/state/`, which is ignored and never committed.

## Workspace orchestration

The same FlowGraph workflows also run from the `nex-workspace` directory for
one, several, or all repositories. Canonical workspace definitions live in
`nex-workspace/.flowgraph`, with a sanitized versioned copy in the organization
staging at `nex-workspace/organization/workflows/workspace/`. Each repository
keeps its own branch, commits, pull request, review, CI, merge, and post-merge
governance, so a workspace run never combines repositories in one branch,
commit, pull request, or merge. Workspace paths are named in prose only; this
repository links no path outside NexSignVault.

## Known limitations

FlowGraph 2.0.1 discovers only project-local definitions, validates agents from
the native agent list, and treats the run scope as orchestration-only.
Background shell or subagent execution inside a node is blocked unless the
plugin is configured otherwise.
