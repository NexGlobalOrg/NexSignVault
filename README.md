<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./frontend/public/branding/nexsignvault-logo-dark.svg" />
    <img src="./frontend/public/branding/nexsignvault-logo-light.svg" alt="NexSignVault" width="200" height="50" />
  </picture>

  <p><strong>Self-hosted document management and electronic signature platform.</strong><br />
  Organize workspace documents, reusable templates, and contacts, then create and track signature requests from one focused interface.</p>

  <p>
    <a href="https://github.com/NexGlobalOrg/NexSignVault/actions/workflows/quality.yml">
      <img src="https://github.com/NexGlobalOrg/NexSignVault/actions/workflows/quality.yml/badge.svg?branch=main" alt="Quality workflow status" />
    </a>
    <a href="https://github.com/NexGlobalOrg/NexSignVault/actions/workflows/codeql.yml">
      <img src="https://github.com/NexGlobalOrg/NexSignVault/actions/workflows/codeql.yml/badge.svg?branch=main" alt="CodeQL workflow status" />
    </a>
    <img src="https://img.shields.io/badge/status-prototype-635bdb?style=flat-square" alt="Status: prototype" />
    <img src="https://img.shields.io/badge/license-no%20license-71717a?style=flat-square" alt="License: no license" />
  </p>

  <p>
    <a href="#screenshots">Screenshots</a> ·
    <a href="#capabilities">Capabilities</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#local-development">Local development</a> ·
    <a href="#configuration">Configuration</a> ·
    <a href="#self-hosting">Self-hosting</a> ·
    <a href="#documentation">Documentation</a> ·
    <a href="#contributing">Contributing</a>
  </p>

  <p><sub>Current implementation: frontend prototype with a contract-defined HTTP API and a browser mock backend. A production backend, authentication, real electronic signatures, and legally valid evidence are not implemented.</sub></p>
</div>

## Product overview

NexSignVault is a self-hosted document management and electronic signature
platform. It brings document preparation, envelope tracking, reusable templates, and
workspace contacts into one focused interface before production signing
infrastructure is introduced.

This repository contains the web application only. The current implementation is
an interactive frontend prototype backed by a canonical HTTP contract and a
browser mock backend with fictional workspace data. Product workflows and page
composition belong to NexSignVault; generic controls, themes, and design tokens
come from the independently maintained Nex UI package.

## Screenshots

Captured from the running application with the seeded fictional workspace in the
standard desktop and mobile viewports.

| Light · desktop                                                                                                                                                                                                     | Dark · desktop                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![NexSignVault overview dashboard in the light desktop theme showing the branded sidebar, workspace metrics, recent envelopes, and recent activity](./frontend/docs/screenshots/readme/overview-light-desktop.webp) | ![NexSignVault overview dashboard in the dark desktop theme showing the branded sidebar, workspace metrics, recent envelopes, and recent activity](./frontend/docs/screenshots/readme/overview-dark-desktop.webp) |

| Light · mobile                                                                                                                                                                                     | Dark · mobile                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![NexSignVault overview in the light mobile theme showing the branded mobile header, greeting, primary action, and stacked metrics](./frontend/docs/screenshots/readme/overview-light-mobile.webp) | ![NexSignVault overview in the dark mobile theme showing the branded mobile header, greeting, primary action, and stacked metrics](./frontend/docs/screenshots/readme/overview-dark-mobile.webp) |

## Capabilities

### Implemented in the current prototype

