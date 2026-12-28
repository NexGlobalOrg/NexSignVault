# Frontend implementation plan instructions

- `001-engineering-baseline.md` starts the new frontend engineering history. Future records use the next unused three-digit sequence, filename `NNN-descriptive-kebab-case-title.md`, and identifier `IMP-NNN`.
- Frontend records, changelog entries and implementation plans remain under `frontend/`. Create or update the numbered record and linked `frontend/CHANGELOG.md` `[Unreleased]` entry before substantive edits.
- Every record needs the numbered sections and a concrete Validation Plan. Keep lifecycle evidence honest: local results satisfy only local states; observed delivery evidence is required for COMPLETED.
- Preserve strict prospective enforcement of Conventional Commits, atomic commits, tests, coverage, architecture, security and documentation. Historical reconciliation and old identifiers are not active governance inputs.
- Update the validator and its tests when governance rules change.

- Strict prospective sequencing blocks later active/completed records behind an active earlier record unless `remediation_of` names every earlier active blocker and `remediation_reason` provides a substantive non-circular explanation.
