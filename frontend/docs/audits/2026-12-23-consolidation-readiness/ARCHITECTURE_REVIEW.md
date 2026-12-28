# Architecture review

> Historical snapshot: the directory tree below records the workspace layout
> observed during this review. Current Copilot customizations live in the
> repository-root `.github/`.

## Observed structure

```text
nex-workspace/
├── nex-ui/                 independent @nex-ui/react source and package
└── NexSignVault/             workspace
    ├── contracts/          canonical OpenAPI/error-catalog sources
    ├── frontend/           sole pnpm workspace and application environment
    │   ├── packages/       validation, mock backend, eslint and TS packages
    │   ├── docs/           frontend engineering documentation
    │   ├── skills/         frontend implementation workflows
    │   ├── vendor/         packed private Nex UI tarball
    │   ├── package.json    workspace scripts and tooling
    │   ├── pnpm-workspace.yaml
    │   └── pnpm-lock.yaml
    ├── AGENTS.md           repository-wide engineering boundaries
    └── Makefile            root command delegation
```

`nex-workspace/` itself is not a Git repository. NexSignVault has a configured
`origin` but no commits or tracked files. Nex UI has an independent `origin`,
167 tracked files, and existing history.

## Package and responsibility boundaries

- Nex UI source is independent of NexSignVault packages. Its public API is
  `src/index.ts`; its package exposes ESM, declarations, and CSS.
- NexSignVault installs `@nex-ui/react` 0.3.3 through the local versioned
  tarball. The application uses public package imports rather than sibling
  source.
- `contracts/` is at the NexSignVault repository boundary and owns the
  language-independent API source and generated TypeScript package.
- Frontend-specific packages, documentation, and skills are scoped to
  `frontend/`. No `backend/` directory or backend workspace has been created.
- The root `Makefile` delegates to pnpm scripts rather than duplicating their
  implementation.

## Application dependency direction

The existing documented and statically enforced direction is:

```text
presentation -> application contracts/ports -> domain concepts
composition root -> concrete HTTP adapters
mock API -> MSW boundary -> mock-backend ports/adapters -> IndexedDB
```

The current frontend keeps product models, translations, request state, and
business workflows. Nex UI owns generic primitives, icon-vendor isolation,
themes, tokens, and generic loading presentation, including Checkbox,
CheckboxGroup, and RadioGroup. Centralized lint rules reject external generic
UI imports, unauthorized native controls, and native title tooltips. A
complete manual review of every module remains outstanding.

## Runtime and data

- Mock services start only in development/mock or explicit demo mode.
- MSW provides the mock HTTP boundary; Dexie/IndexedDB stores
  workspace-scoped records.
- Legacy Nexdoc LocalStorage values are validated and migrated; source keys are
  removed only after successful destination writes/transaction commits.
- No production backend or cloud infrastructure is part of this audit.

## Ownership boundary

The owner requested that `docs/` and `skills/` live inside the existing
`frontend/` environment. Root `contracts/` remains the canonical
language-independent API source. Do not create a backend environment until it
is requested; place future backend-specific documentation and skills with that
environment rather than mixing them into frontend scope.
