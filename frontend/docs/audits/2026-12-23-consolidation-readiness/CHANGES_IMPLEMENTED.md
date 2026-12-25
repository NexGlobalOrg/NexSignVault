# Changes implemented during this audit

## Documentation corrections

- Updated `docs/architecture/COMPONENT_INVENTORY.md` to identify IndexedDB as
  the active workspace store and LocalStorage values as legacy migration input.
- Updated `docs/architecture/ARCHITECTURE_COMPLIANCE.md` with the verified Git
  states: NexSignVault has an `origin` but no commits or tracked files; Nex UI
  has independent history and tracked files.
- Added this audit's durable progress reports under
  `docs/audits/2026-12-23-consolidation-readiness/`.
- Consolidated NexSignVault `AGENTS.md` boundaries, added a justified
  instruction registry/checker, and recorded per-file decisions and metrics in
  [the governance report](./AGENT_GOVERNANCE_CONSOLIDATION.md).
- Added the exhaustive current Nex UI capability inventory under the sibling
  library's audit directory.

## Selection-control tranche

- Added public Checkbox, CheckboxGroup, and RadioGroup APIs to Nex UI 0.3.3;
  the groups compose canonical controls and preserve native form semantics.
- Added unit coverage and gallery examples for selection, mixed, disabled,
  loading, required, and validation states.
- Packed the verified Nex UI build into `frontend/vendor/nex-ui-react-0.3.3.tgz`,
  updated the frontend lockfile, and added centralized lint enforcement for
  external generic UI imports, unauthorized native controls, and native title
  tooltips.
- Updated ownership guidance, API/component inventories, and Graphify.
- Replaced the envelope list's incomplete `tablist` semantics with an
  accessible labelled group of Nex UI toggle buttons and added a regression
  test for the pressed filter state.

## Product scope and Git state

- No NexSignVault product workflow was added in this tranche.
- No files were staged, committed, pushed, published, or deployed, and no Git
  history was initialized. NexSignVault's root currently has a remote but no
  committed baseline; Nex UI retains its independent existing history.

## Post-audit workspace migration

- Moved the active packages, scripts, frontend tooling, vendor artifact, and
  pnpm workspace ownership under `frontend/`; canonical OpenAPI and error
  contracts remain at the repository root.
- Removed the confirmed obsolete root manifest, lockfile, dependency
  installation, and legacy package tree after verifying that it contained no
  source files outside installed dependencies.
- Updated the Husky prepare command to install hooks from the repository root.
- Passed the post-migration frozen install, `make contracts-check`, and full
  `pnpm quality` pipeline. Exact test counts and warnings are recorded in
  [quality gate results](./QUALITY_GATE_RESULTS.md).

## Validation state

The post-migration frozen install, `make contracts-check`, and complete
NexSignVault `pnpm quality` passed before this selection-control tranche. The
latest tranche-specific quality, coverage, package, and Graphify results are
recorded in `QUALITY_GATE_RESULTS.md`.
