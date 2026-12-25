import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import type { ApiFailure } from "@/shared/errors/api-failure.js";

/**
 * Identifies one workspace envelope lifecycle operation.
 *
 * @remarks
 * The application supplies the stable envelope identifier; workspace scope is
 * resolved by infrastructure composition.
 *
 */
export interface EnvelopeLifecycleCommand {
  /**
   * Stable envelope identifier targeted by the transition.
   *
   * @remarks
   * The endpoint and workspace scope are resolved by the HTTP adapter.
   *
   */
  readonly envelopeId: string;
}

/**
 * Describes the normalized result of an envelope lifecycle operation.
 *
 * @remarks
 * Presentation receives a provider-independent success or stable API failure.
 *
 */
export type EnvelopeLifecycleResult =
  | {
      /**
       * Indicates that the requested lifecycle operation succeeded.
       *
       * @remarks
       * Successful results always include the validated persisted envelope.
       *
       */
      readonly success: true;
      /**
       * The updated envelope returned by the API.
       *
       * @remarks
       * The record has passed the shared runtime schema.
       *
       */
      readonly data: EnvelopeListItem;
    }
  | {
      /**
       * Indicates that the operation failed.
       *
       * @remarks
       * Failed results never contain an envelope record.
       *
       */
      readonly success: false;
      /**
       * Provider-independent error details for localized feedback.
       *
       * @remarks
       * The error contains stable codes rather than transport-specific messages.
       *
       */
      readonly error: ApiFailure;
    };
