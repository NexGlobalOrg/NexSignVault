# Changelog

All notable changes to the NexSignVault frontend are documented here. This
changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- [IMP-003 — Adopt vendor-neutral agent assets](docs/implementation-plan/003-adopt-vendor-neutral-agent-assets.md): AWAITING_DELIVERY: moved repository skills and agents from `.github/` to vendor-neutral `.agents/`, removed `.vscode/`, updated OpenCode discovery, instructions, documentation, validators and tests; agent, skill, design, integrity, formatting, `make quality` and `make repository-check` passed in the isolated `chore/repository-skill-agent-ownership` worktree; PR https://github.com/NexGlobalOrg/NexSignVault/pull/24 is open; required CI and manual owner merge remain pending.

### Added

- [IMP-001 — Engineering baseline](docs/implementation-plan/001-engineering-baseline.md): AWAITING_DELIVERY: local engineering baseline complete — centralized FlowGraph/OpenCode ownership and repository artifact hygiene enforced; frontend lint, format, typecheck, build, `pnpm quality`, root `make quality` and `make contracts-check` passed; tests 153 files / 1,052 tests, web coverage 92.83/85.05/94.42/93.39; snapshot verified with 239 staged paths and no product-local `.flowgraph` or unwanted artifacts. Initial Git history and remote delivery remain pending owner action; no commit, PR or remote delivery is claimed. No prior implementation records or completion claims are retained in the active tree.
