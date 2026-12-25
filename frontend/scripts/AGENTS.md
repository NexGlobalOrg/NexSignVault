# Repository tooling instructions

- Make repository checks deterministic, inspectable, and fail explicitly.
- Parse source with language-aware tooling when checking syntax or comments;
  source-comment integrity checks must use actual comment tokens.
- Enforce repository-root ownership from physical filesystem entries,
  including ignored and hidden paths, rather than Git-visible files alone.
- Include ESLint-excluded owned source files in repository-wide integrity
  checks, while avoiding dependency and generated-output traversal.
- Add focused tests for policy enforcement, invalid structures, and
  false-positive boundaries.
- Keep skill validation aligned with metadata, required sections, line limits,
  and catalog/matrix membership.
- `agents.config.json` is the source of truth for justified instruction
  boundaries; package and business-module discovery must remain structural.
