---
id: IMP-0024
title: "Design quality requirements and visual self-review"
repository: nexsignvault/frontend
area: "ux"
type: "governance"
status: PLANNED
created: 2026-12-25
updated: 2026-12-25
completed: null
related_implementations: ["nex-ui:IMP-0018", "nexsignvault/frontend:IMP-0023"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0024 — Design quality requirements and visual self-review

## 1. Executive Summary

Consolidate the product's design quality expectations into the existing UX
authority and make them enforceable. The change adds explicit, actionable
requirements for professional SaaS composition, density, hierarchy, containers,
spacing, typography, action hierarchy, accent restraint, responsiveness,
skeleton parity, component dimensions, theme compatibility, and mandatory Nex UI
reuse. It also requires agents to inspect existing patterns before composing a
screen and to complete a recorded visual self-review before declaring UI work
complete. A repository-owned design-governance validator and focused tests guard
the canonical requirements from silent removal.

## 2. Background and Context

NexSignVault owns product UX composition under `frontend/docs/ux/`, indexed by
`docs/ux/README.md`. `GUIDELINES.md` holds decision criteria, `PAGE_ARCHETYPES.md`
holds reusable page structures, and `ANTI_PATTERNS.md` holds concrete defect
examples. `frontend/.github/skills/frontend-accessibility/SKILL.md` operationalizes
these documents, and `frontend/AGENTS.md` points agents to them.

Existing automated gates enforce native-control ownership, external UI import
boundaries, semantic color tokens, localization parity, and documentation
structure. They do not verify that the design requirements remain present in
the canonical documents or that the visual-quality workflow requires
self-review.

## 3. Problem Statement

The existing design skills and automated validations do not effectively prevent
generic, inconsistent, and poorly composed interfaces. The application still
presents oversized cards, inconsistent spacing, weak visual hierarchy,
excessive whitespace, and generic compositions despite the documented design
system.

## 4. Motivation

Design requirements exist in fragments. They do not state the expected density,
hierarchy, container choice, dimension stability, or accent restraint in one
actionable place, and nothing prevents an edit from removing them. Agents can
declare UI work complete without inspecting the rendered result. Strengthening
the existing authority preserves the architecture while making quality
expectations explicit and discoverable.

## 5. Objectives

- State concrete, verifiable design quality requirements in the existing
  authoritative GUIDELINES document.
- Supply concrete acceptable and unacceptable composition examples in the
  existing anti-pattern catalog.
- Require inspection of existing design patterns before creating a screen.
- Require a recorded visual self-review before UI work is complete.
- Enforce the presence of these requirements through an automated governance
  check with positive and negative unit tests.
- Keep every AGENTS.md within the 200-line limit and avoid duplicate skills.

## 6. Non-Objectives

- Redesigning application pages or implementing new components.
- Introducing browser automation, screenshot comparison, or visual regression
  suites.
- Making ESLint or any static rule certify subjective visual quality.
- Weakening or bypassing any existing quality gate.
- Duplicating requirements across parallel documents or new skills.

## 7. Requirements

- The twelve requested design requirements must be explicit, actionable, and
  located in one canonical source.
- Resend remains a visual quality reference without copying branding, assets, or
  product structure.
- Concrete acceptable and unacceptable examples must exist and be linkable.
- Agents must inspect existing design patterns before implementing a screen.
- A visual self-review must precede any UI completion claim.
- Objective requirements must be enforced by a maintained repository check with
  focused tests.
- Subjective visual quality must remain an explicit review responsibility, not a
  static-analysis claim.
- Requirement text must not be duplicated across `GUIDELINES.md`,
  `PAGE_ARCHETYPES.md`, `ANTI_PATTERNS.md`, and the skill.

## 8. Acceptance Criteria

- `docs/ux/GUIDELINES.md` contains the canonical design quality requirements
  with named subsections for each requested topic.
- `docs/ux/ANTI_PATTERNS.md` contains concrete acceptable and unacceptable
  composition examples.
- `docs/ux/README.md` exposes the requirements and the self-review completion
  boundary.
- The visual-quality skill requires inspecting existing patterns and completing
  a visual self-review before completion.
- `frontend/AGENTS.md` points to the canonical requirements and self-review
  without exceeding 200 physical lines.
- A design-governance validator runs inside the existing docs/quality chain and
  has positive and negative unit tests.
- All applicable quality gates and unit tests pass without suppression.

## 9. Existing Implementation Analysis

Inspected `docs/ux/README.md`, `docs/ux/GUIDELINES.md`,
`docs/ux/PAGE_ARCHETYPES.md`, `docs/ux/ANTI_PATTERNS.md`,
`.github/skills/frontend-accessibility/SKILL.md`, `frontend/AGENTS.md`,
`docs/engineering/QUALITY_GATES.md`, `docs/engineering/ASYNC_FEEDBACK.md`,
`scripts/governance/validate-agent-instructions.mjs`, `scripts/governance/validate-skill-structure.mjs`, and
`packages/eslint-plugin-nexsignvault`. The UX authority exists and is linked,
but the twelve requirements are dispersed, the anti-pattern catalog lacks
acceptable/unacceptable composition pairs, the skill does not require a
recorded visual self-review, and no check guards the canonical requirement
structure. `src/styles.css` still carries numerous hardcoded spacing and
sub-token typography values; fixing them is page redesign and out of scope.

## 10. Impact Analysis

Affected: `frontend/docs/ux/*`, `.github/skills/frontend-accessibility/SKILL.md`,
`frontend/AGENTS.md`, `frontend/CHANGELOG.md`, `frontend/package.json`, a new
`scripts/documentation/validate-design-governance.mjs` plus its unit tests, and
`docs/engineering/QUALITY_GATES.md`. No application source, contracts, mock
backends, or Nex UI public APIs change.

## 11. Architecture and Design

`docs/ux/GUIDELINES.md` remains the single decision source for design
requirements. `ANTI_PATTERNS.md` owns concrete examples. `PAGE_ARCHETYPES.md`
owns page structure. `README.md` remains the index and completion gate. The
visual-quality skill operationalizes these without copying them. A new
repository check reads the canonical files and asserts that the named
requirement headings, examples, references, and self-review statement are
present, failing with actionable findings when they are removed.

## 12. Alternatives Considered

Updating only the text without an automated check was rejected because
requirements can silently disappear. Adding a new design skill was rejected
because it would duplicate `visual-quality`. Adding ESLint rules for spacing,
typography, or card sizing was rejected because the current sources contain
existing violations and fixing them means redesigning pages; it would also
pretend static analysis can judge aesthetics.

## 13. Technical Decisions

Requirements live only in `GUIDELINES.md` as named subsections. The validator
checks stable section headings and required phrases, not prose length. It is
invoked from the existing `docs:check` chain so `pnpm quality` includes it.
Concrete examples live in `ANTI_PATTERNS.md` under a stable heading. Visual
self-review remains a manual-review boundary and is stated as such.

## 14. Implementation Strategy

Write the planned record and changelog entry. Extend the GUIDELINES
requirements, ANTI_PATTERNS examples, README completion gate, PAGE_ARCHETYPES
container guidance, the visual-quality skill, and the AGENTS.md design gate.
Add the design-governance checker and tests, wire it into `docs:check`, update
quality-gate documentation, then run focused tests and the quality pipeline.

## 15. Atomic Commit Plan

One coherent governance commit describing the strengthened design
requirements, the visual self-review gate, and the design-governance validator
with its tests and traceability record.

## 16. Detailed Implementation

Replace this section with verified outcomes as work proceeds.

## 17. Affected Files and Modules

- `docs/ux/GUIDELINES.md` — canonical design quality requirements.
- `docs/ux/ANTI_PATTERNS.md` — acceptable and unacceptable composition examples.
- `docs/ux/PAGE_ARCHETYPES.md` — container and density guidance linking to the
  requirements.
- `docs/ux/README.md` — authority index and completion gate update.
- `.github/skills/frontend-accessibility/SKILL.md` — pattern inspection and self-review.
- `frontend/AGENTS.md` — design gate update within the 200-line limit.
- `scripts/documentation/validate-design-governance.mjs` — design-governance validator.
- `scripts/documentation/validate-design-governance.test.mjs` — positive and negative tests.
- `package.json` — `design:check` script and `docs:check` wiring.
- `docs/engineering/QUALITY_GATES.md` — command documentation.

## 18. Public API and Contract Changes

None. This change affects governance documentation, skill guidance, and a
repository tooling script only.

## 19. Dependencies

No new dependencies. The validator uses existing Node standard library modules.

## 20. Data and State Changes

None.

## 21. Security Considerations

No trust boundary changes. The validator reads static documentation; it does
not process user data or introduce network access.

## 22. Performance Considerations

The validator reads a small, fixed set of Markdown files. No measurable effect
on application runtime.

## 23. Accessibility Considerations

The new requirements restate accessibility expectations already present:
visible focus, touch targets, keyboard reachability, semantic tokens, and
independent loading status. No application behavior changes.

## 24. Internationalization Considerations

No user-facing copy changes. Documentation remains English, consistent with the
engineering documentation convention.

## 25. Theme and UI/UX Considerations

The requirements explicitly cover light, dark, and system theme compatibility,
skeleton-to-content structural parity, dimension stability, and accent
restraint. No rendered page is changed by this record.

## 26. Error Handling

The validator emits actionable path-prefixed findings and exits nonzero on any
missing requirement, documentation, example, or reference. Missing files are
reported explicitly rather than treated as success.

## 27. Edge Cases

Duplicate requirement headings are reported. Leading whitespace or unexpected
capitalization in headings is reported. Cross-repository links in `README.md`
are excluded from link checks because they point outside the NexSignVault
repository. A skill or AGENTS file that omits the self-review pointer is
reported.

## 28. Unit Testing Strategy

Add focused tests for the exported validator: a complete passing fixture set,
a missing canonical document, a missing requirement heading, a missing
acceptable/unacceptable examples heading, a missing skill self-review
requirement, a missing AGENTS pointer, and the direct-run entry point.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

No migration. Existing documentation links remain valid; new headings are
additions.

## 32. Rollback Strategy

Revert the governance commit; no data, API, or persisted state requires
cleanup.

## 33. Risks and Mitigations

Risk of duplicated or drifting requirements is mitigated by keeping the twelve
requirements only in `GUIDELINES.md` and having other files link to them. Risk
of brittle checks is mitigated by asserting stable headings and phrases with
tests that document intent.

## 34. Known Limitations

Static analysis cannot judge whether a screen is visually professional,
balanced, or appropriately dense. Manual self-review against the named
requirements remains the acceptance boundary. Existing hardcoded spacing and
typography in `src/styles.css` remain a recorded design debt outside this
change's scope.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-25: Record created; implementation not started.

## 37. Related Resources

- [NexSignVault UX governance](../ux/README.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [Visual anti-pattern catalog](../ux/ANTI_PATTERNS.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Asynchronous interaction feedback](../engineering/ASYNC_FEEDBACK.md)
- [Nex UI design governance](../../../../nex-ui/docs/design/README.md)

## 38. Final Outcome

Pending implementation.
