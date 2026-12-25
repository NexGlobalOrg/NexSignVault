# Changelog

All notable changes to the NexSignVault frontend are documented here. This
changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Added cancellation of active document upload batches, retaining unconfirmed
  files and refreshing the collection after partial or uncertain outcomes.
- Added a product-completeness skill for tracing requirements, interactions,
  HTTP-backed journeys and evidence without hiding unfinished capabilities.
- Persisted mock session language preferences per user in IndexedDB across
  worker restarts and authorized workspaces; storage errors return HTTP errors.
- Replaced the startup spinner with a responsive, noninteractive shell
  skeleton while translations and services initialize.
- Bounded the template/contact query cache and isolated concurrent refreshes
  so obsolete requests cannot overwrite newer results or loading states.
- PDF preview retrieval and rendering use a document-shaped skeleton until
  the page is available.
- Established skeleton-loading-first requirements for new asynchronous
  content and complete page-state definitions in frontend guidance.
- Workspace template and contact collections use contextual skeleton cards
  for initial requests and preserve same-query results during refresh.
- Started the cross-product skeleton-loading-first audit. Initial document
  collection loading now uses a contextual, accessible list skeleton.
- Added a visual-quality skill covering responsive page composition, theme
  review, accessible interaction states and manual visual verification.
- Added session preference persistence for application language. The profile
  menu updates language through `PATCH /v1/session` and the mock backend
  returns the updated session context; frontend shell state remains on the
  HTTP-backed session port.
- Added contact archive/restore lifecycle presentation. Archived cards expose a
  localized restore action that updates status through the workspace HTTP port.
- Added runtime workspace switching through the validated session membership
  list. The workspace popover now changes the shared HTTP scope and all
  workspace caches, while profile and sidebar identity continue to come from
  the current-session contract.
- Completed additional template lifecycle presentation for publishing and
  starting envelope creation from published templates. Existing create, edit,
  duplicate and archive operations remain contract-backed and refreshed.
- Started the IMP-0023 structural interface audit and shared layout
  standardization. App shell, page scroll, sidebar navigation and document
  collection toolbar sizing now use min-width-safe grid/flex compositions.
- Continued document server pagination and filtering by introducing a
  validated document-list query contract for search, size range, sorting,
  page and page size. The HTTP adapter and mock controller now exchange
  paginated collection metadata; implementation remains in progress until
  presentation and focused tests complete.
- Added a Nex UI dropzone to the document library with multi-file PDF
  selection, MIME and 10 MiB validation, queued upload, per-file failure
  feedback, partial-success recovery and retry of failed files. Uploads use
  the existing workspace-scoped HTTP port; the UI exposes active work but not
  byte percentages because the transport does not provide progress events.
- Added workspace-scoped document deletion through a canonical HTTP contract,
  transactional IndexedDB persistence and an explicit localized Nex UI
  confirmation. The dialog remains available after recoverable failures and
  the collection refreshes only after the API confirms deletion.
- Added localized document sorting by filename, creation time, and file size.
  Search and size filters are applied before sorting; the current full-list API
  contract remains unchanged, so sorting is presentation-local.
- Added localized document collection pagination with page-size selection.
  Search, size filtering, sorting and pagination now use validated server-side
  list query parameters. The NexSignVault presentation requests the visible
  page through the HTTP port instead of slicing the full collection locally.
- Refactored template/contact mock controllers and request handlers into
  focused operations, corrected schema export paths and Zod 4 refinement
  options, and resolved lint violations in this slice. Mock-backend and
  validation unit tests and workspace typecheck pass. Contact collection,
  form, card and editor presentation were decomposed into focused modules.
- Refactored envelope lifecycle repository transitions to use a typed input
  contract and split envelope HTTP controller validation and response handling
  into focused modules. The 60 mock-backend tests, workspace typecheck, and
  focused lifecycle lint pass.
- Corrected app-shell section routing conditions, shared workspace test fixtures,
  lifecycle response validation and app-chrome documentation. The app-chrome
  unit tests and focused lint pass; profile/workspace behavior remains in
  progress.
- Consolidated workspace resource collection, create, update and duplicate
  handling and extracted workspace-scoped JSON transport shared by contacts
  and templates. Six focused transport tests pass and the duplication gate now
  reports no clones.
