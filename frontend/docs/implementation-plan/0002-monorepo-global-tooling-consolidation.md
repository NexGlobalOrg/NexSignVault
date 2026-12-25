---
id: IMP-0002
title: "Monorepo Global Tooling Consolidation"
repository: nexsignvault/frontend
area: "governance"
type: "governance"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-24
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0002 — Monorepo Global Tooling Consolidation

## 1. Executive Summary

Move monorepo-wide Git hooks, Serena analysis, and VS Code workspace
configuration to the NexSignVault root. Keep JavaScript dependencies,
manifests, application tooling, and frontend-specific instructions in
`frontend/`; preserve the independent Nex UI package boundary and create no
backend implementation.

## 2. Background and Context

Before this change, GitHub automation and the root `Makefile` were global, but
Husky hooks, Serena, and VS Code settings were nested under `frontend/`.
Frontend's install script registered `frontend/.husky`, and the ESLint editor
setting assumed that `frontend/` was the workspace root. Serena had no active
language servers and indexed only its nested frontend project.

## 3. Problem Statement

Opening the NexSignVault repository as a monorepo did not activate its shared
developer tools consistently. The physical root ownership validator also
classified root-level Husky and Serena configuration as misplaced frontend
tooling, while nested settings obscured the repository-wide scope.

## 4. Motivation

Repository policy, hooks, editor setup, and code analysis must apply across
present and future technology boundaries without moving frontend-specific
dependencies or creating a root Node.js workspace.

## 5. Objectives

- Own `.husky/`, `.serena/`, and `.vscode/` at the repository root.
- Route frontend-specific hook validation only when frontend paths change.
- Configure Serena at the monorepo root for TypeScript and Go.
- Open the repository root in VS Code while resolving frontend ESLint and
  TypeScript from `frontend/`.
- Enforce global-tool ownership and prohibit duplicate frontend copies.
- Preserve the frontend workspace, traceability policy, quality gates, and
  unit-test-only strategy.

## 6. Non-Objectives

- Do not create backend source, a Go module, or an empty `backend/` directory.
- Do not create a root `package.json`, lockfile, or `node_modules`.
- Do not move frontend agents, skills, docs, dependencies, or implementation.
- Do not modify the independent Nex UI repository or publish its package.

## 7. Requirements

Keep package manifests, pnpm lockfile, dependencies, ESLint, TypeScript,
builds, and unit tests in `frontend/`. Root hooks must invoke frontend tools
from that workspace and keep checks mandatory. Serena must honor Git ignores
and exclude local secrets, dependencies, build output, and caches. Root VS
Code settings must point editor integrations to frontend configuration.

## 8. Acceptance Criteria

- Root `.husky/`, `.serena/`, and `.vscode/` are allowlisted and documented.
- No copies of those global tool directories remain under `frontend/`.
- `make install` and the frontend `prepare` lifecycle initialize root hooks;
  Git reports `.husky/_` as `core.hooksPath`.
- Hook routing keeps Commitlint global and frontend record checks scoped to
  commits that change `frontend/`.
- Serena root activation reports active TypeScript and Go language servers.
- VS Code opens at the repository root and resolves frontend ESLint and
  TypeScript from `frontend/`.
- Root package/dependency artifacts and a backend directory remain absent.
- Focused unit tests, repository checks, full quality gates, and Graphify
  refresh pass without suppressions or E2E tests.

## 9. Existing Implementation Analysis

- Root `Makefile` already delegated frontend commands but had no root-only
  governance target.
- `frontend/package.json` installed Husky with `husky frontend/.husky`.
- Root hooks were not available; the frontend hooks always applied frontend
  implementation-record rules.
- `frontend/.serena/project.yml` listed no language servers, indexed `"."`
  relative to `frontend/`, and had no additional ignored paths.
- `frontend/.vscode/settings.json` used `"."` as its ESLint working directory.
- `check-quality-integrity.mjs` allowlisted shared files and `.github/`, but
  treated `.husky/` and `.serena/` as frontend-owned directories.
- No root `package.json`, root `node_modules`, backend, or Serena memory files
  were present.

## 10. Impact Analysis

The change affects root hooks, Serena and VS Code configuration, root
orchestration and ignore rules, frontend package lifecycle scripts, physical
ownership validation and its tests, implementation-range validation, agent
boundary configuration, repository documentation, and Graphify output.
Application runtime and public contracts are unchanged.

## 11. Architecture and Design

