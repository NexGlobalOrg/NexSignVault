# Changelog

All notable changes to the NexSignVault frontend are documented here. This
changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Fixed

- [IMP-0105 — GitHub squash subject suffix allowance](docs/implementation-plan/0105-github-squash-subject-suffix.md): COMPLETED: accept GitHub's generated ` (#N)` squash subject suffix by measuring header length without the suffix in a local commitlint `header-max-length` rule while every other commitlint rule still runs, restoring the main push Quality workflow after PR #19; `pnpm quality` passes with 674 tests.

### Changed

- [IMP-0104 — Agent and skill naming governance](docs/implementation-plan/0104-agent-and-skill-naming-governance.md): COMPLETED: rename repository-owned agents and skills to approved ownership-prefixed kebab-case names, add the `frontend-component-testing` skill, and enforce naming, ownership, reference, and discovery rules with unit tests.

### Changed

- [IMP-0103 — Centralize GitHub configuration at the repository root](docs/implementation-plan/0103-centralize-github-configuration.md): COMPLETED: move Copilot custom agents and skills from `frontend/.github/` into root `.github/`, merge the GitHub instruction files, update configuration, validators, tests, and documentation, and reject future nested `.github` directories through a unit-tested quality-integrity rule; `pnpm quality` passed with 674 tests.

### Added

- [IMP-0102 — Workspace FlowGraph orchestration](docs/implementation-plan/0102-workspace-flowgraph-orchestration.md): COMPLETED: document in `frontend/docs/engineering/WORKFLOW_AUTOMATION.md` and the root `AGENTS.md` that the same FlowGraph workflows also run from the `nex-workspace` directory for one, several, or all repositories, with canonical workspace definitions in `nex-workspace/.flowgraph`, a sanitized versioned copy in the organization staging, and unchanged per-repository branch, commit, pull request, review, CI, merge, and post-merge governance; pull request #17 was squash-merged as `ec35c57`, and this follow-up restores the squash body the merge dropped.
- [IMP-0100 — FlowGraph workflow integration](docs/implementation-plan/0100-flowgraph-workflow-integration.md): COMPLETED: add project-local FlowGraph workflows for delivery, review, audit, quality, and release validation; register the `.flowgraph/` root entry in the validator, tests, hygiene docs, and `AGENTS.md`; ignore runtime state; validated by FlowGraph native validation and `pnpm quality`.
- [IMP-0101 — FlowGraph workflow validation gate](docs/implementation-plan/0101-flowgraph-workflow-validation-gate.md): COMPLETED: validate `.flowgraph` definitions in `pnpm lint` through the official FlowGraph standalone CLI from the pinned `@alvarolorentedev/opencode-flowgraph@2.0.1` development dependency, with fifteen validator tests; `pnpm quality` passes with 668 tests.

### Changed

- [IMP-0099 — Scripts organization and naming](docs/implementation-plan/0099-scripts-organization-and-naming.md): In progress: reorganize the flat `frontend/scripts` directory into responsibility subdirectories with action-oriented kebab-case names and migrate every reference without changing behaviour.

### Changed

- [IMP-0097 — Canonical lint consolidation](docs/implementation-plan/0097-canonical-lint-consolidation.md): In progress: run every static validation—governance, ESLint, Stylelint, agents/skills, design, architecture, duplicates, and dead code—inside `pnpm lint`, with `pnpm quality` remaining authoritative without duplicates.

### Changed

- [IMP-0095 — GitHub Actions modernization](docs/implementation-plan/0095-github-actions-modernization.md): In progress: upgrade workflow actions to Node 24-ready majors pinned to commit SHAs with version comments, add timeouts, concurrency, and job-level permissions, and assert the workflow policy in the quality-integrity suite.

### Changed

- [IMP-0094 — Automated dependency update governance](docs/implementation-plan/0094-automated-dependency-update-governance.md): In progress: add weekly grouped Dependabot updates with Conventional subjects and accept only the narrow automated dependency commit shape over frontend dependency metadata.

### Changed

