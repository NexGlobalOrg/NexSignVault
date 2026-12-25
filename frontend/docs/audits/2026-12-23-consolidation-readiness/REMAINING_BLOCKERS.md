# Remaining blockers and technical debt

## Must resolve before readiness

1. **NexSignVault Git baseline — HIGH.** The NexSignVault root has an `origin`
   remote but no commits and zero tracked files. Nex UI has a valid independent
   remote, tracked files, and commit history. Preserve all local files; obtain
   owner direction before staging, committing, or publishing NexSignVault.
2. **Nex UI catalog — HIGH.** Most required generic component families are
   absent. In particular, generic dialogs, DataTable, selection/form/date/file
   controls, navigation, layout, charts, and advanced interaction components
   are not supplied by the library. See the [complete capability inventory](../../../../../nex-ui/docs/audits/2026-12-23-consolidation-readiness/COMPONENT_INVENTORY.md).
3. **Full evidence package — HIGH.** Detailed sub-requirements have not all
   been individually inspected. NexSignVault coverage reporting, clean
   artifact verification, complete visual coverage, and the final full matrix
   are outstanding. The post-migration frozen install, contract delegate, full
   local quality pipeline, package sizes, and Graphify freshness are recorded.

## Resolved in the workspace migration

- **Workspace ownership.** `frontend/` is now the sole pnpm workspace; root
  retains canonical language-independent contracts and repository governance.
  The frozen install, `make contracts-check`, and `pnpm quality` passed.
- **Husky setup.** The workspace prepare script now configures hooks from the
  repository root; the configured path is `frontend/.husky/_`.

## Additional unverified work

- Dependency license and advisory review.
- Local secret scanning and confirmation of explicitly unignored environment
  files.
- Complete keyboard/screen-reader/accessibility and visual-regression audit.
- Full module-by-module review of responsibilities, complexity limits, and
  code documentation accuracy.
- Remote CI state cannot be verified from the local quality checks.
- Storybook production build: no corresponding quality script has been
  identified; NexSignVault has no Storybook setup.
- Runtime performance profile and bundle-size budget.

## Explicitly out of scope

- Production backend, cloud infrastructure, domains, deployment, package
  publication, and real signing/PDF/workflow features.
- New NexSignVault product workflows during the audit.
- Any history rewrite, commit, or push.
