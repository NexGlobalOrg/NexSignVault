---
id: IMP-003
title: "Standardize documentation structure and remove historical documentation accumulation"
repository: nexsignvault/frontend
area: "documentation"
type: "documentation"
status: AWAITING_DELIVERY
created: 2026-12-28
updated: 2026-12-29
completed: null
related_implementations: []
related_issues: []
related_pull_requests:
  - "https://github.com/NexGlobalOrg/NexSignVault/pull/21"
  - "https://github.com/NexGlobalOrg/NexSignVault/pull/26"
related_decisions: []
depends_on: []
remediation_of:
  - IMP-001
  - IMP-002
remediation_reason: "IMP-001 and IMP-002 remain active awaiting-delivery records; documentation structure standardization reconciles the merged commit-range validation work into the lowercase documentation layout and preserves all baseline and validation gates."
breaking_change: false
affected_versions: []
---

# IMP-003 — Standardize documentation structure and remove historical documentation accumulation

## 1. Executive Summary

Standardize repository-owned documentation by enduring responsibility, remove date-based temporary audit snapshots after preserving unresolved findings and durable knowledge, convert documentation filenames/directories to descriptive lowercase kebab-case, and extend existing documentation/repository governance validators with permanent structure enforcement and positive/negative tests.

## 2. Background and Context

Nex UI contains `docs/audits/2026-12-23-consolidation-readiness/component-inventory.md`; NexSignVault frontend contains `frontend/docs/audits/2026-12-23-consolidation-readiness/` with twelve historical audit reports plus durable `frontend/docs/audits/MOTION_INTEGRATION.md`. Both repositories use legacy uppercase-underscore documentation filenames. NexLightChain docs are already responsibility-based lowercase kebab-case except conventional files and numbered ADRs. Existing validators and docs reference historical audit paths.

## 3. Problem Statement

Date-based and consolidation-snapshot directories accumulate stale reports alongside authoritative documentation; duplicate/contradictory statements drift from current contracts, links break as snapshots move, and uppercase-underscore filenames violate the documentation naming standard. Temporary audit sessions should live in implementation records/Git history, not permanent documentation trees.

## 4. Motivation

Enduring responsibility organization keeps one authoritative document per subject, preserves unresolved findings and durable architectural knowledge, avoids broken/duplicate docs and enables deterministic enforcement in existing lint gates.

## 5. Objectives

Audit all project-owned documentation; extract unresolved findings and durable knowledge from the date-based audit reports and durable motion report; remove obsolete audit directories only after preservation and reference updates; rename documentation files/directories (excluding conventional names, sequential plans/ADRs, intentional assets/fixtures/generated contract docs) to lowercase kebab-case; consolidate motion integration guidance into the authoritative motion-system document; extend existing governance validators/tests; update AGENTS.md, skills, engineering documentation, catalogs/references and CI docs; run full gates and deliver independent PRs for manual owner merge.

## 6. Non-Objectives

No product runtime/API/design/dependency/version changes; no deletion of intentional screenshots, fixtures, generated contract docs or legitimate ADRs; no duplicate validation system; no weakening/suppression of gates; no automatic merge; no changes to global Ralph agents or workspace/organization configuration outside this repository.

## 7. Requirements

Organize docs by enduring responsibility, not dates/phases/temporary activity. Descriptive lowercase kebab-case names for documentation directories/files; preserve AGENTS.md, README.md, CHANGELOG.md, TEMPLATE.md, sequential implementation plans and ADRs. Reject date/timestamp/audit-session/consolidation/readiness snapshot path names and temporary documentation files. Maintain one authoritative document per subject; record future findings/evidence in implementation records; preserve unresolved requirements in active implementation plan; remove obsolete audit dirs after verifying preservation; keep intentional assets/fixtures/generated docs/ADRs; update all internal references/links; enforce root ownership/naming/temporary-snapshot/broken-reference rules in existing validators with positive/negative tests.

## 8. Acceptance Criteria

`frontend/docs/audits/2026-12-23-consolidation-readiness/` and `frontend/docs/audits/MOTION_INTEGRATION.md` removed after consolidating durable guidance into permanent docs and preserving unresolved findings in this record; all non-conventional docs use lowercase kebab-case with all links/references updated; documentation standard policy updated in AGENTS.md/skills/engineering docs; existing validators reject date/timestamp/temporary snapshot paths, prohibited naming, empty documentation directories, broken internal references/assets and implementation-record naming/ownership issues; semantic duplication is review-owned with passing regression tests integrated in canonical lint; README assets intact; canonical lint/format/typecheck/tests/coverage/build/quality pass; PRs independently reviewed/checked and left open for owner merge.

