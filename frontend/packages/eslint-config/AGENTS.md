# NexSignVault ESLint configuration

- Keep shared rule policy in focused Flat Config modules; package configs must
  not copy or weaken it.
- Keep each config module focused on one policy concern. Preserve rule
  severities, inline-config protection, and file scopes.
- Use the package import map for internal Node-executed JavaScript modules;
  do not use relative imports.
- Scope typed rules to source files covered by a TypeScript project.
- Preserve import restrictions and architectural rules, including public
  `@nex-ui/react` exports and cross-feature public indexes.
- Use zero-warning linting and narrow test/configuration overrides.
- Update canonical lint documentation and tests with policy changes. Do not add
  ignore patterns or inline suppression directives.