- [IMP-0093 — GitHub squash merge and commit traceability](docs/implementation-plan/0093-github-squash-merge-traceability.md): COMPLETED: squash commits use the pull request title and body, pull request messages are validated before merge, GitHub multi-commit squash sections, both generated GitHub footer layouts, and several implementation references are supported, and every reference must exist, be changed by the same commit, and publish an Unreleased changelog entry.

### Changed

- [IMP-0092 — Atomic commit recovery and final readiness verification](docs/implementation-plan/0092-atomic-commit-recovery-and-final-readiness.md): COMPLETED: verified and repointed the canonical remote, published the initial `main` baseline from the existing history, created the authorized one-time consolidated Conventional Commit for the accumulated work with full quality evidence (105 web test files, 635 tests), and pushed both branches with upstream tracking while preserving the atomic commit policy for future implementations.

### Added

- [IMP-0091 — Complete product implementation master plan](docs/implementation-plan/0091-complete-product-master-plan.md): COMPLETED planning deliverable (not completed product functionality) — comprehensive audit of NexSignVault and Nex UI, official-market research, 24-domain/155-capability inventory/status classification, target architecture, API/mock/Nex UI/security/event-sourcing requirements, dependency-aware phases, traceability matrix, risks and decisions requiring confirmation; planning validation recorded with a pre-existing formatting blocker on unrelated docs.

### Changed

- [IMP-0090 — Professional settings page redesign](docs/implementation-plan/0090-professional-settings-page-redesign.md): In progress: redesign `/settings` with aligned appearance/language/timezone rows, a labelled Light/Dark/System theme selector, compact associated live timezone preview, mobile stacking, and permanent settings-composition design governance.

### Changed

- [IMP-0089 — Standardized quality commands](docs/implementation-plan/0089-standardized-quality-commands.md): In progress: standardize canonical and affected lint/test/quality commands, route affected commands through the shared validation implementation, update hooks and docs, and preserve comprehensive quality gates.

### Added

- [IMP-0088 — Affected module validation](docs/implementation-plan/0088-affected-module-validation.md): In progress: add graph-backed affected-module validation using Git changes, workspace dependency consumers, Vitest related tests, affected lint/style/type/architecture checks, and comprehensive fallback for unsafe or uncertain changes.

### Changed

- [IMP-0087 — Incremental validation and cache optimization](docs/implementation-plan/0087-incremental-validation-and-cache-optimization.md): In progress: add cache-invalidation-safe incremental validation commands and repeated-build optimization while preserving full pnpm quality and all coverage thresholds.

### Added

- [IMP-0086 — Mandatory implementation quality gates](docs/implementation-plan/0086-mandatory-implementation-quality-gates.md): In progress: establish the mandatory twelve-step implementation-quality workflow across root/frontend instructions, skills, template, hooks, and governance validation while preserving existing thresholds and validators.

### Changed

- [IMP-0085 — Global timezone management and UTC architecture](docs/implementation-plan/0085-global-timezone-management-and-utc-architecture.md): In progress: establish permanent UTC-Z absolute timestamp, explicit IANA local-presentation and unshifted date-only policy across contracts, schemas, AGENTS, architecture/engineering, backend/mock requirements and skills; add AST-based ESLint enforcement with positive/negative RuleTester fixtures and canonical lint activation, alongside the existing user-scoped timezone preference work. Static-analysis limits and approved timezone/serialization boundaries are documented; current tests and gates remain pending.

- [IMP-0084 — Language preference select control](docs/implementation-plan/0084-settings-language-select-control.md): COMPLETED: the `/settings` language preference now uses one labelled Nex UI Select combobox (English, Português (Brasil)) preserving HTTP-first persistence, pending status/loading feedback, duplicate-action blocking and recoverable error association; focused tests, full `pnpm quality` (web 96 files/585 tests) and dark/light desktop/mobile visual inspection pass.