- Added contact and template HTTP adapter contract tests for workspace
  headers, methods, cancellation, encoded search queries, successful
  operations and malformed response normalization. The bounded-worker
  coverage pipeline passes with 85.50% frontend branch coverage; canonical
  quality and visual verification remain open.
- Connected active workspace contacts to envelope recipient selection through
  the application port and added idempotent demo fixtures that preserve saved
  contacts. The selected email remains editable, manual entry remains available
  after lookup failure, and localized retry feedback is covered by unit tests.
- Removed the envelope form's message identifying the API as simulated and
  added a focused regression test to keep backend implementation details out
  of the user interface.
- Added the workspace-scoped current-session HTTP contract and mock handler;
  sidebar, topbar, profile menu, and dashboard greetings now use validated
  session identity, with localized retry feedback for recoverable load errors.
  Added a presentation mapper so shell components consume display data rather
  than the transport DTO; canonical lint and workspace typecheck pass.

### Fixed

- Corrected formatting in the visual-quality skill catalog and activation
  matrix.
- Breadcrumbs use available top-bar space instead of fixed width caps.
- The document library now uses the shared responsive page container used by
  the dashboard and other collections, restoring its shell spacing.
- [IMP-0023 — Complete product experience](docs/implementation-plan/0023-complete-product-experience.md): In progress: completed the document upload dialog, envelope lifecycle contracts and workspace-scoped mock transitions, plus contract-backed template/contact CRUD and page presentation refactors. The modal contact picker now works by pointer and keyboard after the shared Nex UI layering fix; user identity and workspace switching use the session HTTP contract. The incomplete notification slice was removed after lint failures; the popover shows an empty state. Account operations, real authentication, and full product verification remain open.

- [IMP-0022 — Remove document mock awareness](docs/implementation-plan/0022-remove-document-mock-awareness.md): In progress: removing mock-mode props and storage warnings from document presentation.

- [IMP-0021 — Directory name migration](docs/implementation-plan/0021-directory-name-migration.md): In progress: renaming the workspace checkout to `NexSignVault` while preserving lowercase package and repository identifiers.

- [IMP-0020 — Mobile-responsive header and layout](docs/implementation-plan/0020-mobile-responsive-header-and-layout.md): In progress: simplifying mobile application chrome and reflowing shared layouts without desktop control compression.

- [IMP-0013 — Workspace-wide dashboard attention](docs/implementation-plan/0013-dashboard-workspace-attention.md): Replaced page-limited attention results with an independent workspace-scoped collection query and server total. The complete frontend quality pipeline passed, including 344 application unit tests and all coverage gates.

- [IMP-0012 — Dashboard metric filter navigation](docs/implementation-plan/0012-dashboard-metric-filter-navigation.md): Dashboard metrics select their corresponding server-side envelope filters after navigation. The complete frontend quality pipeline passed, including 340 application unit tests and all coverage gates.

- [IMP-0011 — Contextual loading and layout stability](docs/implementation-plan/0011-contextual-loading-and-layout-stability.md): In progress: removed redundant global loading and unknown attention zeros, hid stale results during search debounce, reserved loading rows and inert pagination, preserved pagination and dialog focus, guarded repeated form submissions and dismissal during creation, and retained errors during explicit query retries. Dialog initialization and pointer dismissal no longer trigger unnecessary validation. Dashboard panels reserve space for their loading and empty states. Adopted unpublished Nex UI 0.9.3 for skeleton overflow, persistent sortable headers, motion-aware local content reveals, status announcements outside busy regions, contextual search retry feedback, and visible selection-control loading indicators. Full visual and loading-transition verification remains open.

### Added

- [IMP-0019 — Document PDF preview](docs/implementation-plan/0019-document-pdf-preview.md): Added local PDF page rendering with navigation and cancellation; manual rendering and accessibility verification remain pending.

- [IMP-0018 — Document size filter](docs/implementation-plan/0018-document-size-filter.md): Added localized size ranges for the loaded workspace collection; manual verification remains pending.

- [IMP-0017 — Document metadata presentation](docs/implementation-plan/0017-document-metadata.md): Added localized file type, exact size and creation time; manual verification remains pending.

- [IMP-0016 — Workspace document duplication](docs/implementation-plan/0016-document-duplication.md): Added independent workspace document copies retaining the original bytes; manual verification remains pending.

