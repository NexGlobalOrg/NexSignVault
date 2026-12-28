# Changelog

All notable changes to the NexSignVault frontend are documented here. This
changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- [IMP-001 — Engineering baseline](docs/implementation-plan/001-engineering-baseline.md): AWAITING_DELIVERY: local engineering baseline complete — centralized FlowGraph/OpenCode ownership and repository artifact hygiene enforced; frontend lint, format, typecheck, build, `pnpm quality`, root `make quality` and `make contracts-check` passed; tests 153 files / 1,052 tests, web coverage 92.83/85.05/94.42/93.39; snapshot verified with 239 staged paths and no product-local `.flowgraph` or unwanted artifacts. Initial Git history and remote delivery remain pending owner action; no commit, PR or remote delivery is claimed. No prior implementation records or completion claims are retained in the active tree.

### Fixed

- [IMP-002 — Harden commit-range validation after history reset](docs/implementation-plan/002-harden-commit-range-validation-after-history-reset.md): AWAITING_DELIVERY: centralized commit-range resolution implemented in the governance validator with root-commit, missing-base, rewritten-history, new-branch, push, pull-request and squash-merge regression coverage; `quality.yml` simplified to raw event values, workflow contract assertions added, and skill/documentation guidance aligned; independent implementation review approved with no blocking findings; focused tests (2 files / 155 tests), `pnpm implementation:validate`, full `make quality` (153 files / 1,071 tests; build and mock isolation verified), `make repository-check` and Graphify refresh/check passed in `.worktrees/run_00my7rwq7a_0cdaae040619/nex-sign-vault`. Pending delivery actions: atomic commits, branch push, independent PR, PR review, required CI checks, owner-controlled manual merge and post-merge verification; no remote delivery is claimed.
