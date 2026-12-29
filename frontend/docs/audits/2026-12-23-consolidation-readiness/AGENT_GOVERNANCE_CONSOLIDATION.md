# Agent instruction governance consolidation

> Historical snapshot: the original directory layout below records the state
> at the time of this audit. Current Copilot agents and skills are maintained
> under the repository-root `.agents/agents/` and `.agents/skills/`.

## Outcome

The NexSignVault instruction tree now documents architectural and ownership
boundaries rather than mirroring every directory. Applicable ancestor files
are cumulative, and each additional boundary has a specific purpose recorded
in [`agents.config.json`](../../../../agents.config.json). Documentation
and skills remain under `frontend/`; no `backend/` directory was created.

The registry, placement policy, and inheritance details are defined in
[Agent instruction governance](../../engineering/AGENT_INSTRUCTION_GOVERNANCE.md).
The validator also checks inline-code references to local `docs/*.md` paths,
Markdown links, and skill references.

## Before and after

| Measure                      | Before |  After |           Change |
| ---------------------------- | -----: | -----: | ---------------: |
| `AGENTS.md` files            |     22 |     15 |      -7 (-31.8%) |
| Physical lines               |    982 |    233 |    -749 (-76.3%) |
| UTF-8 bytes                  | 63,432 | 13,048 | -50,384 (-79.4%) |
| Estimated tokens (bytes / 4) | 15,858 |  3,262 | -12,596 (-79.4%) |

Token counts are rough context-size estimates from bytes, not tokenizer
measurements. The final tree has five mandatory boundaries, three specialized
boundaries, six discovered package roots, and one registered business module.
All 15 files are non-empty and below the 200-line ceiling.

## Per-file decisions

| Path                                                     | Decision                                                                                                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `AGENTS.md`                                              | Rewrote as the repository-wide authority; states inheritance and workspace ownership, links to canonical policies, and preserves the no-backend scope. |
| `.agents/AGENTS.md`                                      | Retained CI-specific failure and check requirements only.                                                                                              |
| `contracts/AGENTS.md`                                    | Retained ownership rules for language-independent API sources.                                                                                         |
| `frontend/AGENTS.md`                                     | Rewrote as the app/workspace boundary; delegates detailed policy to canonical docs.                                                                    |
| `frontend/.husky/AGENTS.md`                              | Retained deterministic hook-specific requirements.                                                                                                     |
| `frontend/scripts/AGENTS.md`                             | Retained governance-tooling ownership and test requirements.                                                                                           |
| `frontend/skills/AGENTS.md`                              | Retained skill discovery, activation, and catalog ownership.                                                                                           |
| `frontend/packages/contracts/AGENTS.md`                  | Retained package-local contract generation and export guidance.                                                                                        |
| `frontend/packages/eslint-config/AGENTS.md`              | Retained package configuration ownership; absorbed its former `src/` instruction file.                                                                 |
| `frontend/packages/eslint-plugin-nexsignvault/AGENTS.md` | Retained rule, test, and package export guidance.                                                                                                      |
| `frontend/packages/mock-backend/AGENTS.md`               | Retained mock API, persistence, and demo-mode constraints.                                                                                             |
| `frontend/packages/typescript-config/AGENTS.md`          | Retained shared TypeScript configuration ownership.                                                                                                    |
| `frontend/packages/validation/AGENTS.md`                 | Retained validation package ownership and public-boundary guidance.                                                                                    |
| `frontend/docs/AGENTS.md`                                | Added the shared documentation boundary, canonical-source and link requirements.                                                                       |
| `frontend/src/modules/envelopes/AGENTS.md`               | Added the envelope module boundary for application contracts, adapters, and user workflows.                                                            |

### Consolidated and removed

The unique actionable guidance from each removed file was retained at its
owning package, skill, or canonical documentation boundary. No files were
moved; no guidance was discarded merely to reduce file count.

| Removed path                                                     | New owner for applicable guidance                                                  |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `frontend/packages/eslint-config/src/AGENTS.md`                  | `frontend/packages/eslint-config/AGENTS.md`                                        |
| `frontend/docs/architecture/AGENTS.md`                           | `frontend/docs/AGENTS.md` and canonical architecture docs                          |
| `frontend/docs/engineering/AGENTS.md`                            | `frontend/docs/AGENTS.md` and canonical engineering policies                       |
| `frontend/skills/quality-gate-integrity/AGENTS.md`               | `frontend/skills/frontend-quality-validation/SKILL.md`                             |
| `frontend/skills/source-code-documentation/AGENTS.md`            | `frontend/skills/frontend-source-documentation/SKILL.md`                           |
| `frontend/skills/mock-backend/AGENTS.md`                         | `frontend/skills/frontend-mock-backend/SKILL.md` and mock-backend package guidance |
| `frontend/skills/project-compliance-audit/AGENTS.md`             | `frontend/skills/repository-compliance/SKILL.md`                                   |
| `frontend/skills/frontend-architecture/AGENTS.md`                | `frontend/skills/frontend-architecture/SKILL.md`                                   |
| `frontend/skills/source-code-documentation/references/AGENTS.md` | Parent skill and its reference documents                                           |

## Registry and validation

`agents.config.json` requires the repository root, `contracts/`, `frontend/`,
`frontend/docs/`, and `frontend/skills/`. It justifies `.github/`,
`frontend/.husky/`, and `frontend/scripts/`, discovers direct-child workspace
packages from their manifests, and explicitly registers the envelopes module.
Generated output, vendored code, and dependency directories are not
instruction boundaries.

The checker discovers new and stale package/module boundaries, rejects
unregistered instruction files and invalid references, and enforces names,
non-empty content, and line limits. The focused governance tests cover
reference failures, inheritance without redundant files, package/module
discovery, stale registrations, and generated/external paths.

## Verification

| Command                                                                                                                                        | Result                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm agents:check`                                                                                                                            | PASS; 15 registered project-owned instruction files and 5 skills validated.                                                                                                                                     |
| `pnpm exec vitest run scripts/governance/validate-agent-instructions.test.mjs`                                                                 | PASS; 12 tests.                                                                                                                                                                                                 |
| `pnpm exec eslint scripts/governance/validate-agent-instructions.mjs scripts/governance/validate-agent-instructions.test.mjs --max-warnings=0` | PASS.                                                                                                                                                                                                           |
| `pnpm quality`                                                                                                                                 | PASS; full lint, docs, formatting, typecheck, architecture, duplication/dead-code, unit, E2E, and production-build phases. Exact outputs and warnings are in [quality-gate results](./QUALITY_GATE_RESULTS.md). |
| Graphify refresh and freshness check                                                                                                           | See the final Graphify result in [quality-gate results](./QUALITY_GATE_RESULTS.md).                                                                                                                             |

The complete quality run reported 69 frontend tests across 15 files, 82 tests
across workspace package suites, and 7 passing E2E tests. Policy test runs
also passed; some are repeated by the main test command and are not added
again to those totals.

## Limits

Static checks establish placement and objective file constraints, not that
every instruction is semantically complete or that all coding clients load
the same ancestor files automatically. A human must still review whether a
boundary is architecturally meaningful. Nex UI governance outcomes are
summarized separately and are outside the validation scope of this
NexSignVault-specific report.
