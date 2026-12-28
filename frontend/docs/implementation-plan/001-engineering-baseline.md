---
id: IMP-001
title: "Engineering baseline"
repository: nexsignvault/frontend
area: "governance"
type: "governance"
status: AWAITING_DELIVERY
created: 2026-12-28
updated: 2026-12-28
completed: null
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
depends_on: []
breaking_change: false
affected_versions: []
---

# IMP-001 — Engineering baseline

## 1. Executive Summary

Establish a fresh engineering history for NexSignVault after the owner-authorized reset. The existing frontend prototype, mock backend, contracts, tests, documentation, branding, architecture, tooling, hooks and CI remain in place. This baseline records verified capabilities, limitations and repository-governance expectations without carrying forward prior implementation identifiers or completion claims.

## 2. Background and Context

NexSignVault is a self-hosted document management and electronic signature platform. The current repository contains the frontend application, a canonical HTTP contract, and a browser MSW mock backend persisted through IndexedDB. Generic UI controls come from the independently maintained Nex UI package. Production backend, authentication, real signatures and durable storage are not implemented.

## 3. Problem Statement

Historical implementation identifiers, sequencing records and retrospective completion evidence accumulated in the repository and blocked new work. The owner authorized replacing that history with a new baseline while preserving existing software.

## 4. Motivation

A clean engineering baseline preserves the implemented frontend prototype and strict prospective quality gates while eliminating obsolete historical dependencies from active development.

## 5. Objectives

- Preserve all existing source, contracts, mock backend, tests, docs, branding, skills, hooks, CI and tooling.
- Remove historical implementation plans, changelog history and obsolete identifier references.
- Establish one new numbered baseline record and changelog entry.
- Adapt governance validators and tests to the fresh 3-digit implementation history.
- Restore strict prospective sequencing for IMP-### records while allowing explicitly documented, non-circular remediation work.
- Centralize FlowGraph exclusively at workspace/organization level, preserve unique canonical workflow behavior, and remove product-local workflow configuration and dependencies.
- Consolidate shared OpenCode configuration ownership at global/workspace level while retaining only genuine repository-specific settings and preserving project-specific integrations.
- Permanently enforce generated-artifact and repository hygiene at root and frontend scope: ignore `.DS_Store`, `.playwright-mcp/`, Playwright temporary logs/reports, `.cache/`, `coverage/`, `dist/`, `node_modules/`, `*.tsbuildinfo`, temporary build artifacts and local development caches; reject tracked disposable artifacts while preserving README screenshots, canonical Graphify assets, generated API contracts, MSW worker, fixtures, lockfiles and the active vendored Nex UI package.
- Run the canonical validation commands and record actual outcomes.

## 6. Non-Objectives

- Do not create a backend or implement signing functionality.
- Do not delete intentional screenshots, generated contracts, track artifacts, lockfiles or the active vendor package.
- Do not weaken lint, coverage, architecture, security, mock-isolation or release checks.
- Do not publish packages or overwrite release history.

## 7. Requirements

- Only `001-engineering-baseline.md` is the initial active-history record; future work uses `IMP-###` and `###-descriptive-title.md` in `frontend/docs/implementation-plan/`.
- Every implementation requires a numbered record, a linked `[Unreleased]` frontend changelog entry, a Validation Plan, unit tests, exact validation evidence and Conventional Commits with an `Implementation: IMP-###` trailer.
- Only the fresh IMP-### history participates in governance validation; obsolete historical records and references must not remain active.
- Strict prospective sequencing blocks later active or completed work behind an earlier active implementation unless every earlier active blocker is explicitly named in `remediation_of` with a substantive `remediation_reason`.
- Remediation targets must be earlier existing active records; self-targets, future targets and circular dependency references are rejected.
- Completion still requires observed delivery, review, merge and post-merge evidence; blocked records cannot be silently abandoned or marked complete.
- NexSignVault must contain no `.flowgraph` directory, no FlowGraph workflow validator, and no product-local FlowGraph dependency; product gates must not require FlowGraph, OpenCode or sibling repositories.
- Repository structure validation must reject future product-local `.flowgraph` directories while excluding dependencies, generated output and fixtures.
- Ignore and tracked-artifact validation must apply the correct root/frontend scope for disposable OS, Playwright, build, coverage, dependency, cache and temporary outputs without rejecting intentional tracked assets or treating physically present ignored files as tracked artifacts.

