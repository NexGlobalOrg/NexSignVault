# Architectural contracts

## Dependency direction

Presentation depends on application capabilities; application orchestration
depends on domain concepts and ports; infrastructure adapters implement those
ports at approved composition roots. Domain logic must remain independent of React, browser APIs, HTTP clients,
persistence providers, and vendor libraries. Dependency-cruiser enforces that
application and domain modules do not import their infrastructure adapters.

## Feature ownership

Business capabilities belong to feature modules with explicit public exports.
Cross-feature imports use public contracts, not private adapters, state, or
hooks. Shared UI components remain business-neutral; feature components
compose shared primitives without introducing reverse dependencies.

## Design system and external libraries

Business-neutral React primitives, accessible interactions, theme
configuration, and vendor icons are owned by the independent Nex UI package.
NexSignVault consumes only public package exports. The canonical future
coordinate is `@nexglobalorg/nex-ui` from GitHub Packages; because no version is
published yet, the frozen `@nex-ui/react` alias to the single active
`vendor/gabrielalmeidaflores-nex-ui-0.13.0.tgz` artifact remains the documented
unpublished integration exception. This does not allow sibling-source,
obsolete package names, additional vendored tarballs, or undeclared package-path
imports, publication, or replacement with an unrelated registry package.

Application-specific composition and domain-to-display mappings remain in
`frontend/`. The frontend imports Nex UI's stylesheet and consumes semantic
tokens; the semantic-color Stylelint plugin reads the package's public
`@nex-ui/react/theme-tokens` runtime export rather than parsing CSS or
maintaining a duplicate list. `pnpm lint` rejects literal colors, unknown
public color tokens, and application-specific theme-mode selectors. Theme
preference, brand overrides, and light/dark/system selection are owned at the
frontend composition root.

## Global search

Global search keeps transient query state and cache keys separate from the
envelope-list search and includes workspace identity in every server query.
The mock endpoint searches persisted envelope records only; the frontend adds
real navigable pages locally and does not index static demonstration rows.
Results carry resource data, not URLs: the frontend maps an explicitly chosen
page or envelope to its safe navigation/detail action.

## Navigation and initialization

The browser URL is the source of truth for implemented page navigation.
Bootstrap, session restoration and workspace initialization must not replace a
valid requested route. Pending session state must not be interpreted as a
signed-out decision; authorization failures must not reveal cached workspace
content. Unknown paths receive a not-found state rather than a dashboard
redirect. Splash presentation does not select a route, and mock and real HTTP
backends use the same navigation logic. Use URL parameters for supported,
shareable, non-sensitive view state and preserve browser history semantics.
When authentication is implemented, retain the intended internal destination
while authentication is pending and restore it only after successful
authentication. Validate destinations as same-origin application paths and
reject external, protocol-relative or otherwise unsafe redirects.

Envelope and document lists support URL-backed page, page size, ordering and
their structured filters; template and contact status filters also use URLs.
Search text remains transient because it may contain sensitive data. The
current implementation supports only the five primary sections and does not yet
provide a login flow, return destinations, workspace-addressed routes or
resource detail deep links. These remain open product work rather than silently
simulated routes.

## UTC and timezone boundaries

Absolute instants cross contracts, persistence, and mock APIs as RFC 3339 UTC
timestamps with literal `Z`; date-only values remain unshifted `YYYY-MM-DD`
calendar strings. User-facing local time is produced only at presentation
boundaries from an explicit locale and effective IANA timezone. Preference
resolution, UTC serialization, and timezone calculations belong to shared
helpers; feature code must not recreate them or store numeric offsets as zone
identities. Automated rule boundaries and their static-analysis limits are
documented in [UTC and timezone policy](../engineering/UTC_AND_TIMEZONE.md).

## Provider independence

Business and application contracts must not expose vendor-specific types.
HTTP, persistence, validation, internationalization, document editing, PDF
rendering, notifications, and mock services must be replaceable behind
well-defined adapters when that boundary provides practical value.

## Mock response timing

The mock package owns response-delay simulation at its shared MSW HTTP boundary.
The frontend validates enablement and inclusive millisecond bounds in mock-mode
configuration and passes them only when starting the development/demo worker.
The handler waits are randomized, request-abort-aware, and disabled in the
deterministic unit-test entry point; they do not affect production HTTP adapters.

## UI responsibilities

UI primitives implement presentation and accessible interaction. Feature
components coordinate one user capability. Pages compose feature components.
Business rules and reusable data transformations remain independently
testable; do not move a monolith from a component into a monolithic hook.

## Enforcement and review

Use dependency-cruiser and ESLint for statically verifiable boundaries. Review
component responsibilities, public APIs, coupling, and behavioral
independence manually. Add a component inventory and compliance matrix for
audited reusable components. Do not add abstractions without a clear owner and
replaceability benefit.

See [SOURCE_CODE_DOCUMENTATION.md](../engineering/SOURCE_CODE_DOCUMENTATION.md)
for required documentation of architectural declarations.
