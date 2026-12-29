# Web application instructions

## Architecture and ownership

- `frontend/` is the sole pnpm workspace. Canonical API sources remain in
  repository-root `../contracts/`; generated TypeScript belongs in
  `packages/contracts/`. Read the owning `AGENTS.md` at each boundary.
- Use `@/` for application-owned imports and `@nexsignvault/*` for public
  workspace package exports. Do not use relative imports or private package
  paths in application source.
- Keep React presentation free of direct HTTP and persistence code. Bind
  application ports to concrete adapters only in `src/app/composition/`.
- Keep API records separate from feature display models. Presentation models are
  UI contracts, not domain entities. Cross-feature imports must use the target
  feature's public application or presentation index.
- Keep application and domain code independent of infrastructure adapters; verify
  dependency direction with `pnpm lint:architecture`.
- Consume Nex UI only through its public package contract and follow
  [package release consumption](../.agents/skills/repository-release-validation/SKILL.md).
  The canonical published dependency is `@nexglobalorg/nex-ui` from GitHub
  Packages with an exact version pin and authenticated access. The existing
  `@nex-ui/react` alias and single active
  `frontend/vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz` artifact remain a
  migration-blocked exception until official publication and a registry-based
  clean-clone install are verified. Do not add obsolete package names or vendor
  archives, import sibling source or deep paths, use an unrelated registry
  package, or require a sibling Nex UI checkout.
- Permanent structure enforcement is provided by `validate-quality-integrity`,
  `validate-agent-instructions`, `validate-skill-structure` and monorepo
  ownership checks in `pnpm lint`/`pnpm quality`; keep root governance and
  frontend application ownership boundaries intact.
- Tooling ownership: build, design, documentation, governance and shared
  validators live in `frontend/scripts/<category>/`; source rules live in the
  local ESLint plugin. `pnpm lint` is the complete static/governance entry point
  and `pnpm quality` composes it with tests, coverage, typecheck and build.
- Use `.agents/skills/frontend-architecture/SKILL.md` for feature ownership,
  dependency direction, shared UI, and application composition changes.
- Repository-root `../graphify-out/` is the canonical Graphify artifact covering
  frontend and contracts; never create `frontend/graphify-out/`. Run
  `graphify update ..` from `frontend/` or `make graphify` from the root.

## Product behavior and UI quality

- Use Nex UI primitives and semantic CSS tokens where their contracts fit. Keep
  ordinary content neutral, use primary/accent for brand and selection, and
  reserve info/success/warning/danger for real semantic states. Do not add a
  second generic component library, native title tooltips, or browser-default
  controls.
- Preserve keyboard, responsive, and screen-reader behavior. Keep translations
  in locale resources. Configure table alignment once at the column contract and
  let headers, cells, sortable controls, composite content, and skeletons inherit
  it; never override header/cell alignment or padding in page CSS. Shared
  pagination owns its padding and minimum height; use matching loading tokens.
- Keep mock and production configuration separated. Randomized latency belongs
  only at the validated mock-mode MSW startup boundary; never delay production
  adapters or unit-test handlers.
- Preserve UTC RFC 3339 `Z` absolute timestamps at contracts and persistence
  boundaries, date-only `YYYY-MM-DD` calendar values without timezone shifting,
  and user-scoped IANA presentation timezone. Use shared UTC/timezone formatting
  and validation helpers; never store fixed offsets as timezone identities.
  Follow [UTC and timezone policy](docs/engineering/utc-and-timezone.md).
- Before visible UI/style changes, read [UX guidance](docs/ux/README.md), the
  measurable visual standards and AI-generated UI anti-patterns in
  [UX guidelines](docs/ux/guidelines.md) and
  [anti-patterns](docs/ux/anti-patterns.md), and activate
  [visual quality](../.agents/skills/frontend-accessibility/SKILL.md). Reuse existing design
  patterns and public Nex UI components; use
  [product completeness](../.agents/skills/frontend-development/SKILL.md) for
  capability or journey changes and record the chosen composition before editing.
- The visual quality gate and visual self-review are mandatory before declaring
  UI work complete. Inspect the rendered interface for typography, spacing,
  alignment, proportions, hierarchy, color, responsiveness, states, loading, and
  themes. When browser inspection is available, capture before-and-after
  screenshots and compare rendered components against approved Storybook
  examples. Passing lint, type checks, builds, or unit tests alone is not enough
  evidence. If inspection is unavailable, report the implementation as visually
  unverified and list uninspected states.
