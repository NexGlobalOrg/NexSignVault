---
id: IMP-0055
title: "Repository references migration to the nex organization"
repository: nexsignvault/frontend
area: "repository-identity"
type: "governance"
status: BLOCKED
created: 2026-12-26
updated: 2026-12-26
completed: null
related_implementations: ["nex-ui:IMP-0061", "IMP-0052"]
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0055 — Repository references migration to the nex organization

## 1. Executive Summary

Update NexSignVault's local remote, README and documentation cross-repository
links, workspace validation constants, and any release/package references after
the personal repository is transferred to the `nex` GitHub organization. The
work is blocked because the `nex` organization does not exist, the transfer has
not occurred, and the personal account still owns the repository. No references
or remotes were changed.

## 2. Background and Context

The authenticated account is `GabrielAlmeidaFlores`; `GET /orgs/nex` returns
404 while `https://github.com/nex` is an existing user account. The repository
transfer task is blocked (Nex UI IMP-0061), so NexSignVault still has
`origin` at `https://github.com/GabrielAlmeidaFlores/nexsignvault.git` and its
active cross-repository links still point to personal-owner URLs.

## 3. Problem Statement

Changing repository references to `https://github.com/nex/nexsignvault` or
`https://github.com/nex/nex-ui` before the organization and native transfer
exist would break links and create incorrect automation/validator expectations.
Personal authorship, historical implementation records, and package/registry
scope decisions must also be preserved.

## 4. Motivation

After the organization transfer, active references should resolve to the new
owner without rewriting history or personal attribution. A blocked plan avoids
premature or blind replacement and documents the exact affected references.

## 5. Objectives

- Inventory active repository/owner references in NexSignVault.
- Update local remote, README/documentation cross-repository links, README
  validation constants, and any active automation references after ownership
  is verified.
- Preserve personal author/copyright attribution and historical records.
- Validate independently through NexSignVault implementation governance, docs,
  skills/agents, and quality checks.

## 6. Non-Objectives

- Do not create or choose another organization.
- Do not transfer repositories or modify remote ownership.
- Do not rewrite historical implementation records or personal authorship.
- Do not change package names/scopes or vendor dependency policy without a
  separate approved decision.
- Do not perform blind global replacements.

## 7. Requirements

- Verify the `nex` organization owns `nexsignvault` and `nex-ui` before changing
  active references.
- Update only active repository URLs/remotes/cross-repository links and
  validators that intentionally reference the repository owner.
- Preserve personal author attribution, copyright, and historical records.
- Keep NexSignVault independent of a sibling Nex UI checkout.
- Run `pnpm implementation:validate`, docs/skills/agents/format and quality
  checks independently.

## 8. Acceptance Criteria

1. Target organization ownership and new repository URLs are verified.
2. Active NexSignVault references and local remote use verified `nex` URLs.
3. Historical records, personal authorship/copyright, package scope, and vendor
   policy remain preserved unless separately approved.
4. Independent governance/docs/format/quality validation passes and results are
   recorded.

## 9. Existing Implementation Analysis

Active NexSignVault references requiring review after transfer:

- Local remote: `https://github.com/GabrielAlmeidaFlores/nexsignvault.git`.
- `README.md`: Nex UI link points to
  `https://github.com/GabrielAlmeidaFlores/nex-ui`; repository relationship text
  also references `@gabrielalmeidaflores/nex-ui` package scope.
- `frontend/scripts/documentation/validate-documentation.mjs`: README badge owner allowlist is
  `https://github.com/GabrielAlmeidaFlores/nexsignvault/actions/workflows/`.
- Root/frontend AGENTS and README references to package scope
  `@gabrielalmeidaflores/nex-ui` are package identity references, not
  repository-owner URLs; decide separately whether package scope changes.
- `frontend/package.json` has no repository/homepage/bugs metadata fields to
  update; name `@nexsignvault/web` is product-owned.
- Historical implementation records contain old personal-owner references and
  must be preserved.
- No project Git submodules were found.

## 10. Impact Analysis

Future edits affect local remote, README cross-repository links, docs
validation allowlist/tests, and possibly active distribution docs. No
application source, package dependency, workflow runtime, or UI behavior is
expected to change.

## 11. Architecture and Design

Use a verified mapping after ownership confirmation:
`GabrielAlmeidaFlores/nexsignvault` -> `nex/nexsignvault` and
`GabrielAlmeidaFlores/nex-ui` -> `nex/nex-ui` for active repository URLs.
Keep package scope/name and personal authorship separate. Update constants and
tests in the same change and validate independently.

