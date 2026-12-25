# NexSignVault ESLint plugin

- Keep one rule implementation per actual project-specific responsibility and
  export every rule through `src/index.ts`.
- Check ESLint core and maintained plugins before adding a rule. Do not report
  the same syntax violation from both an external rule and a custom rule; limit
  custom rules to the uncovered syntax or semantic policy.
- Keep each registered rule covered by one RuleTester suite, documented in
  the plugin README and engineering rule inventory, and enabled in the
  canonical Flat Config.
- Implement structural rules with TypeScript AST nodes, not whole-file regular
  expressions. Use type information only where required and fail clearly if
  the typed parser is unavailable.
- Every rule needs RuleTester cases for valid, invalid, and edge behavior.
- Enforce documentation-only source comments with AST comment tokens; test
  that ordinary comments fail while strings and JSDoc/TSDoc remain valid.
- Keep `no-cross-feature-private-imports` aligned with public feature indexes;
  app composition may bind adapter implementations but not arbitrary private
  presentation files.
- Do not add automatic fixes unless semantic preservation is provable.
- Export only the supported plugin API from the package root.
- Keep build output in generated `dist/`; `frontend/package.json` prepares it
  for editor resolution after install, and `pnpm lint` rebuilds it before
  linting changed rule source.
- Resolve lint violations in implementation; never add inline suppression
  directives or comments that alter lint behavior.
