---
id: IMP-0099
title: "Scripts organization and naming"
repository: nexsignvault/frontend
area: "quality-tooling"
type: "tooling"
status: COMPLETED
created: 2026-12-27
updated: 2026-12-27
completed: 2026-12-27
related_implementations: ["IMP-0097"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0099 — Scripts organization and naming

## 1. Executive Summary

Reorganized the flat `frontend/scripts` directory into responsibility
subdirectories with action-oriented kebab-case names and migrated every
reference. Behaviour, command names, and thresholds are unchanged.

## 2. Background and Context

Before this change 29 scripts and tests lived in the `frontend/scripts` root
with `check-` and bare names, imported through the `#scripts/*` alias.

## 3. Problem Statement

A flat directory mixed responsibilities and used generic `check-` names,
hiding ownership and discoverability.

## 4. Motivation

Grouping by responsibility with action-oriented names improves discoverability
and keeps conventions consistent with the Nex UI repository.

## 5. Objectives

Move every script into a responsibility directory, rename with action
prefixes, migrate references, fix repository-root depth, update agent
instructions, and validate.

## 6. Non-Objectives

Do not change validation behaviour, command names, thresholds, or test
expectations beyond paths.

## 7. Requirements

Only `AGENTS.md` and subdirectories live in `scripts/`; names use lowercase
kebab-case with action prefixes; unit tests stay beside their implementation;
the repository root resolves three levels above the script file; imports use
an alias such as `#scripts/governance/validate-skill-structure.mjs`.

## 8. Acceptance Criteria

Every script is organized and referenced correctly; `pnpm quality` passes;
agent instructions describe the standard.

## 9. Existing Implementation Analysis

`frontend/scripts` held 30 files; six scripts resolved the repository root with
`"../.."`; tests imported implementations through `#scripts/*`.

## 10. Impact Analysis

`frontend/scripts/**`, `frontend/package.json` scripts and imports map,
Vitest configuration, living documentation, skills, historical plan link
targets, `frontend/AGENTS.md`, `frontend/CHANGELOG.md`, and this record.

## 11. Architecture and Design

Directories: `build`, `design`, `documentation`, `governance`, `shared`.
Renames include `check-agents.mjs` → `governance/validate-agent-instructions.mjs`,
`check-skills.mjs` → `governance/validate-skill-structure.mjs`,
`check-quality-integrity.mjs` → `governance/validate-quality-integrity.mjs`,
`implementation-governance.mjs` →
`governance/validate-implementation-records.mjs`, `check-design-governance.mjs`
→ `documentation/validate-design-governance.mjs`, `check-documentation.mjs` →
`documentation/validate-documentation.mjs`, `check-css-semantic-colors.mjs` →
`design/validate-css-semantic-colors.mjs`, `check-mock-isolation.mjs` →
`build/verify-mock-isolation.mjs`, `affected-validation.mjs` →
`shared/affected-module-validation.mjs`, `validation-cache.mjs` →
`shared/validation-cache.mjs`, `vite-startup.ts` and `vite-spa-fallback.ts` →
`build/`.

## 12. Alternatives Considered

Partial reorganization was rejected because it would keep overlapping flat
paths.

## 13. Technical Decisions

Repository-root resolution moved from `"../.."` to `"../../.."` in six
validators and one test; the `#scripts/*` alias keeps working for subpaths.

## 14. Implementation Strategy

Move with `git mv`, rewrite references, fix path depth and import order,
validate with the canonical pipeline.

## 15. Atomic Commit Plan

One commit: `refactor(tooling): organize scripts by responsibility`.

## 16. Detailed Implementation

See section 11.

## 17. Affected Files and Modules

See section 10.

## 18. Public API and Contract Changes

None; canonical command names are unchanged.

## 19. Dependencies

None.

## 20. Data and State Changes

None.

## 21. Security Considerations

Unchanged.

## 22. Performance Considerations

Unchanged.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

Unchanged.

## 27. Edge Cases

Repository-root resolution, fixture copies of validators, and import order.

## 28. Unit Testing Strategy

Relocated tests moved with their implementations and pass.

## 29. Actual Unit Test Results

`pnpm quality` ran the full suite from the new locations: 650 web tests, 202
eslint-plugin tests, 95 mock-backend tests, 52 validation tests, and 23
contracts tests passed.

## 30. Quality Gate Results

`pnpm quality` exited 0 after the reorganization; coverage thresholds are
unchanged and lint, formatting, typecheck, architecture, duplicates, dead code,
production build, and mock isolation passed.

## 31. Migration and Compatibility

Command names are preserved; only file paths changed.

## 32. Rollback Strategy

Reverse the moves and reference replacements.

## 33. Risks and Mitigations

Risk: missed reference — mitigated by the full pipeline and fixture tests.

## 34. Known Limitations

The validator enforces approved directories, kebab-case names, forbidden
generic names, configuration references, and orphaned scripts; it does not
enforce action prefixes because shared modules legitimately keep noun names.

## 35. Implementation Deviations

Enforcement was added by a follow-up commit recorded in this record rather than
in a separate record.

## 36. Implementation Progress

2026-12-27: Scripts moved and renamed, references migrated, validation run.

2026-12-27: enforcement added as
`scripts/governance/validate-script-organization.mjs` (path rules, configuration
references, orphaned scripts) with eight unit tests and wired into `pnpm lint`
before `pnpm agents:check`.

## 37. Related Resources

`frontend/scripts/AGENTS.md`, `frontend/package.json`, IMP-0097.

## 38. Final Outcome

Scripts are grouped by responsibility with action-oriented names and every
command still works.

## 39. Validation Plan

Run `pnpm quality`, `pnpm implementation:validate`, and the affected script
commands.

## 40. Mandatory Implementation Workflow

1. Read AGENTS and skills. 2. Scripts audited. 3. Record and changelog created.
2. Moves and renames applied. 5. References migrated. 6. Canonical pipeline run.