## 12. Alternatives Considered

- Blind global replacement across all docs/tests: rejected; would alter
  historical records, author identity, and package-scope assumptions.
- Update URLs before transfer: rejected; links would be broken and ownership
  unverified.
- Recreate/copy repository: rejected; native transfer only and not performed.

## 13. Technical Decisions

- Stay blocked until the `nex` organization exists and repository ownership is
  confirmed.
- Preserve historical records, personal attribution, and current package scope.
- Update validators/tests alongside active README/docs links.

## 14. Implementation Strategy

1. Create/validate this blocked record and changelog entry.
2. Wait for organization/transfer verification.
3. Update active URLs/remote and validation constants/tests; preserve history
   and attribution.
4. Run independent governance/docs/skills/agents/format/quality checks.

## 15. Atomic Commit Plan

No commit/staging allowed in this runtime. Changes remain unstaged for review
when unblocked; split active URL/remote updates, docs/validator/test updates,
and record/changelog completion.

## 16. Detailed Implementation

No active references were changed because target organization/ownership is
unavailable. This record and changelog entry are the only NexSignVault changes.

## 17. Affected Files and Modules

Future affected: local Git remote; `README.md`; active frontend docs links;
`frontend/scripts/documentation/validate-documentation.mjs` and tests if owner URL allowlist
exists; possibly other active docs. Historical records and personal attribution
are excluded.

## 18. Public API and Contract Changes

None now. No package name, public API, or dependency contract changes.

## 19. Dependencies

No dependencies changed; target organization and native transfer are prerequisites.

## 20. Data and State Changes

No state changed; no remote, package, or repository metadata changed.

## 21. Security Considerations

Do not expose private repos, change visibility, commit credentials, or alter
normalization/auth behavior while updating links. Preserve security and branch
protections.

## 22. Performance Considerations

Not applicable.

## 23. Accessibility Considerations

Not applicable.

## 24. Internationalization Considerations

Not applicable.

## 25. Theme and UI/UX Considerations

Not applicable.

## 26. Error Handling

Fail closed until target ownership is verified; broken cross-repo links or
mismatched owner constants block completion.

## 27. Edge Cases

- `@gabrielalmeidaflores/nex-ui` package scope is distinct from repository-owner
  URLs; do not rename without explicit package identity decision.
- Historical records retain personal-owner URLs.
- `nexsignvault` currently has no visible remote default branch; verify after
  transfer.
- `.gitmodules` files under cached Go tool modules are third-party content, not
  NexSignVault submodules.

## 28. Unit Testing Strategy

After unblocking, update focused documentation/link tests and validation
fixtures for verified `nex` URLs, preserving author/history tests. For blocked
state, run implementation-governance validation only.

## 29. Actual Unit Test Results

No reference/code tests changed or run; implementation-governance validation is
recorded in section 30.

## 30. Quality Gate Results

- `GET /orgs/nex` 404; `GET /users/nex` existing user ID 17336.
- Local remote remains personal; no transfer or URL update executed.
- `pnpm implementation:validate` and targeted Prettier check validated this
  blocked record/changelog.

## 31. Migration and Compatibility

No migration performed. Future URL updates preserve repository history and
independent package consumption; package scope changes need separate approval.

## 32. Rollback Strategy

No rollback needed because no references changed.

## 33. Risks and Mitigations

- Premature URL changes: blocked on org/transfer verification.
- Historical/author attribution damage: curated active-only mapping.
- Package-scope confusion: separate explicit decision.
- Validation drift: update constants/tests and run independent checks.

## 34. Known Limitations

Target organization unavailable; transfer incomplete; package-scope decision and
full URL verification pending.

## 35. Implementation Deviations

None; stopped at unavailable target organization.

## 36. Implementation Progress

- 2026-12-26: Audited active references, remote, README/docs, validators,
  AGENTS/skills, submodules, and package metadata; verified `nex` unavailable.
  Created blocked plan and changelog entry.

## 37. Related Resources

- [Nex UI transfer record](../../../../nex-ui/docs/implementation-plan/0061-github-personal-repository-transfer.md)
- [NexSignVault migration record](0052-published-github-packages-nex-ui-dependency.md)
- [Quality gates](../engineering/QUALITY_GATES.md)
- [CHANGELOG](../../CHANGELOG.md)

## 38. Final Outcome

Blocked. No repository references changed. Active references remain on the
personal account until the `nex` organization exists and owns the repository;
historical records and personal attribution remain preserved.