Root hooks own Git lifecycle entry points. `pre-commit` selects root-only
governance checks or frontend staged-documentation checks from the staged
paths. `commit-msg` always runs Commitlint and adds frontend traceability only
for frontend changes. Commit-range validation continues to check Commitlint
for every commit but applies frontend record rules only to commits containing
frontend files. Husky remains installed from the frontend dependency tree.

Serena indexes the repository root with TypeScript and Go language servers,
uses repository ignore rules, and adds explicit secret/build/dependency
exclusions. VS Code workspace settings, task definitions, extension
recommendations, and launch configuration live in root `.vscode/`.

## 12. Alternatives Considered

- Keeping tools nested and requiring contributors to open `frontend/` would
  preserve the original scope mismatch.
- Adding a root JavaScript package solely to initialize Husky would duplicate
  package ownership and introduce root dependencies.
- Duplicating editor settings in root and frontend would preserve conflicting
  workspace behavior.
- A Go backend or empty placeholder would exceed scope and violate the
  existing backend-boundary policy.

## 13. Technical Decisions

- Preserve the existing frontend package as the owner of Husky and all
  JavaScript dependencies; its `prepare` script changes only the hook path.
- Use the root `Makefile` as the language-neutral command entry point.
- Keep frontend-specific agents and skills under `frontend/.github/`.
- Use one root Serena project with both language servers and a workspace root
  of `"."`, so a future `backend/` is included without adding a nonexistent
  workspace path today.
- Retain one root `.husky/AGENTS.md` because hooks have a distinct validation
  boundary; do not add redundant Serena or VS Code instruction files.

## 14. Implementation Strategy

Create this record and changelog entry first; add root tool configuration;
update hook routing, checker logic, tests, and docs; activate Serena at the
root; remove the nested configs only after root activation; initialize Husky;
run focused checks and full quality; refresh Graphify; record exact results.

## 15. Atomic Commit Plan

No commits were created. The repository has no commits on `main` and its
existing contents are untracked, so creating the requested atomic commits
would require staging the entire unreviewed baseline. This is intentionally
left for a repository owner to resolve by establishing a trusted baseline.
The logical commit boundaries are: root tooling and hook migration; area-aware
traceability and ownership tests; documentation and Graphify refresh.

## 16. Detailed Implementation

Added root hooks, Serena and VS Code configuration; changed frontend `prepare`
to install root hooks without a root package manifest; added root-only
governance orchestration; updated ownership and traceability validators and
unit tests; updated repository, frontend, skill, and quality documentation.
Root Serena activation reported active TypeScript and Go language servers.
Nested directories were removed after confirming they contained no project
memories or non-generated local configuration.

## 17. Affected Files and Modules

- Root `.husky/`, `.serena/`, and `.vscode/` now contain repository-wide
  developer tooling.
