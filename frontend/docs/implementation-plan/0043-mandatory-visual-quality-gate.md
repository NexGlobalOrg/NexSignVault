---
id: IMP-0043
title: "Mandatory visual quality gate for NexSignVault UI completion"
repository: nexsignvault/frontend
area: "ux"
type: "governance"
status: COMPLETED
created: 2026-12-26
updated: 2026-12-26
completed: 2026-12-26
related_implementations:
  ["IMP-0024", "IMP-0037", "IMP-0038", "IMP-0040", "nex-ui:IMP-0035"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0043 — Mandatory visual quality gate for NexSignVault UI completion

## 1. Executive Summary

Make NexSignVault's rendered visual quality gate mandatory and explicit in the
visual-quality skill, AGENTS.md, UX governance docs and design governance
checks. Before declaring UI work complete, the implementing agent must inspect
the rendered interface against the approved Resend-inspired visual identity
across typography, spacing, alignment, component proportions, visual hierarchy,
color usage, responsiveness, interactive states, loading states, and light and
dark themes. Require before-and-after screenshots when browser inspection is
available, compare rendered components against approved Nex UI Storybook
examples, state that lint/TypeScript/unit tests alone are insufficient, and
explicitly report the implementation as visually unverified when inspection
cannot be performed. No E2E tests or application changes are introduced.

## 2. Background and Context

NexSignVault already has:

- `.github/skills/frontend-accessibility/SKILL.md` with activation, workflow,
  binary visual gate, validation and boundaries.
- `AGENTS.md` requiring the skill, measurable standards, anti-patterns and a
  recorded visual self-review, with unavailable browser inspection recorded as
  a limitation.
- `docs/ux/README.md` completion gate and `docs/ux/GUIDELINES.md` Visual
  self-review section.
- `scripts/documentation/validate-design-governance.mjs` validating canonical UX docs and
  required reference phrases, with tests in
  `scripts/documentation/validate-design-governance.test.mjs`.

Current instructions mention browser inspection limitations but do not make
before-and-after screenshot evidence, comparison against approved Nex UI
Storybook examples, the full category list, and explicit "visually unverified"
reporting mandatory and machine-checked in the skill and AGENTS instructions.

## 3. Problem Statement

Agents can still claim completion from lint/type/unit success, skip rendered
inspection or Storybook comparison, omit before-and-after screenshots when
browser inspection is available, and report incomplete limitations without
marking the implementation visually unverified. The design governance checker
does not enforce the new evidence phrases, so the gate can weaken silently.

## 4. Motivation

Hierarchy, spacing, alignment, proportions, color, responsiveness and state
defects are not fully detectable by static checks. Making rendered inspection,
evidence and honest unverified reporting mandatory keeps deliverable claims
aligned with the approved visual identity.

## 5. Objectives

- Update the visual-quality skill to make rendered inspection a mandatory
  pre-completion gate covering typography, spacing, alignment, component
  proportions, visual hierarchy, color usage, responsiveness, interactive
  states, loading states, and light/dark themes.
- Require before-and-after screenshots when browser inspection is available and
  comparison against approved Nex UI Storybook examples.
- State explicitly that passing lint, TypeScript compilation and unit tests is
  insufficient evidence of visual quality.
- Require explicit "visually unverified" reporting when inspection cannot be
  performed, preserving the existing `Visual gate: NOT VERIFIED — browser
inspection unavailable` line.
- Update AGENTS.md and UX governance docs to reflect the mandatory gate.
- Extend design governance reference checks and tests with valid/invalid
  coverage for the new requirements; keep existing rules and phrases intact.
- Preserve unit-only testing policy; no E2E, screenshot-test or application
  changes.

## 6. Non-Objectives

- Changing application UI, components, CSS, tokens or business logic.
- Adding browser automation, screenshot tests, E2E or visual-regression tools.
- Rewriting unrelated skills or governance scripts.
- Automatically measuring subjective aesthetics; the checker enforces
  documented gate presence and phrase coverage only.

## 7. Requirements

- Visual-quality skill mandatory gate lists all requested review categories:
  typography, spacing, alignment, component proportions, visual hierarchy,
  color usage, responsiveness, interactive states, loading states, light and
  dark themes.
- Skill and AGENTS require before-and-after screenshots when browser inspection
  is available, comparison against approved Nex UI Storybook examples, explicit
  insufficiency of lint/TypeScript/unit tests, and reporting visually
  unverified when inspection is impossible.
- Existing required phrases and skill sections remain present; skill stays
  within 200 lines and AGENTS within 200 lines.
- `scripts/documentation/validate-design-governance.mjs` requires `before-and-after screenshots`,
  `Storybook examples`, and `visually unverified` in the visual skill and
  frontend AGENTS; tests cover valid and missing cases.
- UX docs (`docs/ux/README.md`, `docs/ux/GUIDELINES.md`) reflect the same
  mandatory gate and boundaries.
- No new dependencies or test frameworks; no app code changes.

## 8. Acceptance Criteria

- The skill and AGENTS make the rendered visual gate mandatory with the full
  category list, screenshot evidence, Storybook comparison, insufficiency of
  automated checks and visually unverified reporting.
- Design governance tests pass with added valid/invalid cases; `pnpm
design:check`, `pnpm agents:check`, `pnpm skills:check` and docs checks pass.
- Plan/changelog updated with actual results and visual limitation accurately
  reported.

## 9. Existing Implementation Analysis

- `frontend/.github/skills/frontend-accessibility/SKILL.md` has a binary gate that
  requires recording inspected screen/viewport/theme/states and not claiming
  PASS when browser inspection is unavailable, but does not require
  before-and-after screenshots, Storybook comparison, full category list, or
  the phrase "visually unverified". Its required phrase checks cover
  `visual self-review`, `measurable visual standards`,
  `AI-generated UI anti-patterns`, `visual quality gate`, `browser inspection`
  and docs links.
- `frontend/AGENTS.md` requires the skill, visual self-review and honest
  limitation reporting; lacks explicit screenshot/Storybook/visually unverified
  requirements.
- `docs/ux/README.md` completion gate describes browser inspection when
  available and the `Visual gate: NOT VERIFIED — browser inspection
unavailable` line; lacks screenshot and Storybook comparison wording.
- `docs/ux/GUIDELINES.md` Visual self-review lists checks and records inspected
  evidence, but not before-and-after screenshots, Storybook examples or the
  phrase "visually unverified".
- `scripts/documentation/validate-design-governance.mjs` required reference phrases and tests
  (`scripts/documentation/validate-design-governance.test.mjs`) need updated fixtures and
  negative coverage for any new required phrases.

## 10. Impact Analysis

Affected: visual-quality skill, AGENTS.md, docs/ux README and GUIDELINES,
design governance checker and its tests, record and changelog. No application
source, CSS, ports, contracts or tests outside governance tests change.

## 11. Architecture and Design

- Preserve authority hierarchy: GUIDELINES define criteria; skill operationalizes
  the mandatory gate; AGENTS requires activation/evidence; design governance
  checker enforces discoverability of the evidence phrases.
- Add the mandatory rendered gate within the skill's validation section and
  checklist rather than creating a new document.
- Extend existing governance phrase lists and fixtures; no additional validator.

## 12. Alternatives Considered

- Adding E2E or screenshot regression automation was rejected by policy and
  task constraints.
- Creating a new visual gate scanner was rejected; the existing design
  governance checker is the canonical phase validator.
- Replacing the existing NOT VERIFIED line was rejected; preserve its format
  and append "visually unverified" reporting.

## 13. Technical Decisions

- Required phrase additions: `before-and-after screenshots`, `Storybook
examples`, `visually unverified` in visual skill and frontend AGENTS.
- Mandatory gate explicitly names all requested review categories.
- Screenshot requirement applies only when browser inspection capabilities are
  available; otherwise report the implementation as visually unverified.

## 14. Implementation Strategy

1. Create and validate this record and planned changelog entry; coordinate
   Nex UI IMP-0035; validate records.
2. Update skill, AGENTS, docs/ux README and GUIDELINES.
3. Extend design governance checker required phrases and tests with valid and
   missing cases.
4. Run governance/design/agents/skills tests and docs checks, formatting; record
   actual results and update plan/changelog.

## 15. Atomic Commit Plan

One NexSignVault governance commit covering skill, AGENTS, UX docs, checker,
tests, record and changelog. Runtime Git mutation is prohibited; leave changes
unstaged and report the boundary.

## 16. Detailed Implementation

Made the rendered visual quality gate mandatory in
`.github/skills/frontend-accessibility/SKILL.md`, `AGENTS.md`, `docs/ux/README.md`, and
the `docs/ux/GUIDELINES.md` visual self-review. The instructions now require
inspecting the rendered interface against the approved Resend-inspired visual
identity for typography, spacing, alignment, component proportions, visual
hierarchy, color usage, responsiveness, interactive states, loading states,
and light and dark themes; capturing and recording before-and-after screenshots
and comparing rendered components against approved Nex UI Storybook examples
when browser inspection is available; treating lint, TypeScript, build, and
unit success as insufficient evidence; and explicitly reporting an
implementation as visually unverified when inspection cannot be performed.
Also repaired the malformed typography/decoration/table workflow paragraph in
the visual-quality skill while preserving the required sections and phrases.
Extended `scripts/documentation/validate-design-governance.mjs` required phrases with
`before-and-after screenshots`, `Storybook examples`, and `visually unverified`
for UX index, guidelines, visual-quality skill and AGENTS, and updated
`scripts/documentation/validate-design-governance.test.mjs` fixtures plus negative tests. No
application code, CSS, E2E tooling or unrelated changes were made.

## 17. Affected Files and Modules

- `.github/skills/frontend-accessibility/SKILL.md`
- `AGENTS.md`
- `docs/ux/README.md`, `docs/ux/GUIDELINES.md`
- `scripts/documentation/validate-design-governance.mjs`,
  `scripts/documentation/validate-design-governance.test.mjs`
- record and `CHANGELOG.md`

## 18. Public API and Contract Changes

None.

## 19. Dependencies

None.

## 20. Data and State Changes

None.

## 21. Security Considerations

None.

## 22. Performance Considerations

Negligible; checker phrase list grows slightly.

## 23. Accessibility Considerations

Mandatory review explicitly covers interactive states, loading states,
responsiveness and theme parity; existing accessibility instructions remain.

## 24. Internationalization Considerations

None; instructions remain English documentation.

## 25. Theme and UI/UX Considerations

Mandatory gate explicitly requires light and dark theme inspection plus
typography, spacing, alignment, proportion, hierarchy and color review.

## 26. Error Handling

Governance checker reports missing required phrases with file paths and phrase
text; tests cover valid and missing fixtures.

## 27. Edge Cases

- Skill and AGENTS must stay under the 200-line limits.
- Phrase checks normalize Markdown whitespace; phrases chosen to survive line
  wrapping.
- Existing required headings/phrases remain for compatibility.

## 28. Unit Testing Strategy

Update `scripts/documentation/validate-design-governance.test.mjs` fixture documents with new
phrases and add a negative test that verifies missing screenshot/Storybook/
visually-unverified phrases are reported. Run existing governance test suites
and docs checks; no browser/E2E tests.

## 29. Actual Unit Test Results

`pnpm exec vitest run scripts/documentation/validate-design-governance.test.mjs scripts/governance/validate-agent-instructions.test.mjs scripts/governance/validate-skill-structure.test.mjs scripts/governance/validate-quality-integrity.test.mjs`
passed 4 files and 94 tests, including the new governance phrase negative cases.

## 30. Quality Gate Results

`pnpm implementation:validate` passed; `pnpm design:check` validated 6 design
governance documents and 17 design quality requirements; `pnpm agents:check`
validated 19 AGENTS.md files, 6 custom agent profiles, and registered
boundaries; `pnpm skills:check` validated 9 skills, catalog, activation matrix,
and the 200-line limit; touched-file Prettier passed. `pnpm quality` was
attempted and blocked during the custom ESLint plugin build by pre-existing
TypeScript errors in unrelated in-progress IMP-0042 files
(`packages/eslint-plugin-nexsignvault/src/rules/no-inline-style-overrides.ts`
and `no-unsupported-component-variants.ts`); these were not caused by this
change and were not suppressed.

Visual gate: NOT VERIFIED — browser inspection unavailable; this governance
change contains no rendered UI. No rendered interface or component output was
modified, so no screenshots were applicable; no visual verification is claimed.

## 31. Migration and Compatibility

No application/API migration. Skill/AGENTS consumers gain stricter mandatory
completion criteria; governance checker requires updated documented phrases.

## 32. Rollback Strategy

Revert skill/AGENTS/UX docs/checker/tests/record/changelog; no data or API
migration.

## 33. Risks and Mitigations

- Risk of exceeding instruction line limits: keep additions concise and verify
  `pnpm agents:check`/`pnpm skills:check`.
- Risk of phrase mismatch due to wrapping: use short phrases and normalized
  whitespace matching.
- Risk of claiming visual verification: record explicitly that no rendered UI
  changed in this governance task and browser inspection was unavailable.

## 34. Known Limitations

Automated checks verify documented gate presence only and cannot inspect
rendered output. This task changes documentation/governance only, so no
rendered interface changed; browser inspection remains unavailable in this
headless session.

## 35. Implementation Deviations

No application source, CSS, contract, or E2E tooling changes were made. As a
documentation/governance-only change, the rendered visual gate has no affected
interface to inspect; browser inspection was unavailable and no screenshots
were applicable. The existing `Visual gate: NOT VERIFIED — browser inspection
unavailable` evidence format was preserved while adding explicit visually
unverified reporting. The pre-existing IMP-0042 TypeScript errors in the custom
ESLint plugin were reported as blockers rather than fixed or suppressed.

## 36. Implementation Progress

- 2026-12-26: Audit completed; record created.
- 2026-12-26: Updated visual-quality skill, AGENTS.md, UX README and
  GUIDELINES with the mandatory rendered gate, screenshot evidence, Storybook
  comparison and visually unverified reporting.
- 2026-12-26: Extended design governance required phrases and tests; focused
  tests, policy checks and formatting passed; full quality attempted and
  blocked by pre-existing IMP-0042 TypeScript errors; record and changelog
  finalized.

## 37. Related Resources

- [Nex UI visual gate record](../../../../nex-ui/docs/implementation-plan/0035-mandatory-visual-quality-gate.md)
- [UX guidelines](../ux/GUIDELINES.md)
- [UX governance](../ux/README.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)

## 38. Final Outcome

Completed. NexSignVault's visual-quality skill, AGENTS instructions, UX
governance index and guidelines now make rendered visual inspection mandatory
with the required review categories, before-and-after screenshots when browser
inspection is available, approved Nex UI Storybook comparison, explicit
insufficiency of lint/TypeScript/unit checks, and visually unverified
reporting. Design governance enforces the new evidence phrases with unit
coverage. Focused governance tests, design/agents/skills checks and formatting
passed; full `pnpm quality` remains blocked by pre-existing IMP-0042 TypeScript
errors in unrelated rule files. No rendered UI changed and browser inspection
was unavailable.

## 39. Validation Plan

Run focused governance tests:
`pnpm exec vitest run scripts/documentation/validate-design-governance.test.mjs scripts/governance/validate-agent-instructions.test.mjs scripts/governance/validate-skill-structure.test.mjs`.
Run `pnpm design:check`, `pnpm agents:check`, `pnpm skills:check`,
`pnpm implementation:validate`, touched-file Prettier, and attempt
`pnpm typecheck` / `pnpm quality` (report pre-existing blockers honestly).
Confirm the skill and AGENTS state the mandatory rendered gate, before-and-after
screenshots when available, approved Nex UI Storybook examples comparison,
insufficiency of lint/TypeScript/unit tests, and visually unverified reporting,
and confirm missing new phrases fail the governance checker. Record that no
rendered UI changed and browser inspection was unavailable. Update sections
29/30 and changelog with actual results.
