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

## Organization and naming

- Keep executable scripts out of the `scripts/` root; only this file and
  responsibility subdirectories live there.
- Use lowercase kebab-case directory names grouped by responsibility
  (`build`, `design`, `documentation`, `governance`, `shared`). Create a
  directory only when it owns at least one script.
- Name scripts with an action prefix that states the responsibility:
  `validate-`, `verify-`, `generate-`, `clean-`, `build-`, `publish-`,
  `orchestrate-`, `rewrite-`. Avoid `check-`, `utils`, `helpers`, `common`, and
  `main`.
- Keep each unit test beside its implementation with the same base name.
- Resolve the repository root three levels above the script file
  (`resolve(dirname(fileURLToPath(import.meta.url)), "../../..")`), never two.
- Import repository scripts through the `#scripts/<category>/<name>.mjs` alias.
- Add a script only when ESLint, Stylelint, or dependency-cruiser cannot
  express the requirement.
