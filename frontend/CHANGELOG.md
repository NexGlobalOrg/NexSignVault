# Changelog

All notable changes to the NexSignVault frontend are documented here. This
changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- [IMP-004 — Adopt vendor-neutral agent assets](docs/implementation-plan/004-adopt-vendor-neutral-agent-assets.md): AWAITING_DELIVERY: moved repository skills and agents from `.github/` to vendor-neutral `.agents/`, removed tracked `.vscode/` configuration, reconciled with current lowercase documentation and commit-range validation, updated OpenCode discovery, instructions, docs, validators and tests; replacement-head `make quality` passed (153 test files / 1,074 tests; coverage 92.9/85.34/94.57/93.5; build and mock isolation verified); original PR https://github.com/NexGlobalOrg/NexSignVault/pull/24 is superseded by replacement PR https://github.com/NexGlobalOrg/NexSignVault/pull/27; required CI and manual owner merge remain pending.
- [IMP-003 — Standardize documentation structure and remove historical documentation accumulation](docs/implementation-plan/003-documentation-structure-standardization.md): AWAITING_DELIVERY: removed date-based consolidation audit reports and misplaced audit-directory motion report after consolidating durable async/motion/identity/ESLint/source-doc/agent/workflow/quality knowledge and preserving unresolved findings; standardized documentation naming/links to lowercase kebab-case; updated skills/policies and regenerated `graphify-out`; extended existing documentation validator with positive/negative structure and implementation-record tests; replacement-head `pnpm quality` passed (153 test files / 1,073 tests; coverage 92.89/85.32/94.57/93.49; production build and mock-isolation verified). Original PR https://github.com/NexGlobalOrg/NexSignVault/pull/21 is superseded by replacement PR https://github.com/NexGlobalOrg/NexSignVault/pull/26; independent review, required CI and manual owner merge remain pending.

### Added

- [IMP-001 — Engineering baseline](docs/implementation-plan/001-engineering-baseline.md): AWAITING_DELIVERY: local engineering baseline complete — centralized FlowGraph/OpenCode ownership and repository artifact hygiene enforced; frontend lint, format, typecheck, build, `pnpm quality`, root `make quality` and `make contracts-check` passed; tests 153 files / 1,052 tests, web coverage 92.83/85.05/94.42/93.39; snapshot verified with 239 staged paths and no product-local `.flowgraph` or unwanted artifacts. Initial Git history and remote delivery remain pending owner action; no commit, PR or remote delivery is claimed. No prior implementation records or completion claims are retained in the active tree.

### Fixed

- [IMP-002 — Harden commit-range validation after history reset](docs/implementation-plan/002-harden-commit-range-validation-after-history-reset.md): AWAITING_DELIVERY: centralized commit-range resolution in the governance validator with root-commit, missing-base, rewritten-history, new-branch, push, pull-request, no-merge-base fail-closed, and squash-merge regression coverage; `quality.yml` simplified to raw event values, workflow contract assertions added, and skill/documentation guidance aligned; focused tests (2 files / 155 tests), `pnpm implementation:validate`, full `make quality` (153 files / 1,071 tests; build and mock isolation verified), `make repository-check` and Graphify refresh/check passed. Commits `217a805` and `533b952` are pushed on `fix/commit-range-validation-delivery`; PR https://github.com/NexGlobalOrg/NexSignVault/pull/22 is open; independent review and required CI for the final reviewed HEAD/base, owner-controlled manual merge and post-merge verification remain pending.
