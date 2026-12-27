# Implementation records

This directory is the canonical history for meaningful frontend changes.
The schema, lifecycle, changelog, and commit conventions are defined in
[implementation traceability](../engineering/IMPLEMENTATION_TRACEABILITY.md).
Use [TEMPLATE.md](./TEMPLATE.md) for each new record. Every record follows
the [mandatory implementation workflow](../engineering/IMPLEMENTATION_WORKFLOW.md);
the template includes the required checklist and Validation Plan.

## Identifiers and ownership

Allocate the next unused repository-local `IMP-####` identifier and name the
file `####-descriptive-kebab-case-title.md`. The filename prefix and frontmatter
identifier must agree. Never reuse or renumber identifiers. Check existing
records before allocation and validate again before merging concurrent work.

Frontend records and frontend-specific documentation belong here under
`frontend/`; do not move them to the monorepo root or create a backend.
Cross-repository changes require a separate record in each repository, with
qualified references such as `nex-ui:IMP-0001`.

## Lifecycle and changelog

Use `PLANNED`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `CANCELLED`, or
`SUPERSEDED`. Create the record before substantive work, record progress and
actual validation as it happens, and mark it complete only when its acceptance
criteria pass. Keep one concise categorized `[Unreleased]` entry in
`frontend/CHANGELOG.md` with a relative record link.

Retrospective records must separate repository evidence from unknown original
intent. Never fabricate issue, PR, release, plan, test, or validation history.
