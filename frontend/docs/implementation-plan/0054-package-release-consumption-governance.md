---
id: IMP-0054
title: "Package release consumption governance and dependency hygiene"
repository: nexsignvault/frontend
area: "dependency-governance"
type: "governance"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["IMP-0052", "IMP-0053", "nex-ui:IMP-0059"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0054 — Package release consumption governance and dependency hygiene

## 1. Executive Summary

Add a dedicated NexSignVault package-release consumption skill and update the
relevant AGENTS and skill indexes to document the permanent rules for consuming
Nex UI from GitHub Packages. Add objectively enforceable dependency and
credential-hygiene validations to the existing frontend quality-integrity
checker with unit tests, while preserving the legacy vendor baseline only until
the blocked published-package migration completes.

## 2. Background and Context

NexSignVault frontend currently consumes Nex UI through the legacy local
`@nex-ui/react` vendor tarball dependency because official GitHub Packages
publication and the canonical migration (IMP-0052) are blocked. The frontend
skills catalog has no dedicated release-consumption workflow. `frontend/AGENTS.md`
still permits packing a newly versioned vendor artifact in coordinated work,
which conflicts with the permanent rule that vendored tarballs must not be
reintroduced once published package consumption is available.

`frontend/scripts/governance/validate-quality-integrity.mjs` enforces quality integrity,
root ownership, workflow and source suppression policy, and testing strategy,
but does not validate Nex UI dependency pinning/vendor additions or scan project
files for committed credentials. Existing `check-skills.mjs` and
`check-agents.mjs` validate skill structure, catalog/matrix parity, and
instruction boundaries.

## 3. Problem Statement

NexSignVault needs a dedicated discoverable consumption skill and enforcement
for the permanent rules: consume only published, explicitly versioned
`@gabrielalmeidaflores/nex-ui` dependencies from GitHub Packages, never
introduce or refresh vendored tarballs, never commit credentials, and respect
immutable releases and the producer repository's governance. Without
enforcement, new file dependencies, floating ranges, or credential files could
enter the workspace.

## 4. Motivation

Clear governance and automated checks keep NexSignVault independent of a local
Nex UI checkout, prevent accidental regression to vendored tarballs, protect
registry credentials, and align consumer dependency updates with immutable
published releases and implementation traceability.

## 5. Objectives

- Add a dedicated `package-release-consumption` frontend skill covering the
  consumer side of the permanent package-release rules.
- Update root/frontend AGENTS and skill catalog/activation matrix without
  duplicating the producer's full release procedure.
- Enforce objectively checkable Nex UI dependency/vendor rules with a
  documented transitional exception for the existing legacy vendor baseline.
- Enforce credential hygiene in existing quality-integrity checks.
- Add unit tests for accepted/rejected dependency and credential cases.
- Preserve existing governance, documentation, skill, and quality gates.

## 6. Non-Objectives

- Do not migrate the current vendor dependency to unpublished package versions.
- Do not publish Nex UI, modify remote settings, or delete legacy tarballs while
  IMP-0052 remains blocked.
- Do not add browser/integration tests or new test frameworks.
- Do not weaken or suppress existing quality, skill, agent, or governance
  checks.
- Do not require a local Nex UI checkout for NexSignVault.

## 7. Requirements

- Dedicated consumption skill exists under `frontend/.github/skills/` with
  valid frontmatter, required sections, and <=200 physical lines.
- Skill catalogs and activation matrix list the new skill exactly once.
- AGENTS point to the skill and canonical policies; frontend AGENTS removes
  permission to create new vendor artifacts and states the legacy baseline is
  frozen pending migration.
- Canonical `@gabrielalmeidaflores/nex-ui` dependency must be an exact published
  semver (no file/link/workspace/caret/tilde/latest/range).
- No new vendored Nex UI tarballs may be added; only the explicit legacy
  baseline is temporarily tolerated; conflicting legacy/canonical dependencies
  fail.
- Credential files and credential-like content fail validation unless they are
  documented environment/secret placeholders; project `.npmrc` stays
  credential-free.
- Existing skill/agent/documentation/quality validations remain intact.

## 8. Acceptance Criteria

1. `frontend/.github/skills/repository-release-validation/SKILL.md` exists and
   passes `pnpm skills:check` / `pnpm agents:check`.
2. Root/frontend AGENTS and skill catalogs reference the skill and prohibit new
   vendor artifacts while documenting the legacy baseline and blocked migration.
3. Existing quality-integrity checker rejects canonical Nex UI ranges/file
   dependencies, conflicting legacy/canonical dependencies, new vendor tarballs,
   literal credential configs/tokens/private keys, and credential files; accepts
   exact canonical semver pins, exact legacy baseline, and placeholders.
4. Unit tests cover accepted and rejected validation cases.
5. Implementation governance, skills/agents checks, docs/format checks, and
   applicable quality checks pass; pre-existing unrelated blockers are reported
   accurately.

## 9. Existing Implementation Analysis

- `frontend/package.json` has legacy
  `@nex-ui/react: file:vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz`; many
  historical vendor tarballs remain under `frontend/vendor/`.
- `frontend/AGENTS.md` and root `AGENTS.md` describe vendor integration and
  skills; no consumption skill exists.
- `frontend/.github/skills/README.md` and `SKILL_ACTIVATION.md` list nine skills;
  new skill must be added to both.
- `frontend/scripts/governance/validate-quality-integrity.mjs` has exported testable
  inspection helpers and tests in `check-quality-integrity.test.mjs`; it does
  not scan credentials or enforce Nex UI dependency/vendor rules.
- `frontend/scripts/governance/validate-skill-structure.mjs` enforces skill naming, frontmatter,
  required sections, line limit, and exact catalog/matrix parity.
- `frontend/scripts/documentation/validate-documentation.mjs` checks README vendor artifact
  references; docs updates must stay accurate.

## 10. Impact Analysis

Affected files are the new frontend skill and indexes, root/frontend AGENTS
instructions, frontend quality-integrity checker and tests, and possibly
frontend/root distribution docs. No application source, dependency manifest,
lockfile, vendor file, or runtime behavior changes while migration remains
blocked.

## 11. Architecture and Design

Create one consumer skill that owns package-release consumption rules and links
to canonical quality/traceability/architecture docs. Extend
`check-quality-integrity.mjs` with exported pure inspection functions:

- dependency policy: inspect `frontend/package.json` for Nex UI canonical/legacy
  dependencies, require exact canonical semver, reject other aliases/file or
  floating specs, reject canonical+legacy conflicts, and allow only explicit
  legacy baseline until migration;
- vendor policy: inspect repository file paths for `frontend/vendor/*.tgz` and
  reject any tarball outside the frozen legacy baseline;
- credential hygiene: inspect file paths and applicable text content for
  literal tokens, authenticated npm config, private keys, and secret files while
  allowing placeholders/secret expressions.

Wire these checks into `inspectRepositoryPolicy` and expand
`listRepositoryFiles` to include `.npmrc` and credential-candidate files. Add
focused tests with existing fixtures.

## 12. Alternatives Considered

- Add governance only to prose: rejected because objectively enforceable rules
  need automated checks and tests.
- Fail immediately on the existing legacy vendor baseline: rejected because
  migration is blocked by unpublished Nex UI; instead freeze the explicit
  legacy baseline and forbid additions/changes until IMP-0052.
- Modify migration/dependency state now: rejected; blocked by missing official
  package.
- Put consumer rules in `frontend-architecture` only: rejected; a dedicated
  consumption skill keeps activation clear and avoids overloading feature
  architecture.

## 13. Technical Decisions

- Add a new `package-release-consumption` skill and catalog/matrix entries;
  retain existing skills with updated cross-references.
- Represent the legacy vendor tarball inventory explicitly in the checker as a
  frozen transitional baseline; reject any new/unknown vendor tarball and
  document baseline removal after IMP-0052.
- Require canonical dependency exact semver when present; reject file/link/
  workspace/caret/tilde/latest/range specs.
- Reuse existing quality-integrity checker/tests as the validation mechanism;
  no new redundant scripts.
- Credential validation allows documented placeholders and secret expressions
  but rejects literal token values and credential-shaped files.

## 14. Implementation Strategy

1. Create and validate this record and changelog entry.
2. Add consumption skill, update skill catalog/matrix, root/frontend AGENTS, and
   related docs.
3. Add dependency/vendor/credential validations and unit tests to
   `check-quality-integrity.mjs` and its test file.
4. Run implementation governance, skills/agents/docs/format checks, focused
   quality-integrity tests, and full quality where feasible; record exact
   results.

## 15. Atomic Commit Plan

Git staging/commits are prohibited in this runtime. Changes remain unstaged for
review in coherent units: skill/AGENTS/docs, validation/tests, record/changelog
completion.

## 16. Detailed Implementation

Implementation has not started. Actual edits and validation results will be
recorded after execution.

## 17. Affected Files and Modules

- `frontend/.github/skills/repository-release-validation/SKILL.md` (new)
- `frontend/.github/skills/README.md`, `SKILL_ACTIVATION.md`
- `AGENTS.md`, `frontend/AGENTS.md` (and relevant docs if links needed)
- `frontend/scripts/governance/validate-quality-integrity.mjs`,
  `frontend/scripts/governance/validate-quality-integrity.test.mjs`
- this record and `frontend/CHANGELOG.md`

## 18. Public API and Contract Changes

No application public API or runtime behavior changes. The repository gains a
consumer governance skill and stricter dependency/credential validation rules.

## 19. Dependencies

No dependency changes; no published package required for these governance
checks. The current vendor dependency remains unchanged while IMP-0052 is
blocked.

## 20. Data and State Changes

No application data or dependency lockfile changes. No vendor tarballs added or
removed.

## 21. Security Considerations

Credential scanning prevents accidental commit of tokens/private keys while
allowing documented environment placeholders. Project `.npmrc` remains
credential-free; user-level tokens and CI secrets are required for published
GitHub Packages installs. No credentials are read or echoed.

## 22. Performance Considerations

Adding a few regex checks over repository paths/content has negligible cost
relative to existing quality-integrity scans.

## 23. Accessibility Considerations

Not applicable; no UI behavior changes.

## 24. Internationalization Considerations

Not applicable; documentation remains English.

## 25. Theme and UI/UX Considerations

Not applicable; no visible application changes.

## 26. Error Handling

Findings include relative path/line and actionable messages. Credential values
are never printed. Validation fails nonzero on violations; transitional legacy
baseline is explicit and temporary. No suppression or bypass is introduced.

## 27. Edge Cases

- Existing legacy vendor dependency and tarball inventory are allowed only by
  exact baseline match; any new vendor tarball or dependency path fails.
- Canonical exact semver accepted; ranges/file/link/latest/workspace rejected.
- Both legacy and canonical dependencies present fails.
- Placeholder secrets such as `${GH_PACKAGES_READ_TOKEN}` and
  `${{ secrets.GITHUB_TOKEN }}` are allowed; literal tokens fail.
- Binary/generated/ignored secret-like directories are handled carefully while
  committed credential file extensions are rejected regardless of content.

## 28. Unit Testing Strategy

Extend `check-quality-integrity.test.mjs` with focused tests for:

- exact canonical dependency accepted;
- range/file/link/workspace specs rejected;
- legacy baseline accepted and new vendor tarball rejected;
- canonical+legacy conflict rejected;
- credential placeholders accepted and literal npm auth token/GitHub token/
  private key/secret file rejected.
  Existing skill/agent tests validate new skill catalog/matrix and AGENTS links.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution; any pre-existing unrelated blocker must be
reported without weakening checks.

## 31. Migration and Compatibility

No application migration is performed. The existing legacy dependency remains
functional; the frozen baseline prevents further vendor accretion until IMP-0052
can migrate to an official exact published package version. Skill and docs
changes are compatible with existing instructions.

## 32. Rollback Strategy

Remove the new skill and catalog/matrix/AGENTS updates, revert
quality-integrity validations/tests, and revert record/changelog entries. No
dependency, lockfile, vendor, or runtime rollback needed.

## 33. Risks and Mitigations

- Risk of blocking current repository due legacy vendor baseline: use explicit
  frozen baseline and clear transitional documentation; tests cover baseline.
- Risk of false-positive credential scanning: limit to high-confidence patterns
  and allow placeholders/secret expressions.
- Risk of missing a new skill catalog entry: run skills/agents checks.
- Risk of duplicating policy: skill links to canonical architecture/quality/
  traceability docs and states consumer-specific rules only.
- Risk of stale vendor baseline after migration: document removal in IMP-0052
  follow-up and keep baseline explicit in code/tests.

## 34. Known Limitations

Current repository still contains legacy vendored Nex UI artifacts and alias
dependency because official publication/migration is blocked (IMP-0052); rules
cannot yet be verified against a real published GitHub Packages install. Full
`pnpm quality` may also remain blocked by the pre-existing root
`.playwright-progress-doc.png` ownership violation.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Audited root/frontend AGENTS, skills catalog/matrix, skill and
  agent validators, quality-integrity checker/tests, and current vendor
  dependency state; created this record and planned changelog entry.
  Implementation has not started.

## 37. Related Resources

- [IMP-0052 published Nex UI dependency migration](0052-published-github-packages-nex-ui-dependency.md)
- [IMP-0053 automated Nex UI dependency updates](0053-automated-nex-ui-dependency-updates.md)
- [Frontend AGENTS](../../AGENTS.md)
- [Skill catalog](../../../.github/skills/README.md)
- [Skill activation matrix](../../../.github/skills/SKILL_ACTIVATION.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Implementation traceability](../engineering/IMPLEMENTATION_TRACEABILITY.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Pending implementation and validation.
