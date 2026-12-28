# Contributing

## Before starting

Open an issue to discuss the scope before making a substantial change. Follow
the repository and frontend `AGENTS.md` instructions. Repository governance
belongs at the root: GitHub configuration, Git hooks, AI instructions and
skills, shared contribution and security documentation, the Makefile, and
language-independent API contracts under `contracts/`. Keep frontend-specific
source, packages (including the mock backend), dependencies, lockfiles,
scripts, lint rules, tests, documentation, changelog, implementation plans, and
build configuration inside `frontend/`. Do not create a `backend/` directory
unless backend implementation is requested; a future backend owns equivalent
backend-specific responsibilities.

## Changes and validation

- Use Conventional Commit messages, for example `fix: preserve envelope state`.
- Automated testing is unit-test-only across NexSignVault, Nex UI, and current
  or future packages. Add focused unit tests for changed behavior; do not add
  E2E, integration, browser automation, visual regression, or acceptance suites
  unless the user explicitly authorizes a policy change.
- Run `make repository-check` for shared root tooling changes and `make quality`
  or `make contracts-check` when relevant.
- Keep generated files, local environment values, credentials, and
  `node_modules` out of commits.
- Open a pull request against `main` and describe the behavior change and
  validation performed.

## License

This repository currently has no license. Public access does not grant
permission to reuse or redistribute its contents. Discuss contribution terms
with the repository owner before submitting substantial work.