- [IMP-0083 — Atomic commit recovery and final readiness](docs/implementation-plan/0083-atomic-commit-recovery-and-final-readiness.md): In progress: inventoried every staged, unstaged and untracked NexSignVault change, mapped all 682 expanded paths (694 pathnames including rename sources) to 21 proposed atomic commits with exact files, staging commands, messages and trailers, verified canonical `pnpm quality`, and documented runtime, empty-remote and merge-baseline blockers.

- [IMP-0082 — Build warning remediation](docs/implementation-plan/0082-build-warning-remediation.md): COMPLETED: classified all remaining production warnings: only two harmless upstream Zod 4.6.7 comment-position Rollup annotations remain (latest npm version, comment-only, no runtime/security/tree-shaking impact); chunk and TypeScript warnings are gone; clean lockfile install, lint, tests and quality pass without suppression.

- [IMP-0081 — JavaScript bundle performance optimization](docs/implementation-plan/0081-javascript-bundle-performance-optimization.md): COMPLETED: added lazy route/modal loading and contextual fallbacks plus justified vendor chunking; initial JS reduced from 700.79 kB/217.26 kB gzip to approximately 599 kB/~187 kB gzip, PDF stays dynamic, chunk advisory is gone, and pnpm quality passes.

- [IMP-0080 — Complete visual readiness validation](docs/implementation-plan/0080-complete-visual-readiness-validation.md): In progress: execute visual/accessibility/responsive/motion skills, inspect every product page across 320–1920px light/dark with the running mock-backed app, correct confirmed visual defects, strengthen enforcement/tests, capture evidence and run quality gates.

- [IMP-0079 — Historical implementation plan reconciliation](docs/implementation-plan/0079-historical-implementation-plan-reconciliation.md): COMPLETED: Completed reconciliation audit of all NexSignVault IN_PROGRESS records with matrix, status corrections and validation evidence.

- [IMP-0078 — Git repository state recovery](docs/implementation-plan/0078-git-repository-state-recovery.md): Blocked recovery audit: canonical NexGlobalOrg/NexSignVault remote is empty (no main/refs), local history exists only on feat/complete-product-experience; no artificial main was created and existing work was preserved; manual baseline recovery commands documented.

- [IMP-0077 — Advanced modular settings page](docs/implementation-plan/0077-advanced-modular-settings-page.md): COMPLETED: Modular /settings page, language/theme sections, profile shortcut, tests and mobile visual check pass; pnpm quality passes.

- [IMP-0076 — Final comprehensive readiness validation](docs/implementation-plan/0076-final-comprehensive-readiness-validation.md): Completed final audit: fixed lint/format/coverage blockers, added regression tests and production mock-isolation validator, and re-ran `pnpm quality` to exit 0; all package/web tests pass, web coverage is 93.58% statements / 85.04% branches, production and demo builds pass, and production assets exclude mock implementation markers; atomic Git commits remain for human execution due runtime policy; the shared Nex UI Button-page responsive overflow was corrected and verified under Nex UI IMP-0080.

- [IMP-0075 — Unit test quality and coverage audit](docs/implementation-plan/0075-unit-test-quality-and-coverage-audit.md): IN_PROGRESS: Coverage thresholds and new tests pass, but the full weak/duplicate/over-mocked/rule-validator audit record is incomplete.

- [IMP-0074 — Functional completeness and mock backend audit](docs/implementation-plan/0074-functional-completeness-and-mock-backend-audit.md): IN_PROGRESS: Mock backend endpoints and quality pass, but confirmed gaps remain: envelope send/cancel UI and API-derived detail metadata are not implemented.

- [IMP-0073 — Asynchronous feedback and motion audit](docs/implementation-plan/0073-async-feedback-and-motion-audit.md): IN_PROGRESS: Async/skeleton/motion checks are partially verified and quality passes, but complete operation/transition evidence and remaining fixes are open.

- [IMP-0072 — Responsive layout audit](docs/implementation-plan/0072-responsive-layout-audit.md): IN_PROGRESS: Some smoke checks pass without page overflow, but full page/viewport matrix and remaining responsive fixes are open.

- [IMP-0071 — Visual identity and UI/UX quality audit](docs/implementation-plan/0071-visual-identity-and-ui-ux-quality-audit.md): IN_PROGRESS: Settings page visual check passed on mobile and design gates pass, but the every-page running-app visual audit and remaining corrections are open.

