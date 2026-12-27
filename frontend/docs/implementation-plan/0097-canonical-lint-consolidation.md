---
id: IMP-0097
title: "Canonical lint consolidation"
repository: nexsignvault/frontend
area: "quality-tooling"
type: "tooling"
status: IN_PROGRESS
created: 2026-12-27
updated: 2026-12-27
completed: null
related_implementations: ["IMP-0086", "IMP-0087"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0097 — Canonical lint consolidation

## 1. Executive Summary

Move every static validation into `pnpm lint` so one canonical command covers
governance, quality integrity, custom plugin builds, zero-warning ESLint,
Stylelint, agents/skills, design governance, architecture, duplicates, and
dead code, while `pnpm quality` stays authoritative without duplicating
commands.

## 2. Background and Context

Before this change `pnpm lint` ran governance, plugin and workspace builds,
ESLint and Stylelint. Agents/skills, design governance, architecture,
duplicates, and Knip dead-code checks ran only inside `pnpm quality`, which
listed several commands twice through `docs:check`.

## 3. Problem Statement

Static gates outside `pnpm lint` were easy to miss locally, and `quality`
duplicated them through `docs:check` (`lint`, `agents:check`, `design:check`).

## 4. Motivation

One canonical static command improves feedback and keeps `quality` complete
without repetition.

## 5. Objectives

Consolidate static checks into `lint`, keep `quality` complete and
non-duplicated, keep affected commands scoped, update documentation, and
measure the timings.

## 6. Non-Objectives

Do not weaken checks, raise thresholds, or change caching.

## 7. Requirements

`quality` still reaches every mandatory gate; hooks continue to resolve nested
scripts; zero-warning ESLint and strict Knip commands stay intact.

## 8. Acceptance Criteria

`pnpm lint` runs every static check and passes; `pnpm quality` passes without
duplicated commands; timings recorded.

## 9. Existing Implementation Analysis

`lint` covered lint:governance, plugin and workspace builds, ESLint, and
Stylelint; `docs:check` chained `lint`, `agents:check`, and `design:check`;
`quality` ran `quality:no-suppressions`, `docs:check`, format, typecheck,
architecture, duplicates, dead-code, coverage, build, and mock isolation.

## 10. Impact Analysis

`frontend/package.json`, `frontend/AGENTS.md`, root `AGENTS.md`,
`frontend/docs/engineering/QUALITY_GATES.md`, `frontend/CHANGELOG.md`, and this
record.

## 11. Architecture and Design

`lint` becomes the static entry point; `docs:check` delegates to it; `quality`
runs `quality:no-suppressions`, `lint`, formatting, typecheck, coverage, the
production build, and mock-isolation verification.

## 12. Alternatives Considered

Keeping duplicates was rejected because it hid static checks behind a second
command; weakening gate assertions was rejected.

## 13. Technical Decisions

Vault validators already resolve nested pnpm scripts for hooks and gates, so
delegation keeps the mandatory command contract.

## 14. Implementation Strategy

Restructure scripts, document the model, measure lint timings, and run the
canonical pipeline.

## 15. Atomic Commit Plan

One commit: `ci(quality): consolidate static checks into pnpm lint`.

## 16. Detailed Implementation

`lint` appends `agents:check`, `design:check`, `lint:architecture`,
`lint:duplicates`, and `lint:dead-code`; `docs:check` becomes `pnpm lint`.

## 17. Affected Files and Modules

See section 10.

## 18. Public API and Contract Changes

`pnpm lint` covers all static validation; `docs:check` delegates to it.

## 19. Dependencies

None.

## 20. Data and State Changes

None.

## 21. Security Considerations

No gate is weakened.

## 22. Performance Considerations

Measured: `pnpm lint` 16.45 s before, 20.19 s after because it now runs the
static checks previously only inside `quality`; `quality` no longer repeats
them.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

None.

## 25. Theme and UI/UX Considerations

None.

## 26. Error Handling

Findings are unchanged.

## 27. Edge Cases

Nested script references and cycles are already resolved by the existing
gate-inspection helper.

## 28. Unit Testing Strategy

Existing quality-integrity tests cover hooks and gate commands; `lint` and
`quality` exercise the scripts.

## 29. Actual Unit Test Results

`pnpm lint` passed with every static gate; `pnpm quality` passed with the
complete suite (counts in section 30).

## 30. Quality Gate Results

Timings: `pnpm lint` 16.45 s before, 20.19 s after because it now covers the
static checks that previously ran only inside `quality`. `pnpm quality` exited
0 with 105 web test files and 650 tests, web coverage 92.96% statements,
85.22% branches, 94.66% functions, and 93.51% lines.

## 31. Migration and Compatibility

Contributors run `pnpm lint` for all static checks.

## 32. Rollback Strategy

Revert the script restructure.

## 33. Risks and Mitigations

Risk: hidden gate — mitigated by the existing mandatory gate resolution and
hook inspection tests.

## 34. Known Limitations

Affected lint keeps its existing target set; configuration, docs, and tooling
changes still fall back to comprehensive validation.

## 35. Implementation Deviations

None.

## 36. Implementation Progress

2026-12-27: Scripts consolidated, docs updated, timings measured, lint and
quality executed.

## 37. Related Resources

`frontend/package.json`, `frontend/docs/engineering/QUALITY_GATES.md`,
IMP-0086, IMP-0087.

## 38. Final Outcome

One canonical static command covers every static gate and `quality` stays
complete without duplication.

## 39. Validation Plan

Run `pnpm lint`, `pnpm quality`, `pnpm lint:affected`, and
`pnpm implementation:validate`; record timings before and after.

## 40. Mandatory Implementation Workflow

1. Read AGENTS and skills. 2. Pipelines profiled. 3. Record and changelog
   created. 4. Scripts consolidated. 5. Docs updated. 6. Timings measured.
2. Canonical pipeline run. 8. Evidence recorded.
