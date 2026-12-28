# NexSignVault brand identity

## Selected direction

NexSignVault uses a continuous geometric **N**: two document-like uprights
joined by one decisive diagonal. The shared Nex visual language is restrained,
modular geometry and strong negative space; this product mark remains a single
continuous shape, distinct from Nex UI's assembled module mark.

The mark identifies a product prototype. It does not certify a document,
signature, identity, security control, or legal status.

## Concept review

Scores are a comparative design review from 1 (weak) to 5 (strong), not a
trademark or market-availability search.

| Concept                 | Simplicity | Originality | Recall | Balance | 16 px | Monochrome | Light/dark | System fit | Nex relation | Decision                                                       |
| ----------------------- | ---------: | ----------: | -----: | ------: | ----: | ---------: | ---------: | ---------: | -----------: | -------------------------------------------------------------- |
| Continuous document-N   |          5 |           4 |      4 |       5 |     5 |          5 |          5 |          5 |            4 | Selected: compact, stable silhouette with a clear name initial |
| Vault aperture          |          3 |           2 |      3 |       3 |     2 |          4 |          4 |          4 |            3 | Rejected: resembles generic shield and lock imagery            |
| Interlocked NS ligature |          2 |           4 |      3 |       3 |     2 |          5 |          5 |          4 |            4 | Rejected: too intricate at favicon and sidebar sizes           |

## Usage rules

- Use the exact wordmark **NexSignVault**; do not lowercase, split, or respell it.
- Keep the logo monochrome using the approved asset colors: `#101012` on light
  surfaces and `#ffffff` on dark surfaces. The application uses its existing
  purple as the primary action accent; ordinary text and surfaces remain
  neutral. Use the `accent` token for selected/hover states, and reserve
  semantic status colors for real statuses and informational notices. Do not
  recolor the logo with the action accent.
- Use the light or dark asset that matches the actual surface theme. Do not
  infer the application's theme only from the operating-system preference.
- Keep at least 4 px of clear space around the 24 px symbol. Do not stretch,
  rotate, crop, outline, add a shadow, or combine it with a shield/checkmark.
- The square icon is designed for 16–256 px. Prefer the horizontal logo at
  120 px or wider; preserve the SVG aspect ratio and do not create a cropped or
  stacked variant without design approval.
- The logo uses system font fallbacks only; do not load a remote font.

## Assets

All production SVGs are in
[`frontend/public/branding/`](../../public/branding/):

| Asset                                                        | Intended use                                                  |
| ------------------------------------------------------------ | ------------------------------------------------------------- |
| `nexsignvault-icon-light.svg` / `nexsignvault-icon-dark.svg` | Favicon, prebootstrap identity, and splash screen square icon |
| `nexsignvault-logo-light.svg` / `nexsignvault-logo-dark.svg` | README and application sidebar horizontal logo                |

The application sidebar uses the theme-specific horizontal logo asset. Its
favicon, prebootstrap identity, and SplashScreen use the square icon variant for
the resolved theme.

## Product truth

The current NexSignVault interface is a mock-data prototype. Do not use the
identity to imply production APIs, authentication, real electronic signatures,
or legally binding evidence. See the [project README](../../../README.md) for the
current scope.

## Identity migration compatibility

> Historical migration record: browser-test results below describe validation
> performed before the unit-test-only policy. Current automated verification
> uses isolated unit tests only.

## Outcome

The canonical product and local project directory are now `NexSignVault` and
`nexsignvault`. Root `contracts/` owns the OpenAPI specification and error
catalog; the generated TypeScript package and only pnpm workspace live under
`frontend/`. A root `Makefile` delegates repository operations to that
workspace.

Nex UI remains independently named and scoped as `@nex-ui/react`. No remote
repository, npm package, domain, deployment, or production infrastructure was
changed.

## Discovery and occurrence inventory

The case-insensitive inventory covered hidden project files, source, package
metadata, lockfiles, tests, docs, skills, generated output, filenames, and
directory names. The reviewed replacement pass updated 151 project-owned
NexSignVault text files and 13 Nex UI files containing current consumer
references; generated Graphify output and the pnpm lockfile were regenerated
from their sources.

No product-specific logo, favicon, manifest, or image asset containing the old
identity was found. The browser title and description are set in
`frontend/index.html`, and localized brand text remains in the existing
translation resources.

