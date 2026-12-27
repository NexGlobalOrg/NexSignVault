# Template module instructions

- Own template application ports, normalized failures, HTTP adapters, and
  template lifecycle workflows.
- Keep `TemplatePort` independent of transport, persistence, React, and UI
  library implementations.
- Keep API records canonical in `@nexsignvault/contracts` and validated
  response types in `@nexsignvault/validation`; do not duplicate them.
- Bind concrete HTTP adapters only in `src/app/composition/`. Presentation
  must not import the mock backend or access its persistence.
- Preserve workspace scoping, request cancellation, localized recoverable
  errors, accessible controls, and contract-supported lifecycle transitions.
- Keep cross-feature consumers on public application or presentation exports;
  do not expose private template implementation details.
- Add focused unit tests for changed behavior; do not introduce browser,
  integration, or visual test suites.
- Follow the frontend architecture and mock-backend skills when changing
  feature boundaries or simulated service behavior.
- Keep detailed API and module requirements in
  [architectural contracts](../../../docs/architecture/ARCHITECTURAL_CONTRACTS.md).
- Every template collection/mutation must expose actual pending-state feedback: matching skeletons for initial/search loads, preserved rows and filters during background revalidation, loading/disabled actions, and independent error/empty states.