- [IMP-0015 — Workspace document renaming](docs/implementation-plan/0015-document-renaming.md): Added workspace-scoped name updates that preserve document bytes; manual verification remains pending.

- [IMP-0014 — Document library foundation](docs/implementation-plan/0014-document-library-foundation.md): Implemented initial workspace-scoped PDF upload, IndexedDB persistence, listing and original-byte download through canonical HTTP contracts. Adopted unpublished Nex UI 0.9.4 for accessible file selection. The complete frontend quality gate passed with 353 application unit tests; manual verification and additional document workflows remain open.

- [IMP-0006 — Advanced envelope collection controls](docs/implementation-plan/0006-advanced-envelope-collection-controls.md):
  Added independent advanced status filters, repeated-status API queries,
  sortable server-backed pages, selectable page sizes, reusable Nex UI
  controls, and a one-time additive demo-data migration that preserves
  existing workspace records and sequence state. The frontend quality pipeline
  passed with 92.26% statement, 92.25% line, 94.55% function, and 85.08%
  branch coverage; contract generation and Nex UI quality checks also passed.
- [IMP-0004 — Global skeleton loading and mock latency](docs/implementation-plan/0004-global-skeleton-loading-and-mock-latency.md):
  Added reusable Nex UI skeleton compositions to asynchronous content while
  preserving cached values during refresh. Mock list, search, and create
  requests now support configurable randomized latency; production requests
  and deterministic unit tests remain unaffected.

### Changed

- [IMP-0010 — Consolidation and readiness audit](docs/implementation-plan/0010-consolidation-and-readiness-audit.md): In progress: strengthened traceability, test-control checks, and TypeScript documentation lint; added localized feedback while translations initialize. Readiness verification remains incomplete.

- [IMP-0009 — Adopt visual stability fixes from Nex UI](docs/implementation-plan/0009-adopt-visual-stability-fixes-from-nex-ui.md):
  Adopted the unpublished Nex UI visual-stability fixes through the existing
  public alias, including improved skeleton visibility. Application-level
  visual review remains open.

- [IMP-0008 — Nex UI 0.8.0 local package adoption](docs/implementation-plan/0008-adopt-nex-ui-0-8-0.md):
  Updated the local package pin and lockfile to Nex UI 0.8.0, added its
  unpublished vendor artifact, and passed frozen offline installation and the
  full frontend quality pipeline: 92.26% statement, 92.25% line, 94.55%
  function, and 85.08% branch coverage.
- [IMP-0007 — Nex UI 0.7.0 local package adoption](docs/implementation-plan/0007-adopt-nex-ui-package.md):
  Updated the frontend to consume the independently built Nex UI 0.7.0
  artifact; frozen offline installation and the complete frontend quality
  pipeline passed.
- [IMP-0005 — Global responsive layout refinement](docs/implementation-plan/0005-global-responsive-layouts.md):
  Adopted Nex UI's responsive page header across the dashboard, envelope list,
  and secondary pages; improved mobile action sizing, readability, and layout
  composition. Responsive manual review covered 320px through 1920px. The
  full quality pipeline passed with 92.17% statement and line coverage, 94.44%
  function coverage, and 85.03% branch coverage.
- [IMP-0003 — Enforce unit-test-only strategy](docs/implementation-plan/0003-enforce-unit-test-only-strategy.md):
  Removed browser-automation testing infrastructure, enforced unit-only
  governance through lint and repository inventory checks, and retained
  behavioral coverage with isolated unit tests. Both repositories' full
  quality pipelines pass; NexSignVault frontend coverage is 92.10% statements,
  92.09% lines, 94.39% functions, and 85.05% branches, with every package
  coverage threshold also satisfied.

- [IMP-0002 — Monorepo Global Tooling Consolidation](docs/implementation-plan/0002-monorepo-global-tooling-consolidation.md):
  Centralized Git hooks, Serena analysis, and VS Code workspace configuration
  at the monorepo root while keeping frontend dependencies and technology-
  specific configuration inside `frontend/`.

- [IMP-0001 — Implementation traceability and commit governance](docs/implementation-plan/0001-implementation-traceability-governance.md):
  Implemented frontend record validation, Commitlint hooks, CI range checks,
  and agent guidance; local atomic commits remain blocked by the empty Git
  baseline and preexisting untracked workspace.
