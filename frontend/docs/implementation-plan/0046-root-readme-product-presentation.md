---
id: IMP-0046
title: "Root README product and self-hosting presentation"
repository: nexsignvault/frontend
area: "documentation"
type: "documentation"
status: PLANNED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["IMP-0023", "IMP-0043"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0046 — Root README product and self-hosting presentation

## 1. Executive Summary

Redesign the repository root `README.md` as a concise, professional product
entry point for NexSignVault as a self-hostable document management and
electronic signature platform, while stating plainly that the repository
currently delivers an interactive frontend prototype backed by a browser mock
API. Refresh the application screenshots from the current running application,
present verified implemented and planned capabilities separately, explain the
architecture, stack, local setup, configuration, and self-hosting limits, link
to canonical technical documentation, and describe Nex UI as an independent
dependency. Correct directly linked stale setup facts in
`frontend/README.md` so the linked documentation does not contradict the root
README. Register this change in `frontend/CHANGELOG.md` and record actual
validation results.

## 2. Background and Context

The root README was last changed on 2026-12-23 and describes an earlier
prototype state. The application has since added a workspace document library
with queued PDF upload, preview, metadata, rename, duplicate, download, and
deletion; contract-backed templates and contacts with search, status filters,
lifecycle mutations, and envelope recipient selection; URL-backed list state;
runtime workspace switching; localized preferences; and Nex UI 0.12.0 controls.
The documented user interface, sidebar destinations, screenshots, and Nex UI
tarball version no longer match the source.

## 3. Problem Statement

The root README does not present the product clearly to a new reader. It shows
a duplicate wordmark title and logo, contains screenshots that predate the
current five-section navigation, understates implemented document, template,
contact, and lifecycle capabilities, omits configuration and self-hosting
requirements, links few technical sources, and references an obsolete Nex UI
artifact version. Its status wording is accurate but is not paired with a
clear account of what the current prototype actually implements.

## 4. Motivation

A project entry point should let a reader understand the product, see the real
current interface, distinguish working functionality from planned capability,
and reproduce or self-host what exists without exaggeration. Accurate
documentation also prevents readers from assuming production signing, storage,
or authentication capabilities that the repository does not contain.

## 5. Objectives

- Present NexSignVault with one centered, theme-aware wordmark, a concise
  product description, minimal factual badges, and consistent navigation links.
- Explain the product value and the current prototype status without generic
  marketing language, emojis, or exaggerated claims.
- Replace the four outdated screenshots with fresh captures of the current
  running application in light and dark themes at desktop and mobile widths.
- List verified implemented prototype capabilities and clearly separate
  planned or unimplemented capabilities.
- Explain the architecture, technology stack, local development, environment
  configuration, and honest self-hosting requirements.
- Link to canonical architecture, UX, quality, contract, branding, security,
  contributing, and implementation-record documentation instead of duplicating
  long procedures.
- Explain that Nex UI is an independently maintained package consumed through
  public exports from a versioned local tarball, without a required sibling
  checkout.
- Correct directly linked stale setup statements in `frontend/README.md`.
- Add a traced implementation record and changelog entry, and record actual
  validation.

## 6. Non-Objectives

- No application behavior, component, contract, mock backend, build, or
  dependency changes.
- No new deployment infrastructure, backend service, container, hosting
  workflow, or production authentication.
- No redesign of unrelated technical documents or historical audit records.
- No new automated browser, screenshot, visual-regression, or link-test suite;
  screenshot capture and visual inspection remain manual documentation work.
- No license, security guarantee, certification, or publication claim.

## 7. Requirements

- Use only Markdown and GitHub-supported HTML.
- Use the existing light and dark horizontal wordmark assets in
  `frontend/public/branding/` and remove duplicated logo/title presentation.
- Keep the prototype status prominent and factual; never imply production
  signing, storage, authentication, or legal evidence.
- Derive every capability, version, command, environment variable, contract,
  and documentation link from inspected repository files.
- Capture screenshots from the locally running application; do not use
  mockups, generated images, or browser chrome.
- Keep all local image and documentation references valid.
- Format modified Markdown with the repository Prettier configuration.

## 8. Acceptance Criteria

1. Root `README.md` has a centered single wordmark that switches for GitHub
   light and dark themes, concise description, factual badges, and consistent
   section links.
2. Root README screenshots are fresh captures of the current application at
   consistent dimensions in light and dark themes, with descriptive alt text
   and no outdated navigation or simulated-content artifacts.
3. Root README contains an implemented-capabilities section and a separate
   planned/unimplemented section consistent with source and contract evidence.
4. Root README documents architecture, technology stack, local development,
   environment variables, and honest self-hosting requirements, with links to
   canonical technical docs.
5. Root README explains the independent Nex UI relationship and current public
   package consumption without implying an inseparable repository.
6. `frontend/README.md` no longer contradicts verified current implementation
   or the pinned Nex UI artifact.
7. `pnpm implementation:validate`, documentation formatting, local reference
   verification, and applicable repository quality checks pass, or any
   pre-existing blocker is recorded honestly.
8. Implementation record and changelog reflect actual work and validation.

## 9. Existing Implementation Analysis

- `README.md` currently duplicates a `# NexSignVault` title and horizontal
  logo, shows four Dec 23 screenshots, and describes only overview, envelope
  list, search, filters, details, notifications, and draft creation as
  implemented.
- Current `frontend/src/app/navigation.ts` exposes five sections: Overview,
  Envelopes, Documents, Templates, and Contacts. The old screenshots show
  additional Automation and Settings entries that are no longer rendered by
  `AppSidebarNavigation`.
- Current modules under `frontend/src/modules/` implement the five sections.
  Documents include queued PDF upload, listing, search, size filter, sorting,
  pagination, rename, duplicate, preview, download, and deletion. Templates
  support create, list, search, status filter, edit, duplicate, publish,
  archive, and an action that opens envelope creation. Contacts support create,
  list, search, status filter, edit, duplicate, archive, restore, and active
  contact selection during envelope creation.
- The canonical OpenAPI source `contracts/openapi/envelopes.yaml` documents
  workspace-scoped envelope, document, template, contact, search, and session
  operations, including envelope send and cancel endpoints. The web UI exposes
  draft creation and envelope details; send/cancel lifecycle contracts and mock
  handlers exist, but no send/cancel UI action was found.
- `frontend/package.json` pins `@nex-ui/react` to
  `file:vendor/gabrielalmeidaflores-nex-ui-0.12.0.tgz`; the archive declares
  `@gabrielalmeidaflores/nex-ui@0.12.0`. Root README references
  `nex-ui-react-0.2.0.tgz` and `frontend/README.md` references
  `nex-ui-react-0.5.0.tgz`.
- `frontend/src/main.tsx` starts the mock backend only when the API mode is
  mock and the build is development or explicit demo mode. `pnpm build` is a
  production build; `pnpm build:demo` selects demo mode. Production HTTP mode
  requires `VITE_API_BASE_URL` and an external API matching the OpenAPI
  contracts.
- `frontend/.env.example`, `.env.development`, `.env.demo`, and `.env.test`
  document the configuration keys. No `backend/` directory exists.
- Existing screenshots in `frontend/docs/screenshots/` are PNG files dated
  Dec 23 with dimensions 1440x1131 and 390x1507.

## 10. Impact Analysis

- Root `README.md` is rewritten; all local links and image paths must resolve.
- `frontend/README.md` receives minimal factual corrections to its Nex UI
  dependency status and prototype scope; its ownership, commands, and
  validation content remain.
- Four screenshot files under `frontend/docs/screenshots/` are replaced using
  their existing filenames and paths, preserving existing references.
- New record `frontend/docs/implementation-plan/0046-root-readme-product-presentation.md`
  and a matching `frontend/CHANGELOG.md` entry are added.
- No source, test, contract, lockfile, package, or generated-code changes.
- Prettier checks root README and frontend Markdown; implementation governance
  validates the record and changelog.

## 11. Architecture and Design

README outline in order: centered theme-aware wordmark with concise product
statement, factual status badges, and navigation links; short product
positioning paragraph with prototype scope; screenshots; implemented prototype
capabilities; planned and not implemented capabilities; architecture and
repository layout; technology stack; Nex UI relationship; local development;
configuration; self-hosting requirements; documentation links; contributing,
security, and license. The README links to canonical technical documents
instead of reproducing their procedures.

## 12. Alternatives Considered

- Keep the existing README and edit a few sentences. Rejected because the
  screenshots, product structure, self-hosting explanation, and dependent
  README facts are all stale or missing.
- Present the product as production-ready. Rejected because it would invent
  capabilities and contradict the repository state.
- Reuse existing screenshots. Rejected because they show removed navigation
  entries and predate the current interface.
- Create a pure-HTML marketing page. Rejected because the requirement limits
  the README to Markdown and GitHub-supported HTML and asks for restrained
  Resend-style presentation.

## 13. Technical Decisions

- Use one centered horizontal wordmark chosen with a GitHub-supported
  `picture` light/dark source selection and keep all text headings semantic.
- Use a small set of static factual badges: prototype status, stack summary,
  and no-license status. No star, download, or CI badges implying hosted
  activity.
- Frame screenshots at a stable desktop viewport and mobile viewport, in both
  light and dark themes, showing the current dashboard and document library
  where practical; reuse existing filenames and PNG format to avoid broken
  external references.
- State self-hosting only where evidence exists: static hosting of the demo
  build with SPA fallback, or the production bundle pointed at an external API
  implementing the canonical contract. Explicitly state that no backend,
  production authentication, secure storage, real signing, or legal evidence
  is included.
- Treat document/template/contact modules as implemented prototype
  capabilities where code, contracts, and display copy agree; avoid claiming
  unimplemented envelope attachment, signing, automation, or notification
  behavior.

## 14. Implementation Strategy

1. Add this implementation record and a planned changelog entry; run
   implementation governance validation.
2. Start the current application in mock development mode and inspect the live
   pages at desktop and mobile widths.
3. Capture fresh light/dark desktop and mobile screenshots from the real
   application, inspect them for chrome, overlays, loaders, cursor, clipping,
   and current navigation, and optimize file sizes if needed.
4. Rewrite the root README using verified facts and links.
5. Correct stale facts in `frontend/README.md`.
6. Validate local links/images, formatting, implementation governance, and
   applicable repository checks; record results in the record and changelog.
7. Finalize the record and mark it complete only after acceptance criteria
   pass.

## 15. Atomic Commit Plan

- Documentation record boundary: add IMP-0046 record and planned changelog
  entry.
- README delivery boundary: update root README, refresh the frontend README
  facts, and replace the four screenshots with current captures.
- Final traceability boundary: record validation outcomes and finalize the
  record and changelog after checks pass.

The runtime prohibits Git staging and commits, so these boundaries are
recorded for the user and all changes remain unstaged.

## 16. Detailed Implementation

Implementation has not started. The README draft, screenshot capture details,
and linked README corrections will be recorded after execution.

## 17. Affected Files and Modules

- `README.md`: complete product entry point redesign.
- `frontend/README.md`: targeted correction of stale Nex UI artifact and
  prototype scope statements.
- `frontend/docs/screenshots/nexsignvault-light-desktop.png`: refreshed capture.
- `frontend/docs/screenshots/nexsignvault-dark-desktop.png`: refreshed capture.
- `frontend/docs/screenshots/nexsignvault-light-mobile.png`: refreshed capture.
- `frontend/docs/screenshots/nexsignvault-dark-mobile.png`: refreshed capture.
- `frontend/docs/implementation-plan/0046-root-readme-product-presentation.md`:
  implementation record.
- `frontend/CHANGELOG.md`: Unreleased entry.

## 18. Public API and Contract Changes

None. No public component, package export, OpenAPI source, error catalog, or
application interface changes.

## 19. Dependencies

None. No package versions, lockfile, vendor artifacts, or tooling change.

## 20. Data and State Changes

None. Screenshot capture uses browser local storage and IndexedDB only in the
local development session; no repository data or migration is produced.

## 21. Security Considerations

Documentation must not claim production authentication, authorization, secure
storage, electronic-signature validity, compliance, or certifications. The
README states that demo records are fictional, browser persistence is not a
security boundary, and secrets must not be placed in `VITE_*` variables.

## 22. Performance Considerations

Screenshots should remain reasonably small and consistent. Existing optimized
PNG dimensions and sizes serve as the baseline; captures may be optimized
without reducing readability below legible interface text.

## 23. Accessibility Considerations

Screenshots receive descriptive alt text naming the page, visible content, and
theme. Logo retains its accessible name. Headings follow a logical hierarchy
across the README; badges and navigation links use short descriptive text.

## 24. Internationalization Considerations

The README is written in English, while the application supports Portuguese
(Brazil) and English and defaults to Portuguese. Screenshots may show the
default Portuguese interface; alt text names the interface views without
assuming English UI text.

## 25. Theme and UI/UX Considerations

The centered wordmark switches between light and dark assets through the
GitHub-supported picture source mechanism. Screenshot pairs use matching
routes, framing, and dimensions for both themes. No UI source or styling
changes are made.

## 26. Error Handling

The capture session waits for fonts and asynchronous mock requests, closes
overlays, and retries failed captures. The README validation step reports and
resolves broken local links or image paths before completion.

## 27. Edge Cases

- GitHub's dark-theme rendering depends on the picture source media query;
  both logo assets are verified to exist.
- Wide desktop screenshots scale to README width; mobile screenshots retain
  their narrow structure.
- Long documentation URLs and table widths are checked by Prettier and link
  validation.
- Screenshots must not show transient loading skeletons, toasts, hover/focus
  states, or the support/demo banner if it is not part of the current UI.

## 28. Unit Testing Strategy

No source behavior changes require new unit tests. Run the existing
implementation-governance tests and canonical documentation/quality checks.
Screenshot capture and visual inspection are manually performed documentation
evidence, not browser automation committed to the repository.

## 29. Actual Unit Test Results

To be recorded after execution.

## 30. Quality Gate Results

To be recorded after execution.

## 31. Migration and Compatibility

No breaking changes. Existing screenshot filenames are retained so external
links to the previous asset paths continue to resolve. Historical
implementation records may mention older file states and are not rewritten.

## 32. Rollback Strategy

Restore the previous root README, frontend README sections, and screenshot
files from the working tree or repository history; remove the IMP-0046 record
and its changelog entry. No data or API rollback is required.

## 33. Risks and Mitigations

- Risk of overstating prototype capabilities: derive capability statements
  from source, locale copy, and contracts and keep the status statement
  prominent.
- Risk of stale screenshot content: capture from the current development
  server and inspect the rendered navigation and pages before committing.
- Risk of broken local links: run a local link/image existence check and
  Prettier formatting.
- Risk of mismatched frontend README facts: apply minimal corrections to the
  directly linked setup document.
- Risk of full quality gate blockers from unrelated pre-existing debt: run
  focused documentation checks first and attempt the full gate, recording any
  blocker without suppressing checks.

## 34. Known Limitations

The rendered GitHub page cannot be inspected directly from this environment;
verification covers source, local references, asset dimensions, live local
application captures, and selected screenshot visual inspection. The
JavaScript production bundle size warning and other pre-existing warnings, if
observed by quality checks, are reported without suppression. No production
self-hosting backend is included in this repository.

## 35. Implementation Deviations

None at planning time.

## 36. Implementation Progress

- 2026-12-26: Read repository instructions and technical documentation;
  audited current README, screenshots, navigation, modules, configuration,
  contracts, and package versions; created this record and added the planned
  changelog entry. Implementation has not started.

## 37. Related Resources

- [Frontend changelog](../../CHANGELOG.md)
- [Implementation traceability](../engineering/IMPLEMENTATION_TRACEABILITY.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [Repository hygiene](../engineering/REPOSITORY_HYGIENE.md)
- [Architectural contracts](../architecture/ARCHITECTURAL_CONTRACTS.md)
- [Product implementation progress](../audits/2026-12-24-consolidation-readiness/PRODUCT_IMPLEMENTATION_PROGRESS.md)
- [Brand identity](../branding/IDENTITY.md)
- [Root README](../../../README.md)
- [Frontend README](../../README.md)
- [Canonical API contract](../../../contracts/openapi/envelopes.yaml)

## 38. Final Outcome

Pending implementation and validation.

## 39. Validation Plan

Before implementation, validate the record and changelog with
`cd frontend && pnpm implementation:validate` and formatting with
`pnpm exec prettier --check docs/implementation-plan/0046-root-readme-product-presentation.md CHANGELOG.md`.

During implementation, verify screenshot dimensions with `magick identify`
and inspect all captures for current navigation, stable framing, theme
consistency, readable content, and absence of browser chrome, cursor, hover or
focus artifacts, overlays, and loading states. Verify every local Markdown link
and image target in the root README resolves to an existing file. Check that
implemented and planned capability statements match source, locale, and
contracts, and that the Nex UI artifact version and self-hosting statements
match `frontend/package.json`, `vite.config.ts`, configuration schema, and
build scripts.

After changes, run:
`cd frontend && pnpm exec prettier --check ../README.md README.md docs/implementation-plan/0046-root-readme-product-presentation.md CHANGELOG.md`,
`pnpm implementation:validate`, `pnpm docs:check`, and `make repository-check`.
Attempt `make quality`; record exact results or pre-existing blockers in
sections 29 and 30 without suppressing checks. Verify no obsolete screenshot
references remain anywhere in active documentation. Set record status to
COMPLETED only after acceptance criteria pass and update the changelog entry
from Planned to Completed with actual results.
