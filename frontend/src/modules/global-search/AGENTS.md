# Global search module instructions

- This module owns global-search query contracts, workspace-aware application
  state, the HTTP adapter, and the search presentation.
- Keep server search scoped to the current workspace and limited to persisted
  envelope records; keep the local page catalog limited to real navigable app
  sections.
- Keep the global-search query independent from envelope-list filters and
  pagination. Preserve debounce, cancellation, and hiding of stale results.
- Keep ports and query-key contracts in `application/`, transport and response
  validation in `adapters/`, and UI state and rendering in `presentation/`.
- Inject search and navigation callbacks from the app shell; do not construct
  routes or fetch infrastructure inside this module.
- Preserve accessible keyboard behavior, localized feedback, explicit result
  selection, and the Nex UI command-search surface.
- Add focused tests for changed behavior and document API or architectural
  changes in the canonical frontend documentation.
- Keep detailed API and module requirements in the
  [architectural contracts](../../../docs/architecture/architectural-contracts.md).
- Global search must show actual query loading/retry feedback inside the command search surface, preserve local page matches where supported, and never fabricate delays or loading with frontend timers.