| Area                 | Current implementation                                                                                                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview             | Workspace envelope metrics, recent envelopes, a workspace-wide attention list, and a recent-activity panel derived from envelope records. Metrics and attention entries navigate to filtered lists or envelope details.                                                                     |
| Envelopes            | Create draft requests with a document name and recipient email, optionally choosing an active workspace contact; server-backed search, status filters, sorting, pagination, and an envelope detail panel with recipient, status, demonstration activity, and a legal-validity disclaimer.   |
| Documents            | Workspace PDF library with picker or drag-and-drop upload (PDF, up to 10 MiB per file), queued multi-file submission with partial-failure retry and cancellation, search, file-size filter, sorting, pagination, rename, duplicate, PDF preview, original download, and confirmed deletion. |
| Templates            | Workspace-scoped create, list, search, status filter, edit, duplicate, publish, and archive operations. Published templates expose a "Use in envelope" action that opens the new-envelope dialog; template attachment is not implemented.                                                   |
| Contacts             | Workspace-scoped create, list, search, status filter, edit, duplicate, archive, and restore operations. Active contacts can be selected while creating an envelope, and the recipient email remains editable when lookup is unavailable.                                                    |
| Search and workspace | Session-backed workspace switching; global search across persisted workspace envelopes and the five navigable application pages; URL-backed list page, page size, ordering, and filter state.                                                                                               |
| Interface            | Portuguese (Brazil) and English locales, light/dark/system themes, responsive layouts, contextual loading skeletons, empty and recoverable error states, and keyboard-accessible dialogs and menus.                                                                                         |
| API and persistence  | Canonical OpenAPI and error contracts, shared runtime validation, and a development/demo MSW mock backend with workspace-scoped fictional records persisted in IndexedDB through Dexie.                                                                                                     |

Envelope send and cancel endpoints are defined in the API contract and implemented in the mock backend, but no send or cancel action is exposed in the current user interface. Document, template, and contact records are fictional; clearing browser storage resets the demo data.

### Planned and not implemented

- Production backend service, database, object storage, authentication, session lifecycle, and server-enforced workspace permissions. The current session response supplies demonstration identity and membership data; mock workspace scoping is not authorization and no login or authentication page exists.
- Real electronic signatures, a signing portal, document verification, and legally valid evidence. Envelope activity detail is demonstration content.
- Envelope-document attachment, document preparation and PDF fields, a rich document editor, and form building with conditional rules.
- Durable or secure document storage outside the browser, upload replacement, and document sharing.
- Template document content, variables, preview, and template-based envelope generation.
- Workflow automation, bulk sending, a persisted notification center, audit history, workspace branding and settings, webhooks, a developer portal, public forms, and integrations.
- Any self-hosted backend or production deployment package. This repository contains the frontend only; no `backend/` directory exists.

## Document and envelope management

The document library manages workspace-scoped PDF records in the browser. It
supports multi-file selection with per-file validation, upload queue feedback,
partial-failure retry, cancellation, search, file-size filtering, sorting,
pagination, rename, duplicate, PDF preview, original download, and confirmed
deletion. Records are fictional and stored in browser IndexedDB; uploads do not
reach durable production storage.

The envelope workspace lists requests by status with server-backed search,
filters, sorting, and pagination. Drafts can be created from a document name and
recipient email, with optional active-contact selection. Selecting an envelope
opens a detail panel with recipient, status, demonstration activity, and a
legal-validity disclaimer. Envelope status transitions and integrity behavior
remain contract and future backend responsibilities.

| Envelope management · light                                                                                                                                                                      | Envelope management · dark                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![NexSignVault envelope management in the light desktop theme showing workspace filters, status chips, and envelope table rows](./frontend/docs/screenshots/readme/envelopes-light-desktop.webp) | ![NexSignVault envelope management in the dark desktop theme showing workspace filters, status chips, and envelope table rows](./frontend/docs/screenshots/readme/envelopes-dark-desktop.webp) |

| Envelope detail · light                                                                                                                                                                                                  | Envelope detail · dark                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![NexSignVault envelope detail panel in the light desktop theme showing recipient, status, demonstration activity, and legal-validity disclaimer](./frontend/docs/screenshots/readme/envelope-detail-light-desktop.webp) | ![NexSignVault envelope detail panel in the dark desktop theme showing recipient, status, demonstration activity, and legal-validity disclaimer](./frontend/docs/screenshots/readme/envelope-detail-dark-desktop.webp) |