- [IMP-0070 — Reusable component ownership audit](docs/implementation-plan/0070-reusable-component-ownership-audit.md): IN_PROGRESS: Reusable NSV component/hook candidates were not yet classified and resolved in a completed matrix.

- [IMP-0069 — Source code documentation enforcement](docs/implementation-plan/0069-source-code-documentation-enforcement.md): COMPLETED: Documentation rules, source-comment checks, skills/docs and rule tests are active; current pnpm quality passes.

- [IMP-0068 — Architecture and structural audit](docs/implementation-plan/0068-architecture-and-structural-audit.md): IN_PROGRESS: Dependency-cruiser and architecture gates pass, but the complete architecture audit dimensions and confirmed-rule coverage record are not finalized.

- [IMP-0067 — Automated engineering standards enforcement](docs/implementation-plan/0067-automated-engineering-standards-enforcement.md): IN_PROGRESS: Lint/custom rules/validators pass, but the formal requirement-to-enforcement matrix and non-automatable exceptions record remain incomplete.

- [IMP-0066 — Skills ecosystem audit and improvement](docs/implementation-plan/0066-skills-ecosystem-audit-and-improvement.md): IN_PROGRESS: Skill catalog and validation pass, but the full skill-by-skill audit matrix with recorded evidence remains incomplete.

- [IMP-0065 — Professional README and visual documentation redesign](docs/implementation-plan/0065-professional-readme-and-visual-documentation-redesign.md): Completed local redesign: expanded fresh light/dark desktop/mobile screenshots for dashboard, envelopes, envelope detail/creation, documents/upload, templates and contacts; documentation validator and focused tests pass; pre-existing formatting/full-quality blockers documented.

- [IMP-0064 — Publish under NexGlobalOrg and consume the published Nex UI package](docs/implementation-plan/0064-publish-under-nexglobalorg-and-nex-ui-consumption.md): Blocked: verified empty remote, repository history/remotes, package dependency and vendor tarball state, token scopes, and public-disclosure audit; repository publication and consumer package migration remain pending.

- [IMP-0063 — Professional NexSignVault branding and README redesign](docs/implementation-plan/0063-professional-branding-and-readme-redesign.md): Completed local implementation: canonical NexSignVault icon/logo assets adopted across favicon, prebootstrap, splash, sidebar, README and docs; README and screenshots redesigned; documentation validator and focused tests pass; pre-existing quality blockers documented.

- [IMP-0062 — Documentation and AI governance consolidation](docs/implementation-plan/0062-documentation-and-ai-governance-consolidation.md): Completed: consolidated duplicated AGENTS guidance into canonical references, fixed stale documentation links exposed by the documentation validator, and preserved instruction/design/documentation gates.

- [IMP-0061 — Quality pipeline execution graph consolidation](docs/implementation-plan/0061-quality-pipeline-execution-graph.md): Completed: removed duplicate semantic-color and quality-integrity pre-runs from `quality`; the root coverage suite keeps those tests enforced. Focused tests and governance passed; full quality remains blocked by pre-existing mock-backend build errors.

- [IMP-0060 — Feature ownership and architectural module boundaries](docs/implementation-plan/0060-feature-ownership-and-module-boundaries.md): Planned: move remaining feature hooks, query keys, status UI, dashboard attention, notification presentation, and feature-specific formatting into owning modules; move generic Problem Details validation out of envelopes; strengthen dependency-cruiser and custom ESLint boundary rules; preserve query invalidation, loading states, URL controls, MSW behavior, and Nex UI boundaries.

- [IMP-0059 — Repository hygiene and generated artifact consolidation](docs/implementation-plan/0059-repository-hygiene-and-artifact-consolidation.md): Planned: define artifact retention, fix nested Graphify/temporary/credential ignore rules, remove locally tracked generated caches and temporary screenshot without history rewrite, add safe cleanup docs/AGENTS guidance and quality-integrity validation/tests.

