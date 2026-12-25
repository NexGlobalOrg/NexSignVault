# Web application instructions

- `frontend/` is the sole pnpm workspace. Canonical API sources remain in
  repository-root `../contracts/`; generated TypeScript belongs in
  `packages/contracts/`.
- Use `@/` for application-owned imports and `@nexsignvault/*` for public
  workspace package exports. Do not use relative imports or private package
  paths in application source.
- Keep React presentation free of direct HTTP and persistence code. Bind
  application ports to concrete adapters only in `src/app/composition/`.
- Keep API records separate from feature display models. Presentation models
  are UI contracts, not domain entities. Cross-feature imports must use the
  target feature's public application or presentation index.
- Keep application and domain code independent of infrastructure adapters;
  verify dependency direction with `pnpm lint:architecture`.
- Consume Nex UI only through public `@nex-ui/react` exports; do not import
  sibling source, deep paths, or icon vendors directly. The current private
  tarball is an unpublished integration artifact, not permission to consume
  sibling source or use an unrelated registry package. A coordinated task may
  pack a verified Nex UI build into a newly versioned vendor artifact; this
  does not authorize publication or commits.
- Use Nex UI primitives and semantic CSS tokens where their contracts fit.
  Keep ordinary content neutral, use primary/accent for brand and selection,
  and reserve info/success/warning/danger for real semantic states. Avoid
  per-record decorative colors.
- Do not add a second generic component library or browser-native title
  tooltips to interactive controls. Use the public Nex UI API with explicit
  accessible labels and descriptions; feature-owned components are for
  genuinely domain-specific composition.
- Keep translations in locale resources; preserve keyboard, responsive, and
  screen-reader behavior when changing the interface.
- Keep mock and production configuration explicitly separated. Follow
  `docs/engineering/ASYNC_FEEDBACK.md` for query and mutation feedback.
- Use Nex UI's structured skeletons for predictable page, table, list, grid,
  search, and async-option content. Keep labels and query state in the frontend,
  preserve cached results during refetch, and never expose placeholders as
  selectable or actionable controls.
- Every new asynchronous content component must provide a contextual skeleton
  unless another representation is explicitly justified. Every new page must
  define initial loading, background refresh, success, empty, and error states;
  unfinished loading behavior prevents feature completion.
- Approved product interactions require working end-to-end behavior through
  application ports and HTTP contracts; do not hide missing functionality,
  add empty callbacks, or report simulated success. Record unimplemented and
  unverified behavior honestly in the feature coverage inventory.
- Configure randomized latency only through validated mock-mode environment
  settings passed to the development/demo MSW startup. Never delay production
  HTTP adapters or unit-test handlers.
- `packages/eslint-plugin-nexsignvault/` is the canonical owner of custom
  JavaScript and TypeScript source rules. Reuse maintained ESLint rules first,
  keep source enforcement in `pnpm lint`, and do not add redundant standalone
  source validators. CSS rules belong to Stylelint; repository-wide
  filesystem and suppression policy belongs to quality governance.
- Source documentation must communicate meaningful, implementation-verified
  purpose or behavior. Comment presence, format labels, and tag-only blocks
  are insufficient; lint enforces detectable structure while reviewers assess
  semantic accuracy.
- Before substantive frontend work, create or update an implementation record
  and linked changelog entry. Follow
  `docs/engineering/IMPLEMENTATION_TRACEABILITY.md` for statuses, commit
  trailers, and staged/range validation.
- Run `pnpm lint` for the canonical ESLint command. The frontend `prepare`
  lifecycle builds the plugin for editor resolution; open the repository root
  so `.vscode/settings.json` can route editor tooling to this workspace.
- Unit tests are the only authorized automated testing strategy. Keep
  assertions isolated to the unit under test with controlled fixtures and
  mocks; do not introduce browser, integration, visual-regression, screenshot,
  acceptance, or E2E testing infrastructure without explicit user
  authorization.
- Use `.github/skills/frontend-architecture/SKILL.md` for changes to feature ownership,
  dependency direction, shared UI, or application composition.
- Add or update focused unit tests for behavior changes. Do not treat
  historical test instructions or audit evidence as current policy.
- Keep frontend-specific docs and Copilot customizations here; do not create
  `backend/` unless backend work is requested.