| New envelope dialog · light                                                                                                                                                                                           | New envelope dialog · dark                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![NexSignVault new envelope creation dialog in the light desktop theme showing document name, recipient email, and contact selection fields](./frontend/docs/screenshots/readme/envelope-creation-light-desktop.webp) | ![NexSignVault new envelope creation dialog in the dark desktop theme showing document name, recipient email, and contact selection fields](./frontend/docs/screenshots/readme/envelope-creation-dark-desktop.webp) |

| Document library · light                                                                                                                                                                           | Document library · dark                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![NexSignVault document library in the light desktop theme showing the upload area, file filters, and uploaded fictional PDF row](./frontend/docs/screenshots/readme/documents-light-desktop.webp) | ![NexSignVault document library in the dark desktop theme showing the upload area, file filters, and uploaded fictional PDF row](./frontend/docs/screenshots/readme/documents-dark-desktop.webp) |

| Document upload queue · light                                                                                                                                                          | Document upload queue · dark                                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![NexSignVault document upload queue in the light desktop theme showing the queued demo PDF and upload actions](./frontend/docs/screenshots/readme/document-upload-light-desktop.webp) | ![NexSignVault document upload queue in the dark desktop theme showing the queued demo PDF and upload actions](./frontend/docs/screenshots/readme/document-upload-dark-desktop.webp) |

## Signing workflows

The current prototype supports draft envelope creation, listing, filtering, and
inspection. The API contract defines pending, reserved, committed, and rejected
lifecycle semantics, and the mock backend implements send and cancel endpoints,
but the current interface does not expose send or cancel actions. There is no
signing portal, document preparation, field placement, recipient signing flow, or
legally valid evidence in this repository.

## Templates and contacts

Templates provide workspace-scoped create, list, search, status filtering, edit,
duplicate, publish, and archive operations. Published templates expose a "Use in
envelope" action that opens the new-envelope dialog; document attachment,
template variables, preview, and template-based envelope generation are not
implemented.

Contacts provide workspace-scoped create, list, search, status filtering, edit,
duplicate, archive, and restore operations. Active contacts can be chosen while
creating an envelope, and the recipient email remains editable when contact
lookup is unavailable. Contact, template, and envelope data are fictional.

| Template management · light                                                                                                                                                                                   | Template management · dark                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![NexSignVault template management in the light desktop theme showing search, status controls, creation action, and current workspace state](./frontend/docs/screenshots/readme/templates-light-desktop.webp) | ![NexSignVault template management in the dark desktop theme showing search, status controls, creation action, and current workspace state](./frontend/docs/screenshots/readme/templates-dark-desktop.webp) |

| Contact management · light                                                                                                                                                                              | Contact management · dark                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![NexSignVault contact management in the light desktop theme showing the searchable contact table, status pills, and workspace actions](./frontend/docs/screenshots/readme/contacts-light-desktop.webp) | ![NexSignVault contact management in the dark desktop theme showing the searchable contact table, status pills, and workspace actions](./frontend/docs/screenshots/readme/contacts-dark-desktop.webp) |

## Document integrity and auditability

The prototype stores fictional workspace records in browser IndexedDB through
the mock backend. It does not provide cryptographic verification, immutable
storage, durable retention, legal evidence, or a persisted audit history.
Envelope activity details are demonstration content. Production integrity and
auditability remain planned capabilities and must not be inferred from the
current prototype.

## Frontend experience

The application provides a persistent desktop sidebar, a responsive mobile
drawer, topbar breadcrumbs, theme switching, global search, workspace switching,
and URL-backed list state. Dialogs, popovers, menus, and forms are keyboard
accessible and use shared Nex UI primitives. Contextual loading skeletons,
empty states, and recoverable error states distinguish pending and settled
requests without fabricating completion. The interface is available in
Portuguese (Brazil) and English.

## Light and dark themes

The application supports light, dark, and system theme preferences through the
Nex UI theme provider. NexSignVault supplies its brand overrides for the purple
primary action accent and typography while ordinary content remains neutral.
Theme-aware brand assets resolve for the active theme, and documentation,
loading states, tables, dialogs, and screenshots maintain equivalent hierarchy
in both themes.

