---
id: IMP-0059
title: "Repository hygiene and generated artifact consolidation"
repository: nexsignvault/frontend
area: "repository-hygiene"
type: "governance"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["IMP-0052", "IMP-0057"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0059 — Repository hygiene and generated artifact consolidation

## 1. Executive Summary

Audit and consolidate NexSignVault generated artifacts, caches, temporary files,
credentials rules, and retention policies. Correct the accidental tracking of
Graphify caches/state and a root temporary screenshot, fix nested Graphify
ignore rules, document explicit artifact ownership and safe cleanup commands,
update AGENTS/hygiene docs, and add quality-integrity validation with unit tests.

## 2. Background and Context

Actual Git inventory found 286 tracked Graphify paths under `frontend/graphify-out/`
including 253 cache files and build/pending/partition state, plus tracked root
`.playwright-progress-doc.png`. Root `.gitignore` only ignores
`/graphify-out/cache/` and state files, not the nested frontend location.
Tracked intentional artifacts include frontend README screenshots, sanitized
`.env.demo/.development/.example/.test`, generated contract files under
`frontend/packages/contracts/src/generated/`, shared `.vscode`/`.serena`, and
the frozen `frontend/vendor/*.tgz` baseline.

## 3. Problem Statement

Generated Graphify caches and a root temporary screenshot are tracked despite
being reproducible/transient, and ignore rules fail to cover the nested
frontend Graphify path and new temporary package archives/screenshots/logs.
Hygiene docs lack an explicit complete retention matrix and cleanup commands.

## 4. Motivation

Repository history and root ownership should contain source, intentional shared
graph snapshots, contracts, docs, and documented exceptions—not caches or temp
screenshots—while preserving user work and historical remote artifacts.

## 5. Objectives

- Document ownership/retention for every generated artifact category.
- Fix `.gitignore` for nested Graphify caches/state, temp screenshots/logs,
  package archives, IDE/OS files, and sensitive files.
- Remove locally tracked generated cache/temp screenshot files without history
  rewrite; preserve source/user work and intentional artifacts.
- Add safe cleanup commands and AGENTS/hygiene guidance.
- Add quality-integrity ignore/tracked-artifact validation and tests.

## 6. Non-Objectives

- Do not rewrite Git history or delete remote historical artifacts.
- Do not remove intentional screenshots, generated contracts, lockfiles,
  sanitized env templates, shared IDE/Serena config, or vendor baseline.
- Do not alter application logic, dependencies, or weaken quality/security.

## 7. Requirements

- Explicit retention table covers all requested artifact categories.
- Ignore rules cover frontend/root Graphify caches/state, temp screenshot/log,
  package archive, credentials, env, OS/IDE, build/test outputs.
- Cleanup commands target only generated paths and preserve source/user data.
- Quality integrity rejects tracked forbidden Graphify caches/temp screenshot and
  verifies required ignore patterns; tests cover both.
- AGENTS link hygiene policy without duplication.

## 8. Acceptance Criteria

1. Retention matrix and cleanup commands are documented.
2. `.gitignore` consolidated; `git check-ignore` probes pass for required paths.
3. Tracked Graphify cache/state and root temp screenshot removed locally without
   history rewrite; intentional artifacts remain.
4. Quality-integrity validation/tests pass; repository quality result/blockers
   reported accurately.

## 9. Existing Implementation Analysis

- Tracked: `.playwright-progress-doc.png` (1), `frontend/graphify-out/` (286
  paths: 253 cache + build/pending/partition/state + core/snapshots),
  `frontend/docs/screenshots/readme/*.webp` (4), generated contracts (2),
  sanitized env files (4), `.vscode`/`.serena` shared config, vendor tarballs
  (35).
- Ignored locally: node_modules, frontend dist/coverage, packages dist/coverage,
  Graphify root caches, husky runtime, node_modules.
- `.gitignore` lacks `**/graphify-out` nested cache rules, temp root screenshot/
  log/tgz rules, IDE `.idea`; vendor baseline intentionally tracked.

## 10. Impact Analysis

Changes affect `.gitignore`, hygiene docs, AGENTS, quality-integrity script/tests,
and working-tree deletions of generated cache/state/temp files. No application
source/API changes.

## 11. Architecture and Design

Retain Graphify core/snapshots as documented shared impact artifacts; exclude
all Graphify caches/state. Add explicit retention table and targeted cleanup
commands. Extend `check-quality-integrity.mjs` with an exported hygiene inspector
run in `runCheck` (so existing unit fixtures remain scoped) and unit tests for
required ignore patterns and forbidden tracked generated paths.

## 12. Alternatives Considered

- `git rm --cached` in runtime: prohibited staging/Git mutation; delete local
  generated files and let normal commit workflow record deletion.
- Remove Graphify core/snapshots: rejected; historical artifacts retained and
  remote history not rewritten.
- Ignore whole `frontend/graphify-out/`: rejected; conflicts with documented
  retained graph/report/manifest.

## 13. Technical Decisions

- Retain shared Graphify core and dated snapshots; ignore caches/state/pending.
- Retain screenshots, generated contracts, sanitized env, shared IDE/Serena,
  lockfiles, and documented vendor baseline.
- Remove local generated cache/state files and root temporary screenshot.
- Validate ignore policy and forbidden tracked artifacts in quality integrity.

## 14. Implementation Strategy

1. Create/validate this plan/changelog.
2. Update `.gitignore`, hygiene docs/AGENTS, quality-integrity script/tests.
3. Remove local generated cache/temp files; run check-ignore probes/tests and
   applicable quality pipeline; report categories/blockers.

## 15. Atomic Commit Plan

No staging/commits allowed; working deletions and docs/gate edits remain unstaged
for human commit.

## 16. Detailed Implementation

Implementation has not started. Actual changes/results recorded after execution.

## 17. Affected Files and Modules

Root `.gitignore`, `README.md`/docs if needed, `AGENTS.md`,
`frontend/AGENTS.md`, `frontend/docs/engineering/REPOSITORY_HYGIENE.md`,
`frontend/scripts/governance/validate-quality-integrity.mjs`/tests, root temp screenshot,
`frontend/graphify-out/cache`/state files, this record and frontend changelog.

## 18. Public API and Contract Changes

None.

## 19. Dependencies

No dependency changes.

## 20. Data and State Changes

Local working-tree deletion of generated Graphify cache/state and temp screenshot;
no Git history rewrite or remote deletion.

## 21. Security Considerations

Ignore rules cover credentials/env; existing credential scan remains; no secret
content read/logged.

## 22. Performance Considerations

Not applicable.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

Not applicable.

## 25. Theme and UI/UX Considerations

Not applicable.

## 26. Error Handling

Quality findings report missing ignore patterns or forbidden tracked generated
artifacts with paths.

## 27. Edge Cases

- Graphify core/snapshots retained while caches/state excluded.
- Existing vendor tarballs tracked baseline retained; new `.tgz` ignored.
- Shared `.vscode`/`.serena` intentionally tracked; `.idea` ignored.
- Local tool caches (`.tools`, `node_modules`) retained locally for validation.

## 28. Unit Testing Strategy

Add tests for accepted `.gitignore` pattern set, missing required pattern
findings, forbidden Graphify cache/state and root temp screenshot findings, and
allowed intentional generated artifacts/screenshots.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

No app migration; existing intentional artifacts and workspace paths remain.

## 32. Rollback Strategy

Restore `.gitignore`/docs/gate changes and recover deleted cache files by
regenerating Graphify; remote history remains untouched.

## 33. Risks and Mitigations

- Risk of deleting intentional artifact: explicit retention allowlist and paths.
- Risk of stale ignore rules: check-ignore probes and tests.
- Risk of staging violation: no Git add/stage/commit; deletions unstaged.

## 34. Known Limitations

Graphify regeneration requires its external tool; snapshot/history remote
artifacts are intentionally preserved.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Audited tracked/ignored artifacts, .gitignore, docs, and validator;
  created planned record/changelog. Implementation has not started.

## 37. Related Resources

- [Repository hygiene](../engineering/REPOSITORY_HYGIENE.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Pending implementation and validation.
