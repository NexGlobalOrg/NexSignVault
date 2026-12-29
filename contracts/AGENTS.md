# Canonical contract source instructions

- Keep the OpenAPI specification and error-code catalog here as the single
  language-independent API source of truth.
- Do not add package manifests, TypeScript implementation, generated
  artifacts, or JavaScript tooling to this directory.
- Generated TypeScript types, generation scripts, and tests belong in
  `../frontend/packages/contracts/` and must consume these canonical sources.
- Update generated outputs and contract tests with changes to these sources.
- Follow the repository's [zero validation suppression policy](../frontend/docs/engineering/zero-validation-suppression.md).