## 8. Acceptance Criteria

- Historical plans and old implementation changelog entries are removed.
- The new baseline, plan AGENTS instructions and updated template are present.
- Governance validators enforce the new implementation history, strict prospective sequencing and documented remediation with focused positive and negative tests.
- Product-local FlowGraph configuration is removed, canonical workspace definitions preserve unique behavior, and NexSignVault quality remains independent of FlowGraph/OpenCode.
- Intentional source, contracts and documentation assets are preserved.
- Actual all frontend canonical quality gates and root `make quality` results are recorded, or exact blockers are recorded.
- Focused positive and negative validator tests prove ignore-policy and tracked-artifact enforcement for every hygiene category while preserving intentional tracked assets and the active vendor tarball.

## 9. Existing Implementation Analysis

`frontend/` owns the pnpm workspace, application source, feature modules, mock backend, generated contract types, scripts, tests and documentation. Root `contracts/` is the canonical language-independent API source. The implemented prototype covers overview dashboards, envelope drafts/list/detail, PDF document library and upload, templates, contacts, global search, localized responsive UI, mock persistence and contract validation. The README records planned capability gaps.

## 10. Impact Analysis

Changes are limited to implementation records, changelog, plan guidance, governance validators/tests, related instructions and documentation references. Application source, mock behavior, contracts, tests, styles, workflows and dependencies remain unchanged.

## 11. Architecture and Design

The frontend keeps presentation, application ports, adapters and mock infrastructure separated; contracts generate TypeScript types; mock traffic stays behind the MSW boundary. Governance retains strict prospective record, traceability and commit validation, including `IMP-###` prospective sequencing and documented non-circular remediation, without restoring pre-reset records.

## 12. Alternatives Considered

Retaining historical records with reconciliation metadata was rejected by the owner because it left obsolete sequencing and retrospective dependencies in active development. Rebuilding the frontend was rejected because the existing software is the preserved baseline.

## 13. Technical Decisions

The active implementation namespace becomes three-digit `IMP-###` with matching 3-digit plan filenames. Old `IMP-###` records are removed. Historical completion evidence is not retained in active records; Git history and external backups remain the recovery boundary outside the active tree.

## 14. Implementation Strategy

Remove old records, establish the baseline and changelog, update plan instructions/template, simplify governance validation to prospective requirements, add/update tests, run focused validators, and execute the requested quality gates.

## 15. Atomic Commit Plan

After authorized Git initialization, commit the preserved software snapshot as one engineering-baseline commit and keep future changes in separate Conventional Commit units with valid implementation trailers.

## 16. Detailed Implementation

Historical records were removed from `frontend/docs/implementation-plan/` and historical audit status references are removed or replaced. The new baseline documents preserved architecture and verification. The implementation-record validator retains record schema, lifecycle evidence, changelog linkage and commit traceability, restores strict prospective `IMP-###` sequencing with documented non-circular remediation, and excludes all pre-reset history.

## 17. Affected Files and Modules

`frontend/docs/implementation-plan/`, `frontend/CHANGELOG.md`, `AGENTS.md`, frontend engineering workflow/traceability docs, `.github/skills/`, `frontend/scripts/governance/validate-implementation-records.mjs`, its tests, and references to old implementation IDs.

## 18. Public API and Contract Changes

No public API or runtime contract changes. Existing canonical OpenAPI and error-code sources remain unchanged.

## 19. Dependencies

No new dependencies or package upgrades are introduced. The active `@nex-ui/react` vendor baseline and existing workspace dependencies remain as preserved.

## 20. Data and State Changes

No application state or persisted mock data changes. Engineering plan history is reset locally; no old record is archived inside the active repository.

## 21. Security Considerations

No credentials or runtime trust boundaries change. Governance, hygiene, mock-isolation and repository-integrity checks remain active; no quality or security gate is relaxed.

## 22. Performance Considerations

No runtime performance change is expected. Validator work remains local and bounded by the small new record set.

## 23. Accessibility Considerations

No UI or accessibility behavior changes.

## 24. Internationalization Considerations

No locale or translation behavior changes.

## 25. Theme and UI/UX Considerations

No visual or theme behavior changes; intentional screenshots and UX governance remain intact.

## 26. Error Handling