- Approved interactions must use real application ports and HTTP contracts; do
  not hide missing functionality, use empty callbacks, or report simulated
  success. Record unimplemented and unverified behavior honestly.

## Loading, navigation, and domain behavior

- Loading and async feedback requirements are owned by
  [async feedback](docs/engineering/async-feedback.md). Every asynchronous read
  or mutation exposes real pending state, preserves cached controls and rows
  during revalidation, prevents duplicate submissions, and distinguishes loading,
  success, empty, and error states. Never fabricate request completion with
  frontend timers. Use structured Nex UI skeleton compositions where they fit;
  never expose placeholders as selectable or actionable controls.
- Treat the browser URL as navigation authority: preserve valid destinations
  through bootstrap, pending session/workspace initialization, history, and deep
  links; never redirect unknown paths silently. Keep splash behavior independent
  of navigation and mocked/real backends. Shareable non-sensitive view state
  belongs in URLs when supported, with navigation regression tests.
- Business behavior, data transformations, and feature state remain independently
  testable; do not move a component monolith into a monolithic hook. Use
  `.agents/skills/frontend-mock-backend/SKILL.md` for mock API or persistence changes.

## Source, testing, and governance

- `packages/eslint-plugin-nexsignvault/` is the canonical owner of custom
  JavaScript/TypeScript rules. Reuse maintained rules first, keep source
  enforcement in `pnpm lint`, and do not add redundant standalone source
  validators. CSS rules belong to Stylelint; filesystem/suppression policy
  belongs to quality governance.
- Source documentation must communicate meaningful, implementation-verified
  purpose or behavior; comment presence, format labels, and tag-only blocks are
  insufficient. Follow [source documentation](docs/engineering/source-code-documentation.md).
- Unit tests are the only authorized automated testing strategy. Keep assertions
  isolated with controlled fixtures and mocks; do not introduce browser,
  integration, visual-regression, screenshot, acceptance, or E2E infrastructure
  without explicit authorization.
- Every frontend implementation, bug fix, refactor, documentation change,
  dependency change, and configuration change follows the
  [mandatory implementation workflow](docs/engineering/implementation-workflow.md).
  Read applicable AGENTS/skills, create and validate the plan and linked
  changelog entry before edits, implement with unit tests, execute applicable
  skills and lint, run affected tests, type checks and build/architecture
  checks, fix every finding, record actual results, and commit atomically.
  Follow
  [implementation traceability](docs/engineering/implementation-traceability.md)
  for record lifecycle, trailers, and staged/range validation. Squash merges
  use the pull request title and body, so the title carries the Conventional
  Commit header and the body ends with one `Implementation: IMP-###` trailer
  per changed record.
- Run `pnpm lint:affected`, `pnpm test:affected`, or `pnpm quality:affected` for graph-backed local affected validation during development (`pnpm validate:affected` remains a compatibility alias), and record any fallback; comprehensive `pnpm quality` remains mandatory before final closure. Run `pnpm lint` for canonical ESLint; the `prepare` lifecycle builds the custom plugin for editor resolution. Run tooling from the repository root or `frontend/` workspace; editor-specific settings are intentionally not stored in the repository.
- Keep frontend-specific docs here; GitHub-specific workflows and templates
  live in repository-root `.github/`, while repository-owned AI instructions,
  agent profiles, and skills live in `.agents/`. No nested `.github` directories
  are created. Do not create `backend/` unless backend work is requested.

- Lifecycle states are `PLANNED`, `IN_PROGRESS`, `LOCALLY_VALIDATED`, `AWAITING_DELIVERY`, `BLOCKED`, and `COMPLETED`. Require unit-test and quality evidence for local validation, a precise blocker/action for blocked records, and a recorded pending delivery action or blocker for awaiting delivery. Local quality is not remote delivery; strict prospective sequencing applies to current IMP-### records, with documented non-circular remediation for governance or security blockers.

- Every change follows the permanent tool-independent delivery standard in `docs/engineering/implementation-workflow.md`: dedicated branch from the updated base, plan/changelog before code, independent plan review, specialist implementation, independent implementation review, full canonical quality, recorded evidence, atomic Conventional Commits through real Husky hooks, PR with independent review, manual owner merge only (never auto-merge), then post-merge verification and synchronization. Keep frontend-owned records, changelog entries and evidence independent; never bypass hooks or protections.