## 9. Existing Implementation Analysis

NexSignVault audit directory contains README, EXECUTIVE_SUMMARY, COMPLIANCE_MATRIX, ARCHITECTURE_REVIEW, ASYNC_OPERATION_INVENTORY, VISUAL_REVIEW, SECURITY_REVIEW, QUALITY_GATE_RESULTS, AGENT_GOVERNANCE_CONSOLIDATION, REMAINING_BLOCKERS, CHANGES_IMPLEMENTED, NEXT_PHASE_READINESS; unique unresolved findings include dependency/license/advisory and secret scanning, full module/audit/visual/accessibility review, coverage evidence, Storybook/visual baselines, and readiness gaps. `frontend/docs/audits/MOTION_INTEGRATION.md` is the durable motion surface checklist/matrix referenced by the frontend motion skill and engineering MOTION_SYSTEM doc.

## 10. Impact Analysis

Affected: documentation trees and filenames, internal Markdown references/assets, documentation/skill/engineering governance docs and AGENTS instructions, existing governance validators and tests, skill references, README links, implementation plan/CHANGELOG. Unaffected: product source, contracts, runtime, builds, package versions, release metadata, screenshots/fixtures/generated docs/ADRs, global Ralph agents, remote settings and existing canonical pending work preserved in isolated worktrees.

## 11. Architecture and Design

Documentation is organized by enduring responsibility: architecture, branding, engineering, implementation-plan, screenshots and ux. Temporary audit evidence moves to active implementation records and Git history. Lowercase kebab-case file/directory naming is enforced in existing documentation/repository governance validators; date-based/timestamp/audit-snapshot path patterns and temporary naming are rejected deterministically. Durable motion integration matrix is merged into the authoritative motion-system document; unresolved audit gaps are summarized in this record with a permanent doc reference where appropriate.

## 12. Alternatives Considered

Keeping date-based audit directories violates the standard and accumulates stale reports. Deleting without preserving unresolved findings risks losing requirements. Duplicating docs into multiple versions violates one-authoritative-document rule. Adding a new validator duplicates existing governance systems and is rejected in favor of extending existing validators.

## 13. Technical Decisions

Use `git mv` for documentation moves to preserve history; update all references atomically. Preserve conventional names and sequential plans/ADRs; apply lowercase kebab-case to ordinary documentation filenames/directories. Move unresolved audit findings into this implementation plan and durable motion content into `motion-system` doc. Extend existing documentation/repository governance validators and tests with path-naming/date/temp/broken-link checks.

## 14. Implementation Strategy

1. Inventory docs and extract unresolved/durable information. 2. Remove temporary audit snapshot directories after preserving findings/references. 3. Merge motion integration guidance into permanent motion-system doc and update links. 4. Rename documentation files/dirs to lowercase kebab-case and update all references/tests/validators. 5. Update AGENTS.md, skills, engineering docs and documentation standard policy. 6. Extend existing validators/tests with positive/negative cases. 7. Run focused tests, link/asset checks, discovery checks, and full canonical repository gates; deliver independent commits/PRs through the repository branch, hook, and pull-request workflow for manual owner merge.

## 15. Atomic Commit Plan

One coherent documentation-governance commit per repository containing removals/renames, consolidated guidance, validator/tests, instructions and updated references; add additional commit only if independently valid. Preserve unrelated canonical pending changes.

## 16. Detailed Implementation

Executed during implementation following the audit inventory and validator/test updates; exact results and deviations recorded in validation sections.

## 17. Affected Files and Modules

Docs directories/files and references; docs/AGENTS.md, root/subdirectory AGENTS.md; skills and skill catalogs; engineering documentation policy; existing documentation/repository governance validators and tests; README links; implementation plan and CHANGELOG. Intentional screenshots, fixtures, generated contracts and ADRs preserved.

## 18. Public API and Contract Changes

No runtime API changes. Documentation filesystem structure/naming policy becomes lowercase kebab-case for ordinary docs with preserved conventional/sequential names; validators publish permanent deterministic rules.

## 19. Dependencies

No new runtime or package dependencies; reuses existing validator/test tooling and maintained link tools.

## 20. Data and State Changes

No application data/state changes; documentation paths and references change.

## 21. Security Considerations

Preserve security review unresolved findings in the plan; do not drop secret-scanning/license/dependency follow-ups. No credentials introduced; existing validators/permissions/CI strictness preserved.

## 22. Performance Considerations

No runtime performance impact; validator traversal remains deterministic and excludes dependencies/generated/vendor/fixture trees as existing validators do.

## 23. Accessibility Considerations