- [IMP-0058 — Nex organization branding and repository presentation standards](docs/implementation-plan/0058-nex-organization-branding.md): Blocked: audited organization state, repository ownership/remote, existing NexSignVault brand assets, and central `.github`/branding prerequisites; no presentation or asset changes made because `nex` is still a user account and visual identity is unapproved.

- [IMP-0057 — Post-migration nex organization audit](docs/implementation-plan/0057-post-migration-nex-organization-audit.md): Blocked: audited organization/account state, local remote, package probes, and repository/workflow state; no transferred organization or migration exists, so no migration corrections or post-migration validation could be performed.

- [IMP-0056 — Consume the nex organization-scoped Nex UI package](docs/implementation-plan/0056-nex-organization-package-consumption.md): Blocked: audited legacy vendor dependency, import/subpath references, registry/auth configuration, validators, docs, and package availability; migration to `@nex/nex-ui` cannot proceed until the organization, repository ownership, and exact published package exist.

- [IMP-0055 — Repository references migration to the nex organization](docs/implementation-plan/0055-repository-references-nex-organization.md): Blocked: audited active owner references, local remote, README/docs cross-links, validation constants, AGENTS/skills, package metadata, and submodules; references cannot be updated until the `nex` organization exists and repository transfer is verified, while historical records and personal attribution remain preserved.

- [IMP-0054 — Package release consumption governance and dependency hygiene](docs/implementation-plan/0054-package-release-consumption-governance.md): Planned: add a dedicated frontend consumption skill, update AGENTS and skill indexes with permanent package-release consumer rules, and add unit-tested Nex UI dependency/vendor/credential hygiene validation while preserving the frozen legacy baseline and existing quality gates.

- [IMP-0053 — Automated Nex UI dependency updates in NexSignVault](docs/implementation-plan/0053-automated-nex-ui-dependency-updates.md): Blocked: audited the vendor dependency, GitHub Packages availability, frontend governance, CI workflow, and remote repository automation surface; automated dependency update configuration and lifecycle documentation cannot be verified until an official Nex UI package is published and the canonical dependency migration is unblocked.

- [IMP-0052 — Adopt published GitHub Packages Nex UI dependency](docs/implementation-plan/0052-published-github-packages-nex-ui-dependency.md): Blocked: audited the NexSignVault vendor tarball dependency, canonical package name, registry/auth configuration, imports, workflows, and documentation; migration cannot proceed until Nex UI publishes a verified `@gabrielalmeidaflores/nex-ui` version to GitHub Packages, so no dependency or source changes were applied.

- [IMP-0051 — Mandatory asynchronous loading-state standard](docs/implementation-plan/0051-mandatory-async-loading-state-standard.md): Planned: define the frontend-wide mandatory loading-state rules; fix document revalidation/retry, search pending, dashboard refresh/error states, and profile session retry feedback; add an automated source rule against timer-simulated async delays; and update skills, AGENTS, docs, and focused tests.

- [IMP-0050 — Configurable realistic mock transport and API-boundary audit](docs/implementation-plan/0050-configurable-realistic-mock-transport.md): Planned: centralize mock latency and failure simulation across every MSW endpoint; support deterministic success, validation, server-error, and network-failure scenarios with persisted mutations; add a complete in-memory test backend; and audit frontend operations for API-bypass or timer-simulated request behavior.

- [IMP-0049 — Mandatory server-state revalidation policy](docs/implementation-plan/0049-mandatory-server-state-revalidation.md): Planned: centralize server query keys and mutation-to-resource invalidation/refetch policy; migrate contacts/templates to shared React Query caching; apply revalidation to every mutation including envelope, document, contact, template, and session operations; preserve active list controls, independent mutation/refetch errors, loading states, and add unit tests, docs, AGENTS, and skill guidance.

- [IMP-0047 — Shared README and repository documentation standards](docs/implementation-plan/0047-shared-readme-documentation-standards.md): Planned: establish the canonical README/documentation standard, standardize hero/badges/navigation and screenshot assets/dimensions/naming, add local Markdown/asset/screenshot validation in docs:check and root checks, fix internal broken links, update documentation-related skills/AGENTS instructions, and remove obsolete screenshots.