Validators report actionable findings for invalid record metadata, missing sections, broken changelog links, incomplete lifecycle evidence and invalid commit references. They do not suppress findings.

## 27. Edge Cases

New records use 3-digit IDs; old 4-digit records are rejected because they are not present. Completed records still require actual review/merge/post-merge evidence; an implementation that cannot deliver stays in an honest non-completed lifecycle state. The frontend-owned changelog remains the single active changelog for this baseline.

## 28. Unit Testing Strategy

Add positive and negative quality-integrity tests for required ignore patterns and tracked-artifact rejection across `.DS_Store`, `.playwright-mcp/`, Playwright temporary reports/logs, `.cache/`, `coverage/`, `dist/`, `node_modules/`, `*.tsbuildinfo`, temporary build artifacts and local caches, at both root and `frontend/` scope. Keep positive retention cases for README screenshots, root Graphify assets, generated contracts, the MSW worker, sanitized environment files, fixtures, lockfiles and the active vendor tarball; ensure physically present ignored files are not assumed tracked.
Update validator tests for `IMP-###`, 3-digit filenames, prospective sequencing, documented non-circular remediation, changelog linkage, commit trailers, squash messages, dependency commits and draft creation. Add structure tests rejecting product-local `.flowgraph` while excluding dependencies/generated fixtures. Preserve positive and negative cases.

## 29. Actual Unit Test Results

- `pnpm lint`: **exit 0** — governance and quality-integrity validation, workspace/plugin builds, ESLint, Stylelint, agent/skill checks, design governance, dependency-cruiser, duplication detection (**0 clones**) and Knip.
- `pnpm format:check`: **exit 0** after correcting Prettier findings in `docs/architecture/ARCHITECTURE_COMPLIANCE.md`, `docs/engineering/REPOSITORY_HYGIENE.md`, and `scripts/governance/validate-quality-integrity.mjs`.
- `pnpm typecheck`: **exit 0**.
- `pnpm test`: **exit 0** — web **105 files / 680 tests**; contracts **6 / 23**; validation **8 / 52**; mock-backend **18 / 95**; eslint-plugin **16 / 202**; total **153 files / 1,052 tests passed**.
- `pnpm test:coverage`: **exit 0** — web coverage **92.83% statements, 85.05% branches, 94.42% functions, 93.39% lines**; all package suites passed. A focused test for an absent `.gitignore` restored branch coverage above the 85% threshold without lowering it.
- `pnpm build`: **exit 0**; `make contracts-check`: **exit 0** (contracts **6 files / 23 tests**).

## 30. Quality Gate Results

- `pnpm quality`: **exit 0** — lint, Prettier, typecheck, workspace coverage tests, production web build and mock-isolation verification.
- Root `make quality`: **exit 0** — delegates to the canonical frontend quality pipeline; all repository locks, contracts, tests and quality thresholds preserved.
- Final snapshot verification: no product-local `.flowgraph/` directory; no tracked-but-ignored files; no untracked non-ignored files; staged snapshot is **239 changed paths (4 added, 177 deleted, 49 modified, 9 renamed)**; README screenshots, generated contracts, MSW worker, fixtures, lockfiles, sanitized environment files and the active `frontend/vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz` package are preserved; no credentials, secrets, caches, coverage, build output or unauthorized generated artifacts are staged.
- Local implementation and validation are complete. Initial Git history/commit creation and remote delivery remain pending owner execution; no commit or remote delivery is claimed by this runtime.

## 31. Migration and Compatibility

No package consumer migration is required. The engineering reset is internal to repository governance; package version and release metadata remain preserved.

## 32. Rollback Strategy

Restore the verified external backup and re-initialize the preserved repository state if the owner rejects the reset. Do not rewrite Git history or overwrite published releases.

## 33. Risks and Mitigations

Risk: removing historical records loses audit context. Mitigation: complete external backup is verified before removal. Risk: validators accidentally weaken source gates. Mitigation: only implementation-record policy changes; quality, lint, type, architecture, coverage and mock-isolation gates remain untouched.

## 34. Known Limitations

The prototype has no production backend, authentication, durable storage, real signing, legally valid evidence or envelope attachment/template generation. Local implementation, governance, hygiene and quality validation are complete; initial local Git history/commit creation and remote delivery remain pending owner execution because this runtime prohibits Git staging/commit/history mutation. Remote delivery remains separately unauthorized. Historical records are intentionally preserved only outside the active repository in the verified recovery backup.

