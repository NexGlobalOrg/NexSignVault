---
id: IMP-0047
title: "Shared README and repository documentation standards"
repository: nexsignvault/frontend
area: "documentation"
type: "documentation"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["IMP-0046", "nex-ui:IMP-0050"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0047 — Shared README and repository documentation standards

## 1. Executive Summary

Establish the same canonical README and repository documentation standard in
NexSignVault that Nex UI adopts, while preserving NexSignVault's independent
brand, product claims, commands, and self-hosting requirements. Define one
centered theme-aware README identity block, badge and navigation rules,
standardized screenshot organization, dimensions, naming, format, and capture
procedure, concise professional writing rules, and explicit documentation
update triggers. Move README screenshots into a dedicated readme asset
directory, recapture them at the standard viewports, fix broken local links,
add a dependency-free documentation validator and tests, wire it into the
existing documentation and root gate, and update AGENTS and existing skills
without duplicating policy.

## 2. Background and Context

NexSignVault's root README was recently redesigned with centered branding,
screenshots, capabilities, architecture, configuration, and self-hosting
content. Its screenshots are full-page PNG files in `frontend/docs/screenshots/`
at dimensions that differ from Nex UI's WebP captures. Nex UI has README
validation and a screenshot guide; NexSignVault has neither. A local Markdown
reference audit found 73 broken links in five docs and one invalid fragment;
all other internal local references resolve. The root README and frontend
README link to documentation that includes these files.

## 3. Problem Statement

The two repositories do not share documented README presentation, screenshot,
writing, or maintenance rules. NexSignVault cannot automatically prevent broken
Markdown links, broken fragments, invalid screenshots, obsolete screenshot
assets, stale commands, or unstandardized README markup. Screenshot capture and
maintenance are undocumented, and changes to documented behavior have no
explicit README update requirement.

## 4. Motivation

Mirrored standards and local validators keep the projects visually consistent
at the repository entry point without coupling their identities or build
pipelines. Automated local reference and screenshot checks catch broken links,
obsolete assets, and installation drift before review, and the documentation
contract ensures README changes accompany functionality or visual changes.

## 5. Objectives

- Define the canonical README and repository documentation standard in
  `frontend/docs/engineering/DOCUMENTATION_STANDARDS.md`, aligned with the Nex
  UI standard but self-contained and project-specific.
- Standardize the README centered identity block, logo presentation and
  proportions, badge organization, navigation order, and GitHub light/dark
  compatibility.
- Standardize README screenshots under `frontend/docs/screenshots/readme/` as
  WebP files named `surface-theme-viewport.webp`, with desktop 1440×1000 and
  mobile 390×844 viewport captures, light/dark pairs of equal dimensions, and
  descriptive alt text.
- Document the screenshot capture/maintenance procedure in
  `frontend/docs/engineering/SCREENSHOT_GENERATION.md`.
- Add concise professional writing and documentation-update rules and link
  them from AGENTS and existing documentation-related skills.
- Add a dependency-free `frontend/scripts/documentation/validate-documentation.mjs` validator
  and focused tests covering README rules, local Markdown references/anchors,
  screenshot files/guide/orphans, documented commands, environment variables,
  and package/asset references.
- Integrate the validator into `pnpm docs:check`, `make repository-check`, and
  root-only pre-commit validation without duplicating existing checks.
- Fix broken local documentation links/fragments and remove obsolete screenshot
  assets after reference verification.
- Complete pending IMP-0046 and record this implementation in the changelog.

## 6. Non-Objectives

- No application runtime, component, contract, mock backend, build, or
  dependency changes.
- No product feature, security guarantee, self-hosting backend, or deployment
  work.
- No cross-repository runtime or test dependency; NexSignVault remains
  independently installable and buildable.
- No new Markdown lint dependency and no duplicate design/UX validator.
- No historical audit rewriting; historical records remain historical.

## 7. Requirements

- Preserve NexSignVault wordmark, primary color, Portuguese/English product
  context, and independent self-hosting documentation.
- Use only Markdown and GitHub-supported HTML.
- Keep README images under the approved readme screenshot path with the
  standard names, dimensions, format, pairing, alt text, and guide entries.
- Validate in-repository local Markdown links/assets/anchors; skip links that
  escape the repository root because standalone clones may not have siblings.
- Use Node built-ins and existing Vitest tooling; do not add dependencies.
- Keep skill and AGENTS files within existing 200-line limits and avoid
  duplicate or conflicting rules.
- Record results and blockers honestly; never suppress quality findings.

## 8. Acceptance Criteria

1. `frontend/docs/engineering/DOCUMENTATION_STANDARDS.md` exists and defines the
   shared identity, badges, navigation, writing, screenshot, update-trigger,
   and validation rules with NexSignVault paths/commands.
2. Root README follows the standard: single centered theme-aware light/dark
   logo with correct ratio, no duplicate H1/logo, compliant badges, ordered
   navigation, current screenshot references, and documentation links.
3. README screenshots are fresh WebP captures under
   `frontend/docs/screenshots/readme/` named with surface-theme-viewport,
   desktop 1440×1000 and mobile 390×844, equal light/dark dimensions,
   descriptive alt text, no orphans, and legacy PNGs removed after reference
   checks.
4. `frontend/docs/engineering/SCREENSHOT_GENERATION.md` documents current
   assets, capture steps, optimization, validation, cleanup, and review.
5. `frontend/scripts/documentation/validate-documentation.mjs` and focused tests validate all
   in-repository Markdown references/anchors, README rules, screenshot
   integrity, documented commands, environment variables, and package/asset
   references; the validator runs from `pnpm docs:check` and root repository
   checks.
6. All previously broken internal documentation links and fragment are fixed.
7. Existing documentation-related skills and AGENTS files reference the
   canonical standard and require README updates for affected changes without
   exceeding line limits.
8. Targeted checks and applicable quality gates pass, or pre-existing unrelated
   blockers are recorded exactly without suppression.
9. IMP-0046 and IMP-0047 records and changelog entries reflect actual results.

## 9. Existing Implementation Analysis

- Root `README.md` uses a centered wrapper with picture logo, description,
  badges, navigation, and status note; its nav omits Contributing and screenshot
  paths point to full-page PNGs under `frontend/docs/screenshots/`.
- `frontend/README.md` and root README link to architecture/UX/engineering docs;
  five documentation files contain 73 broken relative links
  (`ARCHITECTURE_COMPLIANCE.md`, `COMPONENT_INVENTORY.md`, plans 0025–0029) and
  `GUIDELINES.md` links one invalid anchor.
- `frontend/scripts/` contains governance, agents, skills, design, quality
  integrity, and layout/semantic validators but no Markdown/local asset
  validator.
- `pnpm docs:check` runs `pnpm lint`, agents checks, and design checks; root
  `repository-check` runs quality integrity, agents, and format checks; root
  pre-commit root-only branch runs quality integrity, agents, and format.
- `pnpm implementation:validate` passes. Existing baseline full-quality
  blockers exist outside this task: untracked ESLint plugin rule TypeScript
  errors and Prettier warnings in unrelated files; they must be reported if
  still present.
- Screenshot assets currently exist as four PNG files in
  `frontend/docs/screenshots/` with 1440×1013 and 390×1704 dimensions.

## 10. Impact Analysis

- `README.md` hero/nav/badges/screenshot paths/alt text and documentation links
  change.
- Screenshots are recaptured and stored under `frontend/docs/screenshots/readme/`;
  legacy screenshot files are removed.
- Broken documentation links in five files and one fragment are corrected.
- New standard and screenshot guide documents; updated quality-gates doc.
- New `frontend/scripts/documentation/validate-documentation.mjs` and tests; scripts/package.json,
  Makefile, and root hook integration; AGENTS/skills references.
- IMP-0046 finalized; IMP-0047 record and changelog added.
- No runtime/code/package dependency changes.

## 11. Architecture and Design

`DOCUMENTATION_STANDARDS.md` is the canonical policy. README, screenshot guide,
AGENTS, and skills reference it instead of copying mutable details. The
validator is a dependency-free Node ESM script with exported validation
functions used by a focused Vitest test and a CLI entrypoint; it reads
repository Markdown, README HTML, screenshot WebP headers, the screenshot
guide, package.json, Makefile, and `.env.example`. Tests cover positive and
negative mutations with temporary fixture content; no browser automation or
new packages.

## 12. Alternatives Considered

- Add a Markdown lint/remark dependency: rejected; required checks fit Node
  built-ins and adding a dependency violates the request.
- Only document rules without enforcement: rejected; broken links and asset
  drift would remain undetected.
- Duplicate Nex UI validator code verbatim: rejected; each repository owns an
  independent validator adapted to its paths, commands, and product docs.
- Reuse visual-quality skill for README docs: rejected; that skill owns rendered
  product UI; documentation maintenance is linked through the existing
  source-code documentation and compliance/quality skills plus AGENTS.

## 13. Technical Decisions

- Screenshot standard: `frontend/docs/screenshots/readme/`, WebP quality 85,
  `surface-theme-viewport.webp`, desktop 1440×1000 viewport, mobile 390×844
  viewport, paired light/dark equal dimensions, alt text naming view/theme.
- README hero standard: one centered wrapper containing picture logo, concise
  description, badge row, navigation row, optional status note; no H1; nav
  links point to existing H2 sections in document order.
- Validation scope: all in-repository Markdown links, local assets, and anchors;
  skip paths that escape repository root; ignore code spans/blocks; validate
  README-specific rules and screenshot/guide/orphan integrity; commands and
  env vars checked against source of truth.
- Documentation checks run from `pnpm docs:check`, `make repository-check`, and
  the root-only pre-commit path; test suite runs through existing Vitest and
  `test:quality-integrity`.
- Existing skills are updated with links/obligations rather than adding a
  redundant documentation skill.

## 14. Implementation Strategy

1. Validate this record and planned changelog entry.
2. Recapture README screenshots from the running application at standard
   viewports in light/dark desktop/mobile; convert to WebP in
   `frontend/docs/screenshots/readme/`; inspect and remove legacy assets after
   reference search.
3. Add the documentation standard and screenshot guide; update quality gates
   and repository references.
4. Update README hero/nav/badges/screenshots/links; fix the 73 internal broken
   links and one invalid fragment.
5. Add `frontend/scripts/documentation/validate-documentation.mjs` and tests; wire scripts,
   docs:check, Makefile, and root pre-commit.
6. Update root/frontend AGENTS, docs/scripts AGENTS, and existing skills; keep
   line limits.
7. Run focused validator/tests, format, docs checks, implementation validation,
   and attempt full quality; record blockers.
8. Finalize IMP-0046 and IMP-0047 records and changelog; leave changes unstaged.

## 15. Atomic Commit Plan

- Planning boundary: IMP-0047 record and planned changelog entry.
- Documentation contract/assets boundary: standard, screenshot guide, README,
  screenshot recapture/organization, link fixes.
- Validation boundary: documentation validator/tests, scripts/gate/hook
  integration, AGENTS/skills updates.
- Final traceability boundary: recorded results and completed status updates.

Git mutation is prohibited by the runtime; all work remains unstaged and the
commit boundaries are reported to the user.

## 16. Detailed Implementation

Implementation has not started. Planned outputs are listed in section 17 and
will be replaced with verified results after execution.

## 17. Affected Files and Modules

- `README.md`: hero/nav/badges/screenshot references/documentation links.
- `frontend/docs/engineering/DOCUMENTATION_STANDARDS.md`: new canonical standard.
- `frontend/docs/engineering/SCREENSHOT_GENERATION.md`: new capture guide.
- `frontend/docs/engineering/QUALITY_GATES.md`, `frontend/docs/AGENTS.md`: gate
  and documentation references.
- `frontend/docs/screenshots/readme/*.webp`: new standard screenshots.
- `frontend/docs/screenshots/nexsignvault-*.png`: removed obsolete assets.
- `frontend/docs/architecture/ARCHITECTURE_COMPLIANCE.md`,
  `frontend/docs/architecture/COMPONENT_INVENTORY.md`,
  `frontend/docs/implementation-plan/0025` through `0029`,
  `frontend/docs/ux/GUIDELINES.md`: corrected local links/fragment.
- `frontend/scripts/documentation/validate-documentation.mjs` and
  `frontend/scripts/documentation/validate-documentation.test.mjs`: new validator/tests.
- `frontend/package.json`, `Makefile`, `.husky/pre-commit`: validation wiring.
- `AGENTS.md`, `frontend/AGENTS.md`, `frontend/scripts/AGENTS.md`, existing
  skills: standard references and update obligations.
- `frontend/docs/implementation-plan/0046-root-readme-product-presentation.md`,
  `frontend/docs/implementation-plan/0047-shared-readme-documentation-standards.md`,
  `frontend/CHANGELOG.md`: traceability updates.

## 18. Public API and Contract Changes

None. No application, package, OpenAPI, error catalog, or component contract
changes.

## 19. Dependencies

None. No package dependency, lockfile, or vendor artifact changes.

## 20. Data and State Changes

None. Screenshot capture uses local mock-mode browser state only; no persisted
application data or repository data migration occurs.

## 21. Security Considerations

README validation reads local files only and fetches no external URLs. Allowed
HTML tags/attributes exclude script/style/event handlers/inline styles. README
continues to state that demo data is fictional, browser storage is not a security
boundary, and secrets must not be placed in VITE variables. No credential or
publishing change.

## 22. Performance Considerations

The validator scans repository Markdown, image headers, and small config files
locally; repository size is modest and no network or build execution is needed.
Screenshots remain optimized WebP files.

## 23. Accessibility Considerations

Screenshot alt text describes view, content, and theme; the logo keeps the
accessible name `NexSignVault`; navigation labels are descriptive and target
visible headings. No runtime UI changes occur.

## 24. Internationalization Considerations

Repository documentation remains English; the application's Portuguese/English
behavior and screenshot locale scope are unchanged and screenshots remain from
the default Portuguese interface.

## 25. Theme and UI/UX Considerations

README logo uses existing light/dark SVG assets via GitHub's supported dark
color-scheme source; screenshot pairs cover both light and dark themes with
identical viewport dimensions. No application UI or CSS changes.

## 26. Error Handling

The documentation validator reports exact file/target/finding details and exits
nonzero; tests fail on positive-fixture findings and negative-fixture misses.
Missing guides, invalid screenshots, broken links/anchors, disallowed HTML,
stale commands/env vars, orphan screenshots, and missing documentation assets
produce actionable findings.

## 27. Edge Cases

- Local Markdown links inside fenced or inline code are ignored.
- Links escaping repository root are skipped as cross-repository references in
  a standalone checkout; paths with query/fragment/URL encoding are decoded.
- Links to directories and trailing slashes are allowed when the target exists.
- Anchor comparison uses GitHub-style heading slugs; duplicate heading anchors
  are detected where practical.
- Light/dark screenshot pairs are identified by surface and viewport; missing
  pairs, mismatched dimensions, wrong format/name/location, unreferenced assets,
  and missing guide entries are reported.
- Command checks understand `pnpm` built-ins and scripts, `make` targets, and
  `cd frontend` context from README code blocks.

## 28. Unit Testing Strategy

Add `frontend/scripts/documentation/validate-documentation.test.mjs` using Vitest (existing test
dependency) with temporary fixture maps/files and negative mutations for broken
links/anchors/assets, disallowed HTML, duplicate branding, invalid nav/badges,
invalid screenshot name/dimension/pair/orphan/guide entry, stale pnpm/make/env
references, missing required docs links, writing blacklist/emoji/placeholder
checks. Keep tests deterministic and local; no browser automation.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

Documentation-only change. README screenshot paths move to the standard readme
subdirectory; no runtime API, package, or consumer migration is needed. Existing
historical records are not rewritten beyond fixing broken relative links.

## 32. Rollback Strategy

Restore README, screenshot assets, docs, validator/tests, package/Makefile/hook
changes, AGENTS/skills, records, and changelog from the working tree or Git
history. No data or code rollback is required.

## 33. Risks and Mitigations

- Risk of breaking historical docs with link fixes: only rewrite path prefixes
  proven wrong by source paths, then run the validator.
- Risk of pre-existing full-quality blockers: run focused validator/tests and
  record exact blockers without modifying unrelated source or suppressing gates.
- Risk of screenshot recapture mismatch: capture light/dark pairs at identical
  viewport/scroll state, inspect visually, and validate WebP dimensions/pairs.
- Risk of over-broad validation: limit to in-repository links and documented
  source-of-truth checks; skip workspace sibling references.
- Risk of skill/AGENTS conflicts or line overflow: link canonical standard and
  run agents/skills checks.

## 34. Known Limitations

Rendered GitHub light/dark README appearance cannot be directly inspected here.
External URLs are not fetched. Cross-repository links in historical records are
outside standalone validation. Existing unrelated full-quality blockers may
prevent a clean `pnpm quality`/`make repository-check`; they will be recorded
with exact commands/results.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Audited AGENTS/skills, READMEs, screenshots, docs links, scripts,
  quality gates, and existing standards; created record and planned changelog
  entry. Implementation has not started.

## 37. Related Resources

- [Nex UI counterpart record](../../../../nex-ui/docs/implementation-plan/0050-readme-documentation-standards.md)
- [Root README](../../../README.md)
- [Frontend README](../../README.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Screenshot generation](../engineering/SCREENSHOT_GENERATION.md)
- [Brand identity](../branding/IDENTITY.md)
- [Repository hygiene](../engineering/REPOSITORY_HYGIENE.md)
- [IMP-0046 README presentation](./0046-root-readme-product-presentation.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Pending implementation and validation.

## 39. Validation Plan

Before implementation, validate this record and `CHANGELOG.md` with
`cd frontend && pnpm implementation:validate` and targeted Prettier check.

During implementation, verify:

- README hero has one centered block, one light/dark horizontal picture logo
  with correct SVG ratio and approved dimensions, no H1/duplicate logo,
  compliant badges, ordered navigation, and allowed GitHub HTML.
- README screenshots are current WebP assets under
  `frontend/docs/screenshots/readme/` named with surface-theme-viewport,
  desktop 1440×1000 and mobile 390×844, paired light/dark equal dimensions,
  descriptive alt text, listed in `SCREENSHOT_GENERATION.md`, no orphans or
  legacy files; inspect captures visually.
- All in-repository Markdown links, assets, and anchors resolve; cross-repo paths
  skipped; documented pnpm/make commands, VITE variables, and vendor paths match
  source files.
- AGENTS and skill line limits pass.

Commands:
`cd frontend && pnpm docs:validate`,
`pnpm exec vitest run scripts/documentation/validate-documentation.test.mjs`,
`pnpm test:quality-integrity`, `pnpm implementation:validate`,
`pnpm exec prettier --check` on touched files, `pnpm docs:check`,
`make repository-check`, and attempt `make quality`. Record exact results and
any pre-existing blockers without suppression. Finalize IMP-0046/IMP-0047 and
changelog with actual results; leave changes unstaged.