- [IMP-0046 — Root README product and self-hosting presentation](docs/implementation-plan/0046-root-readme-product-presentation.md): Planned: redesign the root README with current product positioning, refreshed application screenshots, verified implemented and planned capabilities, architecture, configuration, self-hosting requirements, and canonical documentation links; align directly linked frontend README facts.

### Added

- [IMP-0033 — Refine application visual design quality](docs/implementation-plan/0033-refine-visual-design-quality.md): Planned: normalize typography, spacing, and composition tokens; refine dashboard and envelope listing composition; compact upload; and tokenize modal and overlay styling.

- [IMP-0032 — Fix skeleton-to-content layout consistency](docs/implementation-plan/0032-skeleton-content-layout-consistency.md): Planned: align loading skeletons with loaded containers, table columns and row heights, toolbar counters, pagination placement, dashboard row anatomy, preview navigation, and sidebar identity rhythm.

- [IMP-0031 — User-facing metadata formatting](docs/implementation-plan/0031-user-facing-metadata-formatting.md): Planned: centralize presentation formatters and correct file-size, file-type, date/time, pagination-summary, pluralization, and identifier display metadata.

- [IMP-0030 — Standardize listing toolbar composition](docs/implementation-plan/0030-standardize-listing-toolbar-composition.md): Planned: introduce a shared listing toolbar composition and align search, filter, sort, and result-count controls across document, contact, template, and envelope listings.

- [IMP-0029 — Business entity listing composition](docs/implementation-plan/0029-business-entity-listing-composition.md): Planned: replace low-density document, contact and template cards and rows with scannable DataTable compositions.

- [IMP-0028 — Dedicated entity editing dialogs](docs/implementation-plan/0028-dedicated-entity-editing-dialogs.md): Planned: replace inline contact, template and document editing with dedicated Nex UI edit dialogs.

- [IMP-0027 — Entity listing action menus](docs/implementation-plan/0027-entity-listing-action-menus.md): Planned: move secondary contact, template and document actions into a shared three-dot contextual menu.

- [IMP-0026 — Dialog composition adoption](docs/implementation-plan/0026-dialog-composition-adoption.md): Planned: move NexSignVault dialog actions into the shared Dialog footer and adopt the refined local Nex UI artifact.

- [IMP-0025 — Template description text area](docs/implementation-plan/0025-template-description-text-area.md): Planned: use the public Nex UI TextArea for template descriptions and adopt the verified local package artifact.

- [IMP-0024 — Design quality requirements and visual self-review](docs/implementation-plan/0024-design-quality-requirements-and-visual-self-review.md): Planned: consolidate canonical SaaS composition requirements and require a recorded visual self-review before UI completion.

- Started URL-based navigation and reload recovery under IMP-0023; deep-link
  verification and unimplemented authentication-dependent destinations remain open.
- Persisted envelope-list pagination, page size, ordering and status filters in
  the URL without exposing search text; browser history restores those controls.
- Persisted document pagination, size and ordering, plus contact and template
  status filters, in shareable URLs while keeping search text transient.
- Started a shared splash and bootstrap recovery implementation under IMP-0023;
  browser validation and the wider loading-state audit remain open.
- Added a localized, theme-aware entry fallback with retry when the application
  bundle fails or stalls, and guarded document rename against duplicate submits.
- Started the shared-table responsiveness audit and consumer migration under
  IMP-0023; responsive browser verification remains outstanding.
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
- Added localized, record-scoped pending feedback and synchronous duplicate
  submission guards for contact/template creation, editing and lifecycle
  actions; profile language updates expose pending and recoverable error states.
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

- [IMP-0048 — Centralized initialization coordinator and observable splash](docs/implementation-plan/0048-staged-splash-initialization-progress.md): Planned: add a presentation-independent initialization coordinator with observable operation states, dependency/parallel scheduling, real task-completion progress (0% to 100%), localized stage messages, timeout/abort/retry recovery, session/workspace integration and query-cache seeding, single observable splash surface, and unit/browser validation for normal, slow/mock-latency, and failed startup.