No UI changes; preserve documentation describing accessibility/visual review gaps and do not claim verified accessibility where evidence is missing.

## 24. Internationalization Considerations

No locale changes; preserve unresolved i18n review findings in the plan.

## 25. Theme and UI/UX Considerations

No visual/theme behavior changes; preserve UX/motion guidance in permanent docs; do not remove screenshot assets.

## 26. Error Handling

Validators fail nonzero with actionable paths for date/timestamp/temporary/prohibited documentation naming and broken references; no findings suppressed.

## 27. Edge Cases

Exclude node_modules, .git, build/dist/coverage, fixtures/testdata, vendor, screenshots/assets and legitimate generated documentation from naming rules where appropriate; preserve AGENTS.md/README.md/CHANGELOG.md/TEMPLATE.md, numbered implementation plans and ADRs; handle nested docs and case normalization; ensure renamed files with spaces/uppercase are updated in links, catalogs, tests and scripts.

## 28. Unit Testing Strategy

Extend existing validator tests with positive/negative cases for date-based/timestamp directories, prohibited uppercase-underscore doc names, temporary snapshot names, allowed conventional/sequential names, broken internal references, excluded generated/asset/fixture paths, and documentation inventory/link consistency. Run focused tests and full canonical suites.

## 29. Actual Unit Test Results

- Focused documentation/governance tests: `pnpm exec vitest run scripts/documentation/validate-documentation.test.mjs scripts/governance/validate-agent-instructions.test.mjs scripts/governance/validate-skill-structure.test.mjs scripts/governance/eslint-plugin-integrity.test.mjs` passed for documentation structure positive/negative cases, agent/skill/inventory references and plugin integrity.
- Replacement-head full canonical suite via `pnpm quality`: 153 test files passed / 1,073 tests passed (6 files / 23 tests, 8 files / 52 tests, 18 files / 95 tests, 16 files / 202 tests, and 105 files / 701 tests); frontend coverage 92.89% statements, 85.32% branches, 94.57% functions, 93.49% lines; production build and mock-isolation verification passed.
- Repository link/reference checks passed: governance validators, documentation validator, design/architecture/quality checks, README assets and skill discovery.

## 30. Quality Gate Results

- `pnpm quality` passed on 2026-12-28: `pnpm lint` (governance, quality integrity, implementation records, built ESLint plugin, workspace deps, ESLint max-warnings=0, styles, agents, design, architecture, duplicates, dead code), `pnpm format:check`, `pnpm typecheck`, `pnpm test:coverage`, `@nexsignvault/web` build and mock-isolation verification.
- `graphify update . --force` regenerated `graphify-out/` without deleted snapshot/prohibited references; `graphify check-update .` passed.
- Repository-local validation completed without external workflow orchestration; no external workflow validation, execution runs, or run IDs are required or recorded.
- Delivery action: atomic commits are pushed on `feature/documentation-structure`; the pull request is open for independent review, required CI on the reviewed HEAD/base, and manual owner merge. No remote completion is claimed before merge and post-merge verification.

## 31. Migration and Compatibility

Internal documentation links/references and validator constants migrated together; no external package/API migration. Preserve git history via moves and leave unrelated work untouched.

## 32. Rollback Strategy

Revert the repository commit/PR; no history rewrite or remote mutation. Preserve unrelated canonical changes.

## 33. Risks and Mitigations

Risk: losing unresolved findings when deleting audit snapshots. Mitigation: read every file and preserve unresolved requirements in this plan/permanent docs; update all references. Risk: broken links after renames. Mitigation: global reference updates, link/docs validators and tests. Risk: over-broad validator false positives. Mitigation: explicit exclusions and positive tests for assets/fixtures/generated/ADRs/conventional files. Risk: touching pending work. Mitigation: isolated worktrees from baseline.

## 34. Known Limitations

Semantic duplication/outdated ownership remains review-owned and cannot be fully proven by deterministic validators; use review skills. Historical metrics/evidence removed from docs remain available in Git history/implementation records. Copilot/other client link compatibility may vary for lowercase paths; use standard Markdown relative links.

## 35. Implementation Deviations

No functional deviations. The existing implementation-record validator already enforced record filename/identifier alignment, repository ownership and heading alignment; regression tests and deterministic documentation-structure checks were added to existing validators. Generated `graphify-out/` artifacts were refreshed after documentation renames/removals, and the existing motion-system document absorbed the misplaced audit-directory checklist/matrix. Delivery-hook compatibility: fixture Git helpers and affected-validation Git commands scrub inherited `GIT_*` variables so real pre-commit hooks in linked worktrees cannot mutate parent or worktree Git metadata; no validation was skipped or weakened.