## 35. Implementation Deviations

None yet; any deviation from this plan will be recorded from observed work.

## 36. Implementation Progress

2026-12-28: Completed the fresh baseline reset, strict `IMP-###` prospective governance, centralized FlowGraph/OpenCode ownership, permanent repository artifact hygiene enforcement and final local validation. Frontend lint, format, typecheck, tests (**153 files / 1,052 tests**), coverage (web **92.83/85.05/94.42/93.39**), build, `pnpm quality`, root `make quality` and `make contracts-check` passed. The intended initial snapshot was verified: 239 staged paths, no untracked non-ignored files, no tracked ignored files, no product-local `.flowgraph`. Initial Git history/commit creation awaits owner execution; no commit, PR or remote delivery is claimed.
2026-12-28: Reconciled stale section 38 wording about pending initial history and commit creation with the observed baseline root commit `62e2c9bd91bcce76d445feddf0a63198d0631411` and post-reset `quality` run 52345570737; IMP-002 remediates the commit-range validation blocker. Status remains `AWAITING_DELIVERY`; baseline delivery actions remain pending.

## 37. Related Resources

[Repository hygiene](../engineering/REPOSITORY_HYGIENE.md), [implementation workflow](../engineering/IMPLEMENTATION_WORKFLOW.md), [traceability](../engineering/IMPLEMENTATION_TRACEABILITY.md), `AGENTS.md`, root `contracts/`.

## 38. Final Outcome

AWAITING_DELIVERY: local implementation, repository governance, hygiene enforcement, centralized configuration and full validation are complete. The baseline was subsequently committed by the owner as the root commit `62e2c9bd91bcce76d445feddf0a63198d0631411` on `main`; the post-reset `quality` workflow run 52345570737 then failed in commit-range validation for a pre-reset base SHA, which IMP-002 remediates by centralizing commit-range resolution and aligning workflows, tests, skills, and documentation. This baseline record remains `AWAITING_DELIVERY`: its commit, pull request delivery, required CI checks, owner-controlled manual squash merge, and separate post-merge verification remain pending through the delivery lifecycle; no push, PR, merge, or post-merge verification is claimed here, and historical records remain preserved only in the verified external recovery backup.

## 39. Validation Plan

1. Run focused governance and quality-integrity tests: `pnpm exec vitest run scripts/governance/validate-implementation-records.test.mjs scripts/governance/validate-quality-integrity.test.mjs` from `frontend/`.
2. Run the implementation validator: `pnpm implementation:validate`.
3. Run focused positive/negative tests for prospective sequencing, remediation and product-local `.flowgraph` rejection.
4. Verify workspace workflow parity and native FlowGraph validation from Organization; verify product quality no longer depends on FlowGraph/OpenCode.
5. Run all canonical frontend quality gates (lint, typecheck, tests, coverage, build, quality).
6. Run root `make quality`.
7. Record exact results and remaining Git/runtime blockers in sections 29 and 30.
8. Final local engineering baseline certification: verify the engineering history reset, centralized workspace FlowGraph definitions/agent discovery, OpenCode configuration ownership, and repository artifact hygiene; confirm product source, tests, contracts, mock backend, docs, branding and vendor baseline are preserved; verify root/frontend configuration boundaries and strict `IMP-###` prospective governance; run all canonical frontend validation commands and root `make quality`; inspect Git ignore rules, credential/secret hygiene and generated files; and identify the exact source snapshot for future initial commits without staging or claiming delivery.

## 40. Mandatory Implementation Workflow

- [x] 1. Read applicable AGENTS.md files and skills.
- [x] 2. Create and validate this numbered plan and its CHANGELOG entry before edits.
- [x] 3. Reset the implementation history while preserving software.
- [x] 4. Add or update relevant unit tests.
- [x] 5. Execute applicable skills.
- [x] 6. Execute relevant standard and custom lint validations.
- [x] 7. Execute affected unit tests.
- [x] 8. Execute applicable type checking.
- [x] 9. Execute applicable build and architecture validations.
- [x] 10. Correct all introduced or affected violations.
- [x] 11. Record actual validation results.
- [ ] 12. Create atomic Conventional Commits (blocked by runtime Git restriction; owner commands prepared).
