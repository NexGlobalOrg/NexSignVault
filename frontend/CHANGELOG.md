# Changelog

All notable changes to the NexSignVault frontend are documented here. This
changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- [IMP-003 — Standardize documentation structure and remove historical documentation accumulation](docs/implementation-plan/003-documentation-structure-standardization.md): AWAITING_DELIVERY: removed date-based consolidation audit reports and misplaced audit-directory motion report after consolidating durable async/motion/identity/ESLint/source-doc/agent/workflow/quality knowledge and preserving unresolved findings; standardized documentation naming/links to lowercase kebab-case; updated skills/policies and regenerated `graphify-out`; extended existing documentation validator with positive/negative structure and implementation-record tests; local `pnpm quality` passed (105 test files / 682 tests; coverage 92.81/85.04/94.45/93.40; production build and mock-isolation verified). PR https://github.com/NexGlobalOrg/NexSignVault/pull/21 is open; independent review, final required CI and owner-controlled manual merge remain pending. Delivery-hook compatibility: fixture Git helpers scrub inherited `GIT_*` variables so real Husky hooks in linked worktrees cannot mutate parent repository metadata.

### Added

- [IMP-001 — Engineering baseline](docs/implementation-plan/001-engineering-baseline.md): AWAITING_DELIVERY: local engineering baseline complete — centralized FlowGraph/OpenCode ownership and repository artifact hygiene enforced; frontend lint, format, typecheck, build, `pnpm quality`, root `make quality` and `make contracts-check` passed; tests 153 files / 1,052 tests, web coverage 92.83/85.05/94.42/93.39; snapshot verified with 239 staged paths and no product-local `.flowgraph` or unwanted artifacts. Initial Git history and remote delivery remain pending owner action; no commit, PR or remote delivery is claimed. No prior implementation records or completion claims are retained in the active tree.