- [IMP-0035 — Standardize table pagination footer padding and spacing in NexSignVault](docs/implementation-plan/0035-pagination-footer-spacing.md): COMPLETED: Pagination footer ownership and placeholder tests pass; the prior repository-wide blocker was resolved and current pnpm quality passes.

- [IMP-0034 — Enforce consistent table column alignment in NexSignVault](docs/implementation-plan/0034-table-column-alignment.md): Planned: adopt one authoritative DataTable column alignment shared by headers, cells, composite content, sortable controls, and loading skeletons across NexSignVault tables.

- Corrected formatting in the visual-quality skill catalog and activation
  matrix.
- Breadcrumbs use available top-bar space instead of fixed width caps.
- The document library now uses the shared responsive page container used by
  the dashboard and other collections, restoring its shell spacing.
- [IMP-0023 — Complete product experience](docs/implementation-plan/0023-complete-product-experience.md): IN_PROGRESS: Settings page was completed, but the broad product experience remains incomplete: envelope send/cancel UI and other documented workflows are still open.

- [IMP-0022 — Remove document mock awareness](docs/implementation-plan/0022-remove-document-mock-awareness.md): COMPLETED: No mock-mode prop/notice remains in document presentation or locale resources; current quality passes.

- [IMP-0021 — Directory name migration](docs/implementation-plan/0021-directory-name-migration.md): BLOCKED: Current checkout directory remains lowercase nex-sign-vault; renaming the workspace directory requires an external filesystem/workspace action.

- [IMP-0020 — Mobile-responsive header and layout](docs/implementation-plan/0020-mobile-responsive-header-and-layout.md): IN_PROGRESS: Mobile smoke checks at 390/768px show no page overflow, but full 320–1920px matrix and remaining manual viewport evidence are open.

- [IMP-0013 — Workspace-wide dashboard attention](docs/implementation-plan/0013-dashboard-workspace-attention.md): Replaced page-limited attention results with an independent workspace-scoped collection query and server total. The complete frontend quality pipeline passed, including 344 application unit tests and all coverage gates.

- [IMP-0012 — Dashboard metric filter navigation](docs/implementation-plan/0012-dashboard-metric-filter-navigation.md): Dashboard metrics select their corresponding server-side envelope filters after navigation. The complete frontend quality pipeline passed, including 340 application unit tests and all coverage gates.

- [IMP-0011 — Contextual loading and layout stability](docs/implementation-plan/0011-contextual-loading-and-layout-stability.md): IN_PROGRESS: Core loading/layout fixes and tests are present and quality passes; complete manual visual/motion matrix remains open.

### Added

- [IMP-0019 — Document PDF preview](docs/implementation-plan/0019-document-pdf-preview.md): COMPLETED: Preview bytes, page navigation, close/cancel, parse/render error and cancellation behavior are unit tested; current quality passes.

- [IMP-0018 — Document size filter](docs/implementation-plan/0018-document-size-filter.md): COMPLETED: Size-range boundaries, clearing, empty-state behavior and workspace isolation are covered by focused tests; current quality passes.

- [IMP-0017 — Document metadata presentation](docs/implementation-plan/0017-document-metadata.md): COMPLETED: Document type, byte count and creation timestamp presentation are covered by focused tests and current [qual]ity passes.

- [IMP-0016 — Workspace document duplication](docs/implementation-plan/0016-document-duplication.md): COMPLETED: Duplicate persistence, byte preservation, inaccessible-source failure and distinct accessible identifiers are unit tested; current quality passes.

- [IMP-0015 — Workspace document renaming](docs/implementation-plan/0015-document-renaming.md): COMPLETED: Rename persistence, byte preservation, workspace scope and error cases are covered by focused tests; current quality passes.

- [IMP-0014 — Document library foundation](docs/implementation-plan/0014-document-library-foundation.md): COMPLETED: Document upload/list/download/validation/scope acceptance verified by focused tests; current pnpm quality passes.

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

