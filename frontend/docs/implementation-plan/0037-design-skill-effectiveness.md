---
id: IMP-0037
title: "Design skill effectiveness and mandatory UI consultation"
repository: nexsignvault/frontend
area: "ux"
type: "governance"
status: COMPLETED
created: 2026-12-26
updated: 2026-12-26
completed: 2026-12-26
related_implementations: ["nex-ui:IMP-0028", "IMP-0036"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0037 — Design skill effectiveness and mandatory UI consultation

## 1. Executive Summary

Audit and strengthen NexSignVault's existing UX instructions and
visual-quality skill so any agent modifying visible UI must consult concrete,
measurable rules before implementing and must complete a binary visual quality
gate before declaring completion. Remove subjective requirements, add approved
and prohibited patterns, and enforce critical instruction phrases through the
existing design-governance validator. No application components are changed.

## 2. Background and Context

NexSignVault owns `docs/ux/GUIDELINES.md`, `ANTI_PATTERNS.md`,
`PAGE_ARCHETYPES.md`, `docs/ux/README.md`,
`.github/skills/frontend-accessibility/SKILL.md`, `SKILL_ACTIVATION.md`, and
`frontend/AGENTS.md`. IMP-0036 added measurable standards and anti-patterns,
but some subjective wording remains ("refined, premium"), the skill activation
language does not clearly block every visible UI/style edit, the visual gate is
descriptive rather than a pass/fail checklist with evidence record, and the
validator only requires section headings/phrases but not the key instruction
phrases that force skill consultation.

## 3. Problem Statement

Agents can comply with presence checks while still treating visual guidance as
optional, skipping skill activation for small component/style edits, relying on
subjective adjectives, or declaring work complete on green unit tests without a
recorded visual gate. This allows generic AI aesthetics to recur.

## 4. Motivation

The only defense for subjective visual judgment is explicit instructions applied
before and after implementation. Mandatory skill activation, concrete criteria,
prohibited patterns, and a binary gate make compliance auditable from the
record and skill.

## 5. Objectives

- Remove residual subjective design requirements.
- Rename required "Professional SaaS composition" heading to a concrete
  "Dense task-first SaaS composition" heading in docs/validator/tests.
- Make visual-quality skill activation mandatory for any visible UI, page,
  form, dialog, table, spacing, radius, color, theme, or layout/copy change.
- Add a concrete approved/prohibited pattern checklist and binary visual quality
  gate with required evidence/limitation recording to the existing skill.
- Require reading/activating the skill in AGENTS and SKILL_ACTIVATION, and
  record the chosen archetype/composition and gate result.
- Extend design-governance required phrases for measurable standards,
  AI-generated anti-patterns, skill consultation and visual gate.
- Update validator tests and run all available gates; no UI source changes.

## 6. Non-Objectives

- Modifying React components, CSS, tokens, vendor artifact, or business logic.
- Adding new skills, docs, or validators; existing hierarchy is authoritative.
- Adding browser/E2E automation.

## 7. Requirements

- GUIDELINES intro and sections use concrete criteria only; Resend remains the
  principle reference with measurable translation.
- Required heading changes applied consistently in GUIDELINES, validator, and
  tests; AGENTS/skill stay <=200 lines.
- visual-quality skill has explicit "Activation (mandatory)" scope for any
  visible UI edit, concrete measurable checks, AI anti-pattern list/link,
  approved/prohibited examples, and a binary gate that forbids claiming pass
  when browser inspection was unavailable.
- AGENTS and SKILL_ACTIVATION explicitly require consulting the skill before
  UI implementation and before completion.
- Validator requires phrases including "measurable visual standards",
  "AI-generated UI anti-patterns", "visual quality gate", and "browser
  inspection"; tests verify removal produces findings.
- No application component files change.

## 8. Acceptance Criteria

- No subjective adjectives remain as design requirements.
- Skill activation and AGENTS clearly block UI edits until visual-quality skill
  steps 1–3 are read/completed.
- Binary visual gate and evidence/limitation record exist in skill and are
  referenced from ANTIPATTERNS/README/AGENTS.
- `pnpm test:quality-integrity`, `pnpm design:check`, `pnpm agents:check`,
  `pnpm skills:check`, and formatting pass; broader quality gate status is
  reported honestly without suppression.
- Plan/changelog record actual results and limitations.

## 9. Existing Implementation Analysis

- `docs/ux/GUIDELINES.md` has measurable standards and AI anti-patterns but
  begins with subjective "refined, neutral, premium SaaS experience" and uses
  "Professional SaaS composition" heading.
- `.github/skills/frontend-accessibility/SKILL.md` is ~100 lines and detailed but its
  activation wording is not explicitly blocking for every visible UI/style edit;
  validation section has guidance but no binary pass/fail record format.
- `frontend/AGENTS.md` requires reading docs/ux/README and activating skill, but
  does not explicitly require recording the arquetipo/composition and binary
  gate outcome.
- `SKILL_ACTIVATION.md` has a general visual-quality row.
- `scripts/documentation/validate-design-governance.mjs` requires section headings and some
  reference phrases; does not verify the new instruction phrases.

## 10. Impact Analysis

Affected files: UX guidelines/anti-patterns/README/page archetypes (minor
wording), visual-quality skill, SKILL_ACTIVATION, frontend AGENTS,
design-governance validator/tests, implementation record/changelog. No source
components/CSS/API/vendor changes.

## 11. Architecture and Design

- Keep the existing five-layer UX authority hierarchy; no new documents/skills.
- Update required heading list in validator and tests; docs updated to match.
- Add required reference phrases for guidelines/skill/AGENTS; unit fixtures
  updated to include them and assert failure when omitted.
- Add a concise binary gate checklist + evidence template to the skill and
  reference it from README/AGENTS.

## 12. Alternatives Considered

- Creating a new "professional design" skill was rejected; visual-quality is
  already the owner.
- Adding new lint checks for prose was rejected; existing governance validator
  - phrase requirements and tests are sufficient.
- Leaving subjective intro text because it is aspirational was rejected; the
  task requires replacing subjective instructions with concrete rules.

## 13. Technical Decisions

- New required heading: "### Dense task-first SaaS composition".
- Required phrases locked by validator: "measurable visual standards",
  "AI-generated UI anti-patterns", "visual quality gate", "browser inspection".
- Visual gate uses explicit PASS/FAIL checks and a documented limitation line
  when browser/screenshot inspection is unavailable; green tests are never
  sufficient.
- Scope is instructions/docs/validator/tests only.

## 14. Implementation Strategy

1. Create this record and planned changelog entry; coordinate IMP-0028.
2. Audit/replace subjective wording in UX docs/skills/AGENTS.
3. Add mandatory activation, binary visual gate, and consultation evidence
   instructions.
4. Update validator/tests for renamed heading and required phrases.
5. Run governance/docs/skills/agents/format checks and report broader quality
   gate status honestly.

## 15. Atomic Commit Plan

One instructions-only NexSignVault commit for UX docs, skill, activation, AGENTS,
validator/tests, record and changelog; paired with Nex UI IMP-0028 commit.
Runtime Git mutation is prohibited; leave unstaged and report boundary.

## 16. Detailed Implementation

Removed subjective intro language and renamed the required heading to "Dense
task-first SaaS composition". Added "Measurable acceptance criteria" with a
binary visual quality gate, evidence and unavailable-browser limitation rules.
Made visual-quality skill activation mandatory for any visible UI/style change,
added required measurable/anti-pattern/gate phrases, updated AGENTS, UX README,
and SKILL_ACTIVATION, and extended the design-governance validator/tests to
enforce the instruction phrases. No application components were changed.

## 17. Affected Files and Modules

- `docs/ux/GUIDELINES.md`, `ANTI_PATTERNS.md`, `README.md`,
  `PAGE_ARCHETYPES.md` (wording only)
- `.github/skills/frontend-accessibility/SKILL.md`, `SKILL_ACTIVATION.md`
- `frontend/AGENTS.md`
- `scripts/documentation/validate-design-governance.mjs`,
  `scripts/documentation/validate-design-governance.test.mjs`
- record/changelog

## 18. Public API and Contract Changes

None.

## 19. Dependencies

No new dependencies.

## 20. Data and State Changes

None.

## 21. Security Considerations

No security-sensitive changes.

## 22. Performance Considerations

No runtime changes.

## 23. Accessibility Considerations

Instructions keep and reinforce keyboard, focus, contrast, target size,
reduced-motion, localization, and assistive-semantics requirements.

## 24. Internationalization Considerations

No app copy/locale changes; documentation remains English.

## 25. Theme and UI/UX Considerations

Measurable standards cover light/dark/system themes, responsive reflow, and
interactive/loading states; no UI code changes.

## 26. Error Handling

Design-governance validator reports missing headings/phrases; unit tests prove
negative cases fail with actionable messages.

## 27. Edge Cases

- AGENTS/skill remain <=200 physical lines.
- Phrase matching normalizes line-wrapped Markdown.
- Docs link anchors remain valid after heading rename
  (`design-quality-requirements` anchor is unchanged).
- Removing a required instruction phrase must fail governance tests.
- Existing pre-existing lint/typecheck debt may still block full `pnpm quality`;
  report it without disabling checks.

## 28. Unit Testing Strategy

Update design-governance fixtures for renamed heading and new required phrases;
add a test that removed measurable/anti-pattern/skill-gate phrase is reported.
Run `pnpm test:quality-integrity`, `pnpm design:check`, `pnpm agents:check`,
`pnpm skills:check`, and format checks.

## 29. Actual Unit Test Results

`pnpm exec vitest run scripts/documentation/validate-design-governance.test.mjs
scripts/governance/validate-agent-instructions.test.mjs scripts/governance/validate-skill-structure.test.mjs` passed 50 tests.
`pnpm test:quality-integrity` passes.

## 30. Quality Gate Results

`pnpm design:check` validated 6 design-governance documents and 17 design
quality requirements. `pnpm agents:check` validated 19 AGENTS files, 6 custom
agent profiles, and registered boundaries; `pnpm skills:check` validated 9
skills and the 200-line limit. Touched-file Prettier check passed. Full
`pnpm quality` remains blocked by pre-existing unrelated ESLint/TypeScript debt
from prior work; no validation was weakened or suppressed.

## 31. Migration and Compatibility

No product/API impact. Doc anchor `#design-quality-requirements` remains
unchanged; headings updated consistently across docs/validator/tests.

## 32. Rollback Strategy

Revert docs/skill/activation/AGENTS/validator/tests/record/changelog; no source
rollback required.

## 33. Risks and Mitigations

- Risk of line-limit violations: keep additions concise and run skill checks.
- Risk of doc/validator mismatch: update required heading/phrases and fixtures
  in the same change and run governance tests.
- Risk of conflict with Nex UI wording: coordinate exact heading/phrase updates
  with IMP-0028.

## 34. Known Limitations

Instructions cannot automatically judge all rendered aesthetics; this change
strengthens deterministic guidance, activation and evidence requirements. No
component/UI source is changed in this task.

## 35. Implementation Deviations

Instructions-only scope was respected; no component/CSS/vendor changes were made
in this record. Full repository `pnpm quality` cannot pass until pre-existing
unrelated lint/typecheck errors from prior work are resolved.

## 36. Implementation Progress

- 2026-12-26: Skill/doc audit completed; record created.
- 2026-12-26: Updated UX guidelines, visual-quality skill, UX README,
  activation matrix, AGENTS, validator and tests; governance/docs/skills/agents
  checks passed; finalized record and changelog.

## 37. Related Resources

- [Nex UI skill-effectiveness record](../../../../nex-ui/docs/implementation-plan/0028-design-skill-effectiveness.md)
- [AI aesthetic elimination record](./0036-ai-aesthetic-elimination.md)
- [UX governance](../ux/README.md)
- [Visual quality skill](../../../.github/skills/frontend-accessibility/SKILL.md)

## 38. Final Outcome

Completed for the instructions-only scope. NexSignVault now requires mandatory
visual-quality skill consultation for any visible UI/style edit, provides
measurable standards, measurable acceptance criteria, explicit AI-generated UI
anti-patterns, and a binary visual quality gate with evidence/limitation
recording. Design-governance, agents, skills, and formatting checks pass; full
repository quality remains blocked only by pre-existing unrelated lint/typecheck
debt.

## 39. Validation Plan

Run `pnpm test:quality-integrity` (including
`scripts/documentation/validate-design-governance.test.mjs`), `pnpm design:check`,
`pnpm agents:check`, `pnpm skills:check`, grep for subjective requirement terms,
and Prettier checks. Confirm required phrases fail when removed via unit tests.
Attempt `pnpm quality`/`make quality` and report any pre-existing unrelated
blockers without suppression. Update sections 29/30 and changelog with actual
results.
