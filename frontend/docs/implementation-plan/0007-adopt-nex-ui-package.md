---
id: IMP-0007
title: "Nex UI 0.7.0 local package adoption"
repository: nexsignvault/frontend
area: "design-system-integration"
type: "dependency"
status: COMPLETED
created: 2026-12-24
updated: 2026-12-24
completed: 2026-12-24
related_implementations:
  - "nex-ui:IMP-0006"
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions:
  - "@nexsignvault/web@0.1.0"
  - "@nex-ui/react@0.7.0"
---

# IMP-0007 — Nex UI 0.7.0 local package adoption

## 1. Executive Summary

Adopt the independently built Nex UI 0.7.0 package artifact and validate the
frontend against its public package exports.

## 2. Background and Context

NexSignVault consumes an unpublished, versioned Nex UI tarball through its
frontend dependency manifest. The prior pinned artifact was 0.6.0.

## 3. Problem Statement

The verified 0.7.0 Switch and TextInput contract changes were not available to
the frontend until its local package pin and lockfile advanced.

## 4. Motivation

Keep application imports on the public package boundary and validate package
compatibility without linking sibling source or publishing.

## 5. Objectives

- Pin the frontend to the verified local Nex UI 0.7.0 artifact.
- Refresh the lockfile through pnpm and verify frozen offline installation.
- Run the existing full frontend quality pipeline.

## 6. Non-Objectives

Do not add product-specific switch behavior, replace business controls,
publish the package, or create browser automation.

## 7. Requirements

Preserve the independent UI package boundary, unit-only tests, lockfile
reproducibility, localization ownership, and current application behavior.

## 8. Acceptance Criteria

The dependency resolves from the versioned vendor artifact; frozen offline
installation, typecheck, unit coverage, build, and the complete frontend
quality command pass.

## 9. Existing Implementation Analysis

The frontend already consumes `@nex-ui/react` using an unpublished vendor
tarball and imports only public package APIs.

## 10. Impact Analysis

Changes are limited to the package manifest, lockfile, required versioned
tarball, repository-hygiene documentation, and implementation/changelog
records.

## 11. Architecture and Design

Keep `@nex-ui/react` as the application alias and point it at the packed
`@gabrielalmeidaflores/nex-ui` archive. No sibling source imports or new
runtime dependencies are introduced.

## 12. Alternatives Considered

Keeping 0.6.0 would leave the verified package update unavailable. Linking the
Nex UI checkout would violate package isolation. Publishing was not necessary
for local integration and was not authorized.

## 13. Technical Decisions

Use the existing vendor archive naming convention and pnpm lockfile workflow.
Keep publication separate from package build and consumer verification.

## 14. Implementation Strategy

Build and verify Nex UI 0.7.0, place its tarball in `frontend/vendor`, update
the dependency path and lockfile, install frozen/offline, then run `pnpm
quality`.

## 15. Atomic Commit Plan

The intended commit is `build(deps): adopt Nex UI 0.7.0 (IMP-0007)`. The
NexSignVault worktree is wholly untracked and has no trustworthy Git baseline,
so no files were staged or committed.

## 16. Detailed Implementation

Updated the frontend package path to `vendor/nex-ui-react-0.7.0.tgz`, generated
the lockfile entry through pnpm, installed the 0.7.0 package, and updated the
documented required local artifact.

## 17. Affected Files and Modules

`package.json`, `pnpm-lock.yaml`, `vendor/nex-ui-react-0.7.0.tgz`,
`docs/engineering/REPOSITORY_HYGIENE.md`, this record, and `CHANGELOG.md`.

## 18. Public API and Contract Changes

No application API changed. The package now exposes the verified 0.7.0 public
API to future frontend compositions.

## 19. Dependencies

No third-party dependency was added. React and the package's existing peer
dependency contract remain unchanged.

## 20. Data and State Changes

No application state or persisted data changed.

## 21. Security Considerations

The artifact is a local verified package build; no credentials, registry
tokens, or external publishing were used.

## 22. Performance Considerations

The package preserves its existing bundle and lazy feature boundaries; no
application bundle regression was observed by the passing build.

## 23. Accessibility Considerations

The package's Switch implementation is covered by its isolated unit tests.
No application control was replaced, and no broad accessibility conformance
claim is made.

## 24. Internationalization Considerations

No application copy changed. The package control accepts caller-provided
labels and descriptions.

## 25. Theme and UI/UX Considerations

The upgraded package continues to expose the existing styles and theme token
entry points. Product UI was not redesigned.

## 26. Error Handling

Package install, type, lint, test, build, and coverage failures remain fatal
under the standard quality scripts.

## 27. Edge Cases

The lockfile resolves the aliased dependency name to the package's declared
scope/version; offline frozen installation verified this local-file path.

## 28. Unit Testing Strategy

Only existing Vitest unit tests and package checks were used. No E2E,
integration, or browser automation suites were introduced.

## 29. Actual Unit Test Results

The full frontend coverage run passed with 92.26% statements, 92.25% lines,
94.55% functions, and 85.08% branches. All configured thresholds passed.

## 30. Quality Gate Results

`pnpm quality` passed with Nex UI 0.7.0 installed. Frozen offline installation
and implementation traceability validation also passed.

## 31. Migration and Compatibility

The dependency alias is unchanged; only its local tarball version advanced.
Existing frontend imports remain source-compatible.

## 32. Rollback Strategy

Restore the prior manifest and lockfile reference only from a safe baseline;
retain both versioned package artifacts. Do not remove historical tarballs.

## 33. Risks and Mitigations

The local package may diverge from a future published release. Keep the
tarball versioned, verify the package itself, and do not claim public
publication.

## 34. Known Limitations

The app does not yet have a product use case for `Switch`; adoption makes the
public API available but does not add a redundant application-local wrapper.

## 35. Implementation Deviations

No commit was created because the monorepo has no Git baseline and the
worktree is untracked. No package publication was performed.

## 36. Implementation Progress

- Built and verified the Nex UI 0.7.0 archive and isolated consumer.
- Updated the manifest and lockfile, installed offline/frozen, and ran the
  full frontend quality pipeline successfully.

## 37. Related Resources

- [Nex UI IMP-0006](../../../../nex-ui/docs/implementation-plan/0006-native-control-policy-and-switch.md)
- `docs/engineering/REPOSITORY_HYGIENE.md`

## 38. Final Outcome

NexSignVault now consumes the verified local Nex UI 0.7.0 package and all
frontend quality gates passed. Publication and atomic commit remain separate
governed actions; neither occurred.
