import { lazy } from "react";

/**
 * Lazily loads the envelope creation modal and its form dependencies.
 *
 * @remarks
 * The public presentation entry point owns the lazy boundary so application
 * shell code does not import private feature files.
 *
 * @returns The lazy envelope creation modal component.
 *
 */
export const lazyCreateEnvelopeModal = lazy(() =>
  import("@/modules/envelopes/presentation/components/CreateEnvelopeModal.js").then(
    (module) => ({ default: module.CreateEnvelopeModal }),
  ),
);
