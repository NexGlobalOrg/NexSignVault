# NexSignVault frontend

Portuguese-language product prototype for reviewing the NexSignVault workspace UI.

## Ownership and architecture

- This directory owns the only JavaScript/TypeScript workspace, its manifests,
  lockfile, dependencies, configuration, source, docs, skills, and generated
  application outputs.
- `../contracts/` contains canonical language-independent API sources.
  Generated TypeScript is maintained in `packages/contracts/`.
- `packages/mock-backend/` is development/demo-only and is not a production
  backend. No `../backend/` directory exists.
- The repository root contains shared governance and orchestration only.
  Run `pnpm quality:no-suppressions` to validate its physical allowlist,
  including ignored and hidden entries.

## Environment

Requirements: Node.js `>=24.18.0` and pnpm `12.18.0`.

Use `.env.example` as the documented, non-secret template. The Vite app reads
`VITE_API_MODE`, `VITE_API_BASE_URL`, `VITE_WORKSPACE_ID`, `VITE_APP_LOCALE`,
and mock-only latency settings from this application directory. The mock
worker defaults to a randomized 1,000–4,000 ms response delay; set
`VITE_MOCK_LATENCY_ENABLED=false` to disable it or adjust the inclusive
`VITE_MOCK_LATENCY_MIN_MS` and `VITE_MOCK_LATENCY_MAX_MS` bounds. Vite applies
mode-specific files over generic files, `.local` variants are local-only, and
process environment values take precedence. Local overrides belong in ignored
`.env.*.local` files; never put credentials or production secrets in `VITE_*`
variables.

Open the repository root as the VS Code workspace. Root `.vscode/settings.json`
selects this directory for ESLint and its installed TypeScript SDK; the install
`prepare` step builds the custom plugin before editor resolution.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

From the repository root, the equivalent commands are `make install` and
`make dev`. The root `Makefile` also exposes `lint`, `typecheck`, `test`,
`build`, `quality`, and `contracts-check`, with explicit `frontend-*` aliases.

## Validation and build

- `pnpm lint` builds the custom plugin and workspace dependencies, then runs
  the complete ESLint Flat Config over application, package, tooling, test,
  and configuration source.
- `pnpm typecheck` builds workspace dependencies and type-checks the app.
- `pnpm test` runs package and application unit tests.
- `pnpm build` creates the production frontend bundle.
- `pnpm quality` runs the complete gate, including tests, documentation,
  formatting, architecture, root ownership, and production build checks.
- `pnpm --filter @nexsignvault/contracts generate:check` validates generated
  contract types; `make contracts-check` also builds and tests that package.
- `pnpm test:coverage` runs unit tests for every workspace package and enforces
  90% statements, lines, and functions plus 85% branches. The standard quality
  target includes this gate; no browser automation suite is authorized.

## Nex UI distribution status

The frontend consumes `@nex-ui/react` through its public package exports. Its
current dependency is the versioned local tarball
`vendor/nex-ui-react-0.5.0.tgz`; the package version is an unpublished local
integration build, not an approved public distribution. Workspace installation
does not require a sibling checkout. For coordinated package work, build and
pack Nex UI independently, install the new version through this tarball, and
verify the frozen consumer lockfile. Do not import sibling source or replace
the public package API with an unrelated registry package. Public distribution
remains blocked pending an authorized release.

The header search is independent from the envelope-list filter. It searches
persisted envelope records within the selected workspace and offers the
application's real navigable pages; it does not index demonstration-only
document, template, or contact rows.

Frontend documentation and implementation workflows are scoped to `docs/` and
`.github/` in this workspace. Frontend-specific Copilot custom agents and
skills remain under `.github/`; repository-wide GitHub automation is at the
monorepo root.

## Prototype scope

The overview, envelope list, search, status filters, envelope details, notifications, and draft creation are interactive. Documents, templates, contacts, and automation use clearly labeled demonstration content; actions that are not implemented show a planned or simulated state.

All records are fictional and stored in browser IndexedDB, scoped by workspace. Reloading preserves local changes; clearing browser data resets the demo. The mock API is limited to development and demo modes. No production API, authentication, real electronic signature, document upload, or legally binding evidence is implemented.