- `Makefile`, `.gitignore`, `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, and
  `agents.config.json` define root orchestration, ignore, and ownership policy.
- `frontend/package.json` retains dependencies and configures root Husky
  initialization; `frontend/scripts/` and tests enforce ownership and
  path-aware traceability.
- Frontend engineering docs, `.github/skills/`, and the custom ESLint
  integrity test describe and verify the new boundaries.

## 18. Public API and Contract Changes

No product API, OpenAPI schema, generated contract, or public package export
changed.

## 19. Dependencies

No dependency or lockfile changes were made. Husky, pnpm, TypeScript, and all
other JavaScript tooling remain owned by `frontend/`.

## 20. Data and State Changes

No application data or persistent product state changed. Git's local
`core.hooksPath` is updated by Husky installation from the old nested path to
the root `.husky/_` runtime directory.

## 21. Security Considerations

Serena honors Git ignore rules and explicitly excludes environment files,
private keys/certificates, package dependencies, vendor content, caches, and
build/test outputs. Hooks remain validation-only and do not stage, discard, or
suppress files. No credentials were added.

## 22. Performance Considerations

Root-only pre-commit changes run ownership, agent, and formatting checks
without running the frontend implementation-record validator. Frontend changes
retain the existing documentation and lint gates. Pre-push retains the
existing full unit-only quality command.

## 23. Accessibility Considerations

No user-facing application behavior or accessible interaction changed.

## 24. Internationalization Considerations

No user-facing copy or locale behavior changed. Source documentation and
configuration descriptions remain English.

## 25. Theme and UI/UX Considerations

No product UI changed. The root VS Code launch configuration only targets the
existing local frontend development server.

## 26. Error Handling

Hooks use `set -e` and propagate pnpm, Commitlint, and validation failures.
The ownership checker reports misplaced or duplicated tooling with actionable
paths. Husky installation and Serena activation errors are not converted into
success-shaped fallbacks.

## 27. Edge Cases

- Root-only commits still require Conventional Commit syntax but do not claim
  frontend implementation records.
- Mixed root/frontend commits run frontend traceability checks.
- Future backend paths are not created now; Go analysis is already configured
  at the root project boundary.
- A root Git directory without commits cannot safely provide atomic commits for
  this baseline.

## 28. Unit Testing Strategy

Extend the existing Vitest unit tests for physical root ownership,
prohibition of nested global tooling, agent-boundary registration, and
frontend-vs-root commit-range decisions. Preserve the existing unit-only
quality workflow; do not add integration or browser suites.

## 29. Actual Unit Test Results

The targeted ownership, agent-governance, and implementation-governance suites
passed: 60 tests across 3 files. The complete `make quality` pipeline passed
with 120 frontend tests across 20 files, in addition to passing workspace
package tests: contracts 6, ESLint plugin 87, validation 15, and mock backend
22 tests.

## 30. Quality Gate Results

`make repository-check` passed: physical ownership and suppression checks, 16
agent boundaries, 7 skills, and Prettier. `make quality` passed all lint,
typecheck, architecture, duplication, dead-code, unit-test, and production
build checks. A clean-copy `make install` installed all 666 packages and ran
`prepare`; it built the ESLint plugin and set `core.hooksPath=.husky/_` without
root dependencies. The root-only pre-commit route and commit-message route
were also exercised successfully. `graphify update . --force` rebuilt 2,345
nodes and 4,394 edges; `graphify check-update .` exited successfully.

The production build emitted non-fatal upstream Rollup comment warnings for
Zod and the existing large-chunk advisory. No quality gate was weakened.

## 31. Migration and Compatibility

Existing frontend commands remain available from the root `Makefile` and from
`frontend/`. Opening the repository root now configures the editor; frontend
configuration and package resolution remain in the frontend directory.
Reinstalling frontend dependencies initializes root hooks.

## 32. Rollback Strategy

Restore the root tool files and revert the targeted package, validator, tests,
and documentation changes as one reviewed rollback. Do not reset the
repository or remove user files. Restore `core.hooksPath` only through the
previous frontend Husky setup if the old directories are intentionally
reinstated.

## 33. Risks and Mitigations

The root TypeScript language server can see more of the repository than the
previous frontend-only project; Serena exclusions and Git ignore behavior
limit dependencies, generated builds, and sensitive files. Root hook routing
is covered by checker and unit tests. No commit was attempted because the
baseline is untracked.

## 34. Known Limitations

The repository has no commit history or remote and all baseline files are
untracked, so creating atomic implementation commits would stage an
unreviewed repository baseline. The clean-copy install was simulated from the
workspace rather than obtained through `git clone`, since no commit exists to
clone. No backend code exists to exercise Go symbols, although Serena reports
the Go language server active. Graphify reports that semantic community names
could be refreshed with an LLM; that external labeling step was not invoked.

## 35. Implementation Deviations

The initial frozen install reused the already-installed workspace and skipped
the `prepare` lifecycle. The prepare script was executed directly afterward,
and root hook initialization was verified. A disposable clean-copy install
then confirmed that a fresh dependency installation runs `prepare` correctly.

## 36. Implementation Progress

- [x] Create `IMP-0002` and its unreleased changelog entry.
- [x] Configure root hooks, Serena, VS Code, and repository orchestration.
- [x] Update ownership and area-aware traceability checks and unit tests.
- [x] Activate root Serena and verify TypeScript and Go servers are active.
- [x] Remove frontend-local tool configurations after verifying no Serena
      memories existed.
- [x] Run `make repository-check` and explicitly run the Husky `prepare` step.
- [x] Verify clean-copy install and root hook initialization.
- [x] Run `make quality` and refresh/check Graphify.
- [x] Update the record and changelog with observed results.

## 37. Related Resources

- [Repository hygiene](../engineering/REPOSITORY_HYGIENE.md)
- [Agent instruction governance](../engineering/AGENT_INSTRUCTION_GOVERNANCE.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Implementation traceability](../engineering/IMPLEMENTATION_TRACEABILITY.md)

## 38. Final Outcome

Repository-wide hooks, Serena, and VS Code configuration now live at the
monorepo root. Frontend-specific dependencies, settings, agents, skills, docs,
and implementation remain in `frontend/`; no backend or root Node.js workspace
was created. Repository checks, clean-copy hook installation, full
unit-only quality, and structural Graphify refresh passed. Atomic Git commits
remain uncreated because the repository has no tracked baseline; semantic
Graphify community relabeling was not sent to an external LLM.
