# NexSignVault

<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="./frontend/public/branding/nexsignvault-logo-horizontal-dark.svg"
  />
  <img
    src="./frontend/public/branding/nexsignvault-logo-horizontal-light.svg"
    alt="NexSignVault"
    width="174"
    height="32"
  />
</picture>

Modular document automation, electronic signature and secure document
management platform.

**Repository:** [github.com/GabrielAlmeidaFlores/nexsignvault](https://github.com/GabrielAlmeidaFlores/nexsignvault)

## Status

NexSignVault is a Portuguese-language product prototype, not a production
signing service. Its browser mock uses fictional records. No production API,
authentication, real electronic signature, document upload, or legally binding
evidence is implemented.

## Screenshots

| Light · desktop                                                                                                 | Dark · desktop                                                                                                |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| ![NexSignVault overview in the light desktop theme](./frontend/docs/screenshots/nexsignvault-light-desktop.png) | ![NexSignVault overview in the dark desktop theme](./frontend/docs/screenshots/nexsignvault-dark-desktop.png) |

| Light · mobile                                                                                                | Dark · mobile                                                                                               |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| ![NexSignVault overview in the light mobile theme](./frontend/docs/screenshots/nexsignvault-light-mobile.png) | ![NexSignVault overview in the dark mobile theme](./frontend/docs/screenshots/nexsignvault-dark-mobile.png) |

## Implemented prototype features

- Overview dashboard, envelope list, independent global search, local status
  filters, and envelope details. Global search queries persisted workspace
  envelopes and real navigable pages, not demonstration-only secondary rows.
- Browser notifications and draft creation through a simulated API.
- Fictional workspace and contact data, stored in IndexedDB and scoped by
  workspace.
- Portuguese (Brazil) and English interface, light and dark themes, and
  responsive layouts.

Reloading preserves local mock changes; clearing browser data resets the demo.
Document, template, contact, and automation actions that are not implemented
are labeled as simulated or planned.

## Planned, not implemented

- Production API and authentication.
- Real electronic or digital signatures and legally valid evidence.
- Document upload and production document storage.
- Production template, contact, and workflow automation services.
- A backend service.

## Architecture

- Root `.husky/`, `.serena/`, `.vscode/`, `.github/`, `.gitignore`,
  `AGENTS.md`, `README.md`, and `Makefile` govern repository-wide workflows.
- `frontend/` owns the React application and is the only pnpm workspace.
  Frontend manifests, dependencies, ESLint/TypeScript settings, builds, tests,
  docs, agents, and skills remain inside this boundary.
- `frontend/src/app/composition/` binds application ports to concrete
  adapters. Envelope presentation, validation, and HTTP adapters live within
  the envelope feature.
- `frontend/packages/mock-backend/` provides development-only mock behavior;
  it does not represent a production backend.
- Root `contracts/` contains the canonical OpenAPI specification and error
  catalog. Generated TypeScript is maintained in
  `frontend/packages/contracts/`.
- Serena indexes the repository root with TypeScript and Go language-server
  support; future Go source belongs under `backend/`. A Go language server must
  be installed before Serena can analyze Go files.
- Frontend documentation remains under `frontend/docs/`; Copilot customizations
  use `frontend/.github/`. No `backend/` directory exists.

## Technology

- React 18, TypeScript 5.9, and Vite 7.
- pnpm 12 workspace with internal contracts, validation, and mock packages.
- Vitest unit tests, ESLint with centralized NexSignVault rules, and
  dependency-cruiser architecture checks.
- Dexie-backed browser IndexedDB for mock persistence.

## Repository layout

```text
.
├── .github/                 # GitHub Actions and repository automation
├── .husky/                  # Repository-wide Git hooks
├── .gitignore               # Shared repository ignore policy
├── .serena/                 # Monorepo-wide TypeScript and Go analysis
├── .vscode/                 # Workspace settings, tasks, extensions, debugging
├── contracts/               # Canonical language-independent API contracts
├── graphify-out/            # Shared code graph and impact visualization
├── frontend/
│   ├── docs/                # Frontend documentation and audits
│   ├── packages/            # Contracts, validation, lint, and mock packages
│   ├── .github/             # Frontend Copilot agents and skills
│   └── src/                 # React application
├── AGENTS.md                # Repository-wide engineering instructions
├── CONTRIBUTING.md          # Contribution policy
├── SECURITY.md              # Vulnerability reporting policy
├── agents.config.json       # Registered instruction boundaries
├── Makefile                 # Repository-level quality and contract commands
└── README.md
```

The repository root owns global governance, Git hooks, editor and code-analysis
configuration, canonical contracts, the shared graph, and technology-neutral
orchestration. JavaScript manifests, lockfiles, dependencies, implementation,
and technology-specific configuration remain under `frontend/`; no root
`package.json` or `node_modules` is used. A `backend/` directory is not present
and must not be created empty. The `make quality` gate checks the physical root
contents, including hidden and Git-ignored entries.

## Local development

Requirements: Node.js `>=24.18.0` and pnpm `12.18.0`.

```sh
make install
make dev
```

Open the repository root in VS Code. Workspace settings resolve ESLint and
TypeScript from `frontend/`; recommended extensions, tasks, and launch
configuration are shared at the root.

Root Make targets include `install`, `dev`, `lint`, `typecheck`, `test`,
`build`, `quality`, `contracts-check`, and `repository-check`; matching
`frontend-*` targets are available when the scope should be explicit.
Installation uses the frozen frontend lockfile. Developers may also work
directly in the self-contained frontend workspace with
`cd frontend && pnpm <script>`. See the
[frontend README](./frontend/README.md) for application setup, environment,
testing, and build details.

### Nex UI dependency

Nex UI is maintained as an independent package. The current local workspace
pins a versioned package tarball at
`frontend/vendor/nex-ui-react-0.2.0.tgz`; it is not yet consumed from a public
package registry. The tarball declares the package private, so it blocks
authorized public distribution and cannot be replaced with a similarly named
unrelated registry package. No sibling checkout is required for the existing
frontend workspace, and Nex UI must remain independently maintained and
distributed.

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a change. Use
Conventional Commit messages, keep changes within the documented workspace
boundaries, and run the relevant quality checks. Public visibility does not
grant permission to reuse this source; see the licensing notice below.

## Security

Do not disclose vulnerabilities in public issues. Use the private vulnerability
reporting option in the repository's Security tab; see
[SECURITY.md](./SECURITY.md).

## License

No license is granted. All rights are reserved; public visibility does not
grant permission to copy, modify, redistribute, or commercially exploit this
source. Contact the repository owner to request permission.