- [IMP-0045 — Async paginated contact selector integration](docs/implementation-plan/0045-async-paginated-contact-selector.md): Planned: add shared pagination contracts and paginated searchable contact API/MSW support, integrate Nex UI AsyncSelect into the envelope recipient contact picker with server search/pagination/state handling and selected-value preservation, and require async paginated selectors in skills.

- [IMP-0044 — Fix component internal padding and spacing consistency](docs/implementation-plan/0044-component-padding-consistency.md): Planned: correct profile/workspace switcher and attention/activity row padding and long-text truncation with semantic tokens, refresh Nex UI shared padding defaults, add regression tests, and require proactive spacing-defect review in the visual skill.

- [IMP-0043 — Mandatory visual quality gate for NexSignVault UI completion](docs/implementation-plan/0043-mandatory-visual-quality-gate.md): Completed: made rendered visual inspection mandatory in the visual-quality skill, AGENTS, UX governance and checker across typography, spacing, alignment, proportions, hierarchy, color, responsiveness, states and themes, with before-and-after screenshots when available, approved Storybook comparison, explicit visually unverified reporting, and unit-tested evidence phrase enforcement.

- [IMP-0042 — Strengthen automated design-system enforcement](docs/implementation-plan/0042-automated-design-system-enforcement.md): Planned: add ESLint rules for inline style/color overrides and unsupported Nex UI variants, expand external UI/icon/styling import blocking, tighten Stylelint for offset spacing/important/token overrides, and document automatic versus visual enforcement.

- [IMP-0041 — Adopt refined file upload experience in NexSignVault](docs/implementation-plan/0041-file-upload-experience-adoption.md): Planned: refresh the Nex UI artifact and render queued document uploads as structured shared FileUpload items with localized size, status, progress, removal and error states while preserving upload behavior.

- [IMP-0040 — Adopt restrained decorative styling in NexSignVault via shared vendor refresh](docs/implementation-plan/0040-vendor-decorative-adoption.md): Completed: refreshed Nex UI vendor artifact to inherit restrained radii/borders/elevation, confirmed app CSS stays border-only with semantic status colors and overlay-only shadows, and documented decorative restraint rules.

- [IMP-0039 — Balanced density and whitespace in NexSignVault layouts](docs/implementation-plan/0039-density-whitespace-balance.md): Completed: compacted shell, page, toolbar, dashboard, table-row, modal, detail and empty-state spacing with existing tokens, preserved 44px targets and refreshed Nex UI compact defaults.

- [IMP-0038 — Typography hierarchy and label consistency in NexSignVault](docs/implementation-plan/0038-typography-hierarchy.md): Completed: converted decorative uppercase labels/table headers to sentence case, removed redundant page eyebrows, normalized typography weights/tracking/line-heights and metric scale, and added typography token/no-uppercase Stylelint enforcement.

- [IMP-0037 — Design skill effectiveness and mandatory UI consultation](docs/implementation-plan/0037-design-skill-effectiveness.md): Completed: removed subjective wording, made visual-quality skill consultation mandatory for any visible UI edit, added measurable acceptance criteria and a binary visual quality gate, and enforced key instruction phrases in design governance.

- [IMP-0036 — Eliminate generic AI aesthetics and standardize the Documents reference page](docs/implementation-plan/0036-ai-aesthetic-elimination.md): Planned: add measurable visual standards and AI anti-pattern rules, enforce token-only spacing/radius, refresh Nex UI defaults, and refine the Documents reference composition.

- [IMP-0010 — Consolidation and readiness audit](docs/implementation-plan/0010-consolidation-and-readiness-audit.md): SUPERSEDED: Superseded by IMP-0076 final comprehensive readiness validation, which re-executed the canonical quality gates and recorded current evidence.

- [IMP-0009 — Adopt visual stability fixes from Nex UI](docs/implementation-plan/0009-adopt-visual-stability-fixes-from-nex-ui.md): SUPERSEDED: Superseded by later Nex UI package-consumption migration and final readiness validation; current dependency baseline and quality gate are verified.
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
