# Envelope module instructions

- This module owns envelope application contracts, HTTP and validation
  adapters, display models, forms, and user-facing envelope workflows.
- Keep API records separate from presentation models. Consume canonical API
  types from `@nexsignvault/contracts`; do not duplicate contract definitions.
- Keep application ports and result/error contracts independent of HTTP,
  persistence, React, and UI-library implementations.
- Keep HTTP and runtime validation in `adapters/`; bind concrete adapters only
  in `src/app/composition/`.
- Keep feature presentation and form state in `presentation/`. Export
  cross-feature application or presentation APIs only through this module's
  `index.ts` files.
- Preserve envelope query feedback, validation error mapping, localization,
  accessible interactions, and current demo/signing disclaimers.
- Add focused unit/component tests for changed behavior; use the frontend
  architecture and mock-backend skills when their boundaries are affected.
- Keep detailed API and module requirements in
  [architectural contracts](../../../docs/architecture/architectural-contracts.md).
- Envelope pages, tables, create modal, recipient selector, global search, and lifecycle actions must expose loading feedback from real request state, preserve filters/rows during refresh, prevent duplicate submissions, and never show skeletons for settled errors.