## Renamed files and packages

- Renamed the local project directory from `Nexdoc/` to `nexsignvault/`.
- Renamed `packages/eslint-plugin-nexdoc/` and relocated it to
  `frontend/packages/eslint-plugin-nexsignvault/`.
- Renamed the product theme and translation-hook files to
  `frontend/src/theme/nexsignvault-theme.ts` and
  `frontend/src/i18n/use-nexsignvault-translation.ts`.
- Kept canonical OpenAPI/error sources in root `contracts/` and placed the
  generated TypeScript package at `frontend/packages/contracts/`.
- Relocated the workspace packages, scripts, tooling configuration, vendor
  artifact, and pnpm manifests/lockfile under `frontend/`.
- Created the root `README.md` and `Makefile`.
- Updated package scopes to `@nexsignvault/*`, the ESLint plugin name to
  `eslint-plugin-nexsignvault`, and its rule namespace to `nexsignvault`.
- Regenerated `frontend/pnpm-lock.yaml` with pnpm after package and workspace
  changes.

The project-specific environment variable
`NEXDOC_DEPCRUISE_TSCONFIG` is now `NEXSIGNVAULT_DEPCRUISE_TSCONFIG`. No
external environment-variable stores were accessed.

## Contracts and persistent data

Product-specific problem URNs in the mock API and its tests now use
`urn:nexsignvault:problem:*`; stable business error codes and endpoint
behavior remain unchanged.

The migration retains only these old storage identifiers:

- `nexdoc.mock.envelopes.v1.<workspace>`: validated and copied to IndexedDB
  before the LocalStorage key is removed.
- `nexdoc-mock-envelopes`: all workspaces are validated and copied in one
  transaction to `nexsignvault-mock-envelopes`; valid destination records take
  precedence, and the source is deleted only after commit.
- `nexdoc.locale`: a supported preference is written to
  `nexsignvault.locale` before the old key is removed.

Unit and browser tests cover successful migration, destination precedence,
atomic rollback, default database wiring, locale migration, and persistence
after reload. Keep these compatibility identifiers until the product's
persisted-data migration window has ended.

## Documentation and tooling

README, architecture and quality documentation, AGENTS instructions, skills,
ESLint configuration, workspace validation, and Graphify were updated. The
contracts path is covered by lint, dependency-cruiser, duplicate-code, and
repository-governance checks. Graphify was regenerated from the renamed
workspace; the final NexSignVault graph contains 1,738 nodes, 3,254 edges, and
131 communities.

## Nex UI compatibility

Thirteen current Nex UI consumer references were updated. Its package name,
components, public interfaces, token namespaces, and theme infrastructure were
not renamed. The sole remaining Nexdoc reference in Nex UI is a historical
entry in `CHANGELOG.md`.

`pnpm quality` passed in Nex UI: 46 unit tests, 4 browser tests, 96.36% line
coverage, 89.23% branch coverage, package verification, and isolated consumer
verification.

## Verification

- `pnpm install --frozen-lockfile` — passed after workspace relocation.
- `make -n install dev lint typecheck test build quality contracts-check` —
  all root targets expanded successfully.
- `make contracts-check` — generated, built, and tested the frontend contracts
  package; 4 contract tests passed.
- `make quality` — passed after the final structure changes. Workspace package
  tests: 106 passed (contracts 4, validation 12, mock backend 18, ESLint plugin
  48, frontend 24); repository and quality-policy tests: 25 passed; 7 E2E tests
  passed; production build succeeded.
- The final Graphify update completed without LLM or external service use.

## Remaining occurrences and external coordination

The remaining old identifiers in NexSignVault source and tests are the three
documented persistence migration inputs above; this report names them to
prevent accidental removal. No old package scope, active URN, project filename,
or product display name remains. Nex UI's changelog reference is historical.

`git remote -v` returned no configured remotes, and repository configuration
contains no confirmed external repository destination or managed secret-store
reference. There is therefore no authorized remote rename or external
credential update to perform. No commit, push, publication, domain
registration, or deployment was performed.

The broader foundation audit continues to track the expanded Nex UI catalog
and the remaining compliance evidence; the frontend workspace relocation is
complete and is recorded in the consolidation audit reports.