## Desktop and mobile responsiveness

Desktop layouts use the persistent sidebar and multi-column content. At narrower
widths the sidebar becomes a drawer, controls stack, page headers wrap, tables
scroll within their own bounded regions, and primary actions remain reachable
above the fold. Screenshots above cover the overview in light and dark themes at
desktop (`1440×1000`) and mobile (`390×844`) viewports.

## Architecture

The repository is a monorepo with a single React workspace under `frontend/` and
language-independent API sources under `contracts/`. The repository root owns
governance and orchestration (GitHub configuration, Git hooks, repository-owned
`.agents/` AI agents and skills, shared contribution and security documentation, the Makefile, and shared
contracts), while `frontend/` owns the application, its packages including the
mock backend, dependencies and lockfiles, scripts, lint rules, tests,
documentation, changelog, implementation plans, and build configuration. A future
`backend/` owns equivalent backend-specific responsibilities; no empty placeholder
exists. Application features keep presentation free of direct HTTP and
persistence code; features own application ports and presentation models, and
concrete adapters are bound only in `src/app/composition/`. The mock backend
implements the same HTTP contract as the future external service using MSW and
Dexie.

```text
.
├── .agents/                    # Repository-owned AI instructions, agents, and skills
├── contracts/                  # Canonical OpenAPI specification and error catalog
├── frontend/
│   ├── docs/                   # Architecture, UX, engineering, audits, screenshots
│   ├── packages/
│   │   ├── contracts/          # Generated contract types and contract checks
│   │   ├── validation/         # Shared runtime validation schemas
│   │   ├── mock-backend/       # MSW handlers and Dexie persistence
│   │   ├── eslint-plugin-nexsignvault/
│   │   ├── eslint-config/
│   │   └── typescript-config/
│   ├── public/branding/        # Theme-specific canonical SVG brand assets
│   └── src/
│       ├── app/                # Shell, navigation, composition, HTTP adapters
│       ├── modules/            # Dashboard, envelopes, documents, templates, contacts, search
│       ├── shared/             # Shared UI, hooks, formatting, navigation
│       ├── theme/              # NexSignVault brand overrides for Nex UI tokens
│       └── locales/            # English and Portuguese (Brazil) resources
├── graphify-out/               # Shared code graph and impact visualization
├── AGENTS.md                   # Repository-wide engineering instructions
├── CONTRIBUTING.md             # Contribution policy
├── Makefile                    # Root install, development, and quality commands
├── SECURITY.md                 # Vulnerability reporting policy
└── README.md
```

## Technology stack

| Layer                     | Current implementation                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------- |
| Application               | React 18.3, TypeScript 5.9, and Vite 7.3                                                                |
| Components                | Nex UI public exports; legacy vendor baseline frozen pending GitHub Packages migration                  |
| Data and forms            | TanStack Query 5, React Hook Form 7, and Zod 4                                                          |
| Documents and persistence | `pdfjs-dist` 6 for PDF preview; Dexie 4 over IndexedDB for mock persistence                             |
| API boundary              | MSW 3 mock backend and OpenAPI 3.1 canonical contracts                                                  |
| Tooling                   | pnpm 12.18 workspace, Node.js 24, Vitest 5, ESLint 9, Stylelint 18, dependency-cruiser, jscpd, and knip |

## Nex UI integration