## 36. Implementation Progress

2026-12-29: Documentation audit, audit directory removal, consolidation of durable async/motion/identity/ESLint/source-doc/agent/workflow/quality content, lowercase kebab-case renames, reference/policy updates, validator enforcement with positive/negative tests, full local quality gates completed. Delivery (commit/push/open PR/CI/review) remains awaiting owner-controlled manual merge.

2026-12-29: Review correction removed obsolete FlowGraph validation and run-ID evidence, synchronized PR/CI delivery records, and isolated fixture Git commands from inherited hook environment variables; validation behavior was not weakened.

2026-12-29: Reconciled onto updated main containing IMP-002 commit-range validation (#22, merge commit fdfa3880f561): resolved AGENTS, quality-gate and affected-module fixture conflicts while preserving merged FlowGraph-free AGENTS text and hook isolation, updated IMP-002 links to lowercase documentation paths, declared IMP-002 remediation, and regenerated Graphify outputs.

2026-12-29: Reconciled traceability wording with merged fail-closed no-merge-base PR validation behavior; replacement PR #26 remains open for required CI and manual owner merge.

## 37. Related Resources

Applicable AGENTS.md, docs/AGENTS.md, skills, documentation standards, existing governance validators/tests, README, implementation plans and CHANGELOG.

## 38. Final Outcome

AWAITING_DELIVERY: documentation structure standardization is implemented and validated on replacement branch `feature/replacement-documentation-structure`; PR https://github.com/NexGlobalOrg/NexSignVault/pull/26 is open and supersedes PR https://github.com/NexGlobalOrg/NexSignVault/pull/21. Independent review, required CI for the final reviewed HEAD/base, and manual owner merge remain pending. No auto-merge is performed.

## 39. Validation Plan

1. Verify audit snapshot removal preserves all referenced durable knowledge/unresolved findings in this record and permanent docs.
2. Run focused documentation/repository governance validator tests with positive/negative cases for date/timestamp directories, prohibited naming, temporary snapshots, broken references and allowed conventional/sequential/excluded paths.
3. Run documentation link/reference checks, README asset checks, skill discovery checks and canonical lint/format/typecheck/tests/coverage/build/full quality gates.
4. Verify repository documentation references resolve and changed documentation contains no obsolete external-orchestration requirements.
5. Deliver via atomic commit, PR, independent PR review and required CI; leave PR open for manual owner merge; record commit SHAs, PR URLs, CI URLs and remaining limitations.

## 40. Mandatory Implementation Workflow

- [x] 1. Read applicable AGENTS.md files, skills and engineering documentation.
- [x] 2. Create and validate this numbered plan and CHANGELOG entry before edits.
- [x] 3. Implement the changes.
- [x] 4. Add or update relevant unit tests.
- [x] 5. Execute applicable skills.
- [x] 6. Execute relevant standard and custom lint validations.
- [x] 7. Execute affected unit tests.
- [x] 8. Execute applicable type checking.
- [x] 9. Execute applicable build and architecture validations.
- [x] 10. Correct all introduced or affected violations.
- [x] 11. Record actual validation results.
- [x] 12. Create atomic Conventional Commits.

## 41. Expanded documentation architecture audit and consolidation

The full-content audit classifies project-owned docs by enduring subject:
architecture, branding, engineering, implementation-plan, screenshots, ux
(no empty/unnecessary categories). Frontend-specific docs stay under
`frontend/docs/`; repository-wide docs stay at root. Engineering docs remain in
`frontend/docs/engineering/` grouped only where a cohesive subfolder is
justified; no identical structure is imposed across unrelated repositories.
Organization-wide policy stays in organization docs; repository policy stays
local.

Consolidation decisions:

- Remove `frontend/docs/audits/2026-12-23-consolidation-readiness/` (all twelve historical reports) after preserving unresolved findings in this record and updating all references, including `frontend/docs/architecture/architecture-compliance.md` links to the removed identity migration report and cross-repository link to Nex UI's renamed `docs/design/component-inventory.md`.
- Consolidate durable per-operation async state tables from `frontend/docs/audits/2026-12-23-consolidation-readiness/ASYNC_OPERATION_INVENTORY.md` into authoritative `frontend/docs/engineering/async-feedback.md` (update `frontend/docs/AGENTS.md` reference); historical evidence remains in this record/Git history.
- Merge durable `frontend/docs/audits/MOTION_INTEGRATION.md` checklist/surface matrix into authoritative `frontend/docs/engineering/motion-system.md`, update the motion skill reference, and remove the audits directory.
- Merge `CUSTOM_ESLINT_RULES.md` into `frontend/docs/engineering/eslint-rules.md` as one authoritative ESLint policy/rule document; update all references/tests/skills.
- Merge `DOCUMENTATION_EXAMPLES.md`, `DOCUMENTATION_TAGS.md`, and `DOCUMENTATION_REVIEW.md` into authoritative `frontend/docs/engineering/source-code-documentation.md`; update `.agents/skills/frontend-source-documentation/SKILL.md` and its `references/documentation-examples.md`, `references/documentation-tags.md`, `references/type-documentation.md`, `references/documentation-standard.md`, plus `frontend/scripts/governance/eslint-plugin-integrity.test.mjs` and related tests.
- Merge `AGENT_ECOSYSTEM.md` and `AGENT_INSTRUCTION_GOVERNANCE.md` into one authoritative agent-governance document; update `agents.config.json` inventory path, validators, tests and skills.
- Merge `WORKFLOW_AUTOMATION.md` into `implementation-traceability.md`; merge `CODE_QUALITY_POLICY.md` into `quality-gates.md`; update all references/tests.
- Consolidate durable identity-migration compatibility constraints from `IDENTITY_MIGRATION.md` into `branding/identity.md` and remove the historical engineering report; preserve unresolved migration constraints in this record.
- Rename all ordinary documentation files (excluding AGENTS.md, README.md, TEMPLATE.md, sequential implementation plans/ADRs, screenshots and intentional assets) to descriptive lowercase kebab-case and update all links/scripts/tests/skills/README references.

Expanded enforcement: existing documentation/governance validators must enforce allowed documentation structure and naming, rejection of date/timestamp/temporary milestone/snapshot directories and files, no empty documentation directories, valid internal links/asset references, implementation-record naming/ownership, and preserved conventional/sequential/asset exclusions. Integrate with existing canonical lint commands; add positive/negative tests; do not duplicate validators, Husky or CI logic.

Unresolved findings preserved from removed NexSignVault/frontend audit reports: dependency license/advisory review and local secret scanning not run; `.env.demo`, `.env.development`, and `.env.test` are explicitly unignored and their non-secret content was not inspected; full module-by-module responsibilities/complexity/source-doc semantic review; complete keyboard/screen-reader/accessibility/theme/visual regression evidence and baselines; NexSignVault coverage evidence and i18n error/format review; no Storybook setup or production-build script; the frontend JS bundle is 504.63 kB (155.12 kB gzip) and triggers the >500 kB warning, with no runtime performance profile or bundle-size budget established; readiness/compliance items remain not fully verified as recorded in the removed matrix; no production backend/cloud/deployment is claimed. Cross-repository Nex UI catalog gaps are preserved in the Nex UI implementation record.

## 42. Exact enforcement impact and rename exclusions

Primary existing validators/tests to extend: `frontend/scripts/documentation/validate-documentation.mjs` and `validate-documentation.test.mjs` (required documentation paths/headings, docs structure/naming/no-empty-directory/broken-link/asset checks), `frontend/scripts/governance/validate-implementation-records.mjs` and test (implementation record naming/ownership), `frontend/scripts/governance/validate-quality-integrity.mjs` and test, `frontend/scripts/governance/validate-agent-instructions.mjs` and test (inventory path and references), `validate-skill-structure.mjs` and test, plus hardcoded path constants in `frontend/scripts/documentation/validate-design-governance.mjs`, `validate-documentation-design.mjs` and tests. Update `validate-documentation.mjs` `requiredStandardHeadings`, `requiredDocumentationFiles`, documentation-standard/screenshot-guide constants and tests to lowercase kebab-case paths. Update `agents.config.json` inventory path and tests when merging agent docs. Canonical commands: `pnpm lint`, `pnpm docs:check`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm test:coverage`, `pnpm quality`, root `make quality`/`make repository-check`.

Rename/exclusion rules: ordinary `frontend/docs/` Markdown files become lowercase kebab-case (exceptions: `AGENTS.md`, `README.md`, `TEMPLATE.md`, numbered implementation-plan/ADR files, screenshots/assets). Reject date/timestamp/temporary milestone/snapshot basenames/directories. Legitimate enduring review documents such as documentation-review content retained inside merged `source-code-documentation.md` are allowed; no over-broad "review" rejection. Exclude `.git`, `node_modules`, `.tools`, generated/build/coverage/vendor/fixture directories and `graphify-out/` from documentation traversal. Update all audit README/COMPLIANCE/REMAINING_BLOCKERS cross-repo links by removing the snapshot; update motion skill reference and regenerate/validate `graphify-out` references before quality gates.