[Nex UI](https://github.com/NexGlobalOrg/nex-ui) is a separate,
independently maintained React component package. NexSignVault consumes it only
through public component exports for generic controls, icons, themes, and tokens;
product workflows and page composition remain in this repository.

The current `@nex-ui/react` dependency and the single active
`frontend/vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz` artifact remain a
migration-blocked exception: Nex UI's repository package is
`@nexglobalorg/nex-ui@0.13.0`, but GitHub Packages currently has no published
`@nexglobalorg/nex-ui` or legacy `@gabrielalmeidaflores/nex-ui` version
(authenticated registry probes return 404). The 34 obsolete historical tarballs
were removed. The target contract is the canonical published
`@nexglobalorg/nex-ui` package pinned to an exact version from GitHub Packages
with authenticated access, as documented by the
[package release consumption skill](.agents/skills/repository-release-validation/SKILL.md);
do not add or refresh vendored tarballs or obsolete package names. Installing
and running NexSignVault must not require a sibling Nex UI checkout.

## Local development

Requirements: Node.js `>=24.18.0` and pnpm `12.18.0`.

From the repository root:

```sh
make install
make dev
```

`make install` installs with the frozen frontend lockfile. `make dev` starts the
Vite development server in mock API mode using `frontend/.env.development`
(Portuguese interface, `demo-workspace`, and 1–4 second simulated response
delay). Open the URL printed by Vite, normally `http://localhost:5173`.

The mock API seeds fictional workspace data and stores changes in browser
IndexedDB. Reloading preserves local changes; clearing the site's browser data
resets the demo.

You can also work directly in the frontend workspace:

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Root targets include `make lint`, `make typecheck`, `make test`, `make build`,
`make quality`, `make contracts-check`, and `make repository-check`, with matching
`frontend-*` targets when scope should be explicit. See
[frontend/README.md](./frontend/README.md) for application setup and scripts, and
[QUALITY_GATES.md](./frontend/docs/engineering/QUALITY_GATES.md) for the canonical
quality pipeline.

## Configuration

The Vite application reads environment variables from `frontend/`. Use
`frontend/.env.example` as the non-secret template and keep local overrides in
ignored `.env.*.local` files; process environment values take precedence.

| Variable                    | Accepted values                   | Purpose                                                                                                                                                       |
| --------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_MODE`             | `mock` or `http`                  | Selects the browser mock API or an external HTTP API. Development and demo files use `mock`.                                                                  |
| `VITE_API_BASE_URL`         | URL                               | Base URL for the HTTP API. Required in `http` mode.                                                                                                           |
| `VITE_WORKSPACE_ID`         | Non-empty string                  | Initial workspace request scope. Defaults to `demo-workspace` in mock mode; optional in `http` mode, where the session response selects the active workspace. |
| `VITE_APP_LOCALE`           | `pt-BR` or `en`                   | Default interface locale. Defaults to `pt-BR`.                                                                                                                |
| `VITE_MOCK_LATENCY_ENABLED` | `true` or `false`                 | Enables simulated mock response delay. Mock mode only; defaults to `true`.                                                                                    |
| `VITE_MOCK_LATENCY_MIN_MS`  | Non-negative integer milliseconds | Inclusive minimum mock delay. Defaults to `1000`; mock mode only.                                                                                             |
| `VITE_MOCK_LATENCY_MAX_MS`  | Non-negative integer milliseconds | Inclusive maximum mock delay, greater than or equal to the minimum. Defaults to `4000`; mock mode only.                                                       |

Do not put credentials or production secrets in `VITE_*` variables. The browser
mock starts only in development or an explicit demo build; production mode does
not start it.

## Mock backend architecture

The mock backend lives in `frontend/packages/mock-backend/` and implements the
canonical HTTP contract with MSW handlers, runtime validation, and Dexie
persistence in browser IndexedDB. It seeds fictional workspace, envelope,
document, template, contact, and session records scoped by workspace. Mutations
persist locally in the browser; clearing site data resets the demo. Randomized
latency is confined to validated mock-mode startup configuration; deterministic
unit handlers and production HTTP adapters do not wait. Mock workspace scoping
is demonstration behavior and not authentication, authorization, or a security
boundary.

## Self-hosting

This repository contains the frontend application and a development/demo mock
backend. It does not include a production backend, database, authentication
provider, object storage, or signing service.

- **Demo build.** Run `cd frontend && pnpm build:demo` to produce `frontend/dist/`
  in demo mode, where the browser mock backend starts and stores fictional data
  in IndexedDB. Serve `frontend/dist/` from a static host configured to return
  `/index.html` for the client-side routes `/dashboard`, `/envelopes`,
  `/documents`, `/templates`, and `/contacts`. Local `pnpm preview` includes this
  page fallback; deployment servers need equivalent rewrite configuration.
- **Connected build.** Run `cd frontend && pnpm build` for the production bundle.
  Set `VITE_API_MODE=http` and `VITE_API_BASE_URL` at build time, and serve the
  bundle alongside an HTTPS service that implements
  `contracts/openapi/envelopes.yaml`, including the `X-Workspace-Id` request
  scope. No such service is included in this repository.
- **Not provided.** Production authentication and authorization, durable or
  secure document storage, real electronic signatures or legal evidence, TLS
  termination, backups, monitoring, and compliance controls remain outside the
  current implementation. Browser IndexedDB persistence is demo-only and is not
  a security boundary.

## Testing and quality standards

Unit tests are the only authorized automated testing strategy across the
application, workspace packages, mock backend, and tooling; do not add browser
automation, visual-regression, screenshot comparison, or acceptance suites
without an explicit policy change. Run `make quality` or `pnpm quality` from
`frontend/` for the canonical pipeline: suppression and quality-integrity
checks, documentation and design governance, formatting, type-checking,
architecture rules, duplicate/dead-code checks, coverage-enforced unit tests,
and the production build. Report blockers honestly rather than weakening gates.
See [QUALITY_GATES.md](./frontend/docs/engineering/QUALITY_GATES.md) for details.

## Documentation

| Topic                                       | Authoritative documents                                                                                                                                                                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Application setup, scripts, and environment | [Frontend README](./frontend/README.md)                                                                                                                                                                                                            |
| Architecture and boundaries                 | [Architectural contracts](./frontend/docs/architecture/ARCHITECTURAL_CONTRACTS.md), [architecture compliance](./frontend/docs/architecture/ARCHITECTURE_COMPLIANCE.md), [component inventory](./frontend/docs/architecture/COMPONENT_INVENTORY.md) |
| UX governance                               | [UX README](./frontend/docs/ux/README.md), [UX guidelines](./frontend/docs/ux/GUIDELINES.md), [page archetypes](./frontend/docs/ux/PAGE_ARCHETYPES.md), [anti-patterns](./frontend/docs/ux/ANTI_PATTERNS.md)                                       |
| Brand identity                              | [Brand identity](./frontend/docs/branding/IDENTITY.md)                                                                                                                                                                                             |
| API contract and errors                     | [OpenAPI specification](./contracts/openapi/envelopes.yaml), [error catalog](./contracts/errors/error-codes.json)                                                                                                                                  |
| Documentation and screenshots               | [Documentation standards](./frontend/docs/engineering/DOCUMENTATION_STANDARDS.md), [screenshot generation](./frontend/docs/engineering/SCREENSHOT_GENERATION.md)                                                                                   |
| Quality and traceability                    | [Quality gates](./frontend/docs/engineering/QUALITY_GATES.md), [implementation traceability](./frontend/docs/engineering/IMPLEMENTATION_TRACEABILITY.md), [repository hygiene](./frontend/docs/engineering/REPOSITORY_HYGIENE.md)                  |
| Implementation history                      | [Implementation record index](./frontend/docs/implementation-plan/README.md)                                                                                                                                                                       |
| Code graph                                  | [Graphify report](./graphify-out/GRAPH_REPORT.md) — canonical repository-root graph covering contracts, frontend, governance, and future backend sources                                                                                           |     |

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a change. Use
Conventional Commit messages, keep changes within the documented workspace
boundaries, and run the relevant quality checks. Automated testing is unit-only;
do not add browser automation, visual-regression, or acceptance suites without an
explicit policy change. Do not disclose vulnerabilities in public issues; follow
[SECURITY.md](./SECURITY.md).

## License

No license is granted. All rights are reserved; public visibility does not grant
permission to copy, modify, redistribute, or commercially exploit this source.
Contact the repository owner to request permission.
