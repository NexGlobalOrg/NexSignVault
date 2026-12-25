import type { components } from "@nexsignvault/contracts";
import type { ValidationIssue } from "@nexsignvault/validation";

import type { ApiErrorCode } from "@/shared/errors/client-error-codes.js";

/**
 * Application-owned command accepted by the envelope creation capability.
 *
 * @remarks
 * The generated public contract supplies the stable request shape without
 * exposing the HTTP adapter's validation implementation.
 *
 */
export type EnvelopeCreateCommand =
  components["schemas"]["CreateEnvelopeRequest"];

/**
 * Application representation of an envelope returned after creation.
 *
 * @remarks
 * This public contract keeps callers independent from the adapter's runtime
 * response-schema type.
 *
 */
type EnvelopeCreated = components["schemas"]["Envelope"];

/**
 * Error information returned when envelope creation does not succeed.
 *
 * @remarks
 * Field issues are normalized for application and presentation handling.
 *
 */
interface EnvelopeCreationError {
  /**
   * Stable code used to select localized error text.
   *
   * @remarks
   * The code may originate from the shared API catalog or a client transport
   * failure.
   *
   */
  readonly errorCode: ApiErrorCode;
  /**
   * Field-specific issues safe for form-level presentation.
   *
   * @remarks
   * The collection is empty when the failure is not tied to individual fields.
   *
   */
  readonly fieldErrors: readonly ValidationIssue[];
  /**
   * Optional identifier associated with the failed request.
   *
   * @remarks
   * It is present only when the server response supplied a trace identifier.
   *
   */
  readonly traceId?: string;
}

/**
 * Result contract for an envelope creation attempt.
 *
 * @remarks
 * The discriminant keeps successful envelope data separate from normalized
 * server or transport errors.
 *
 */
export type EnvelopeCreationResult =
  | {
      /**
       * Indicates that the requested envelope was created.
       *
       * @remarks
       * When true, `data` contains the validated created-envelope contract.
       *
       */
      readonly success: true;
      /**
       * Validated envelope representation returned after creation.
       *
       * @remarks
       * The application maps this value into its display model as needed.
       *
       */
      readonly data: EnvelopeCreated;
    }
  | {
      /**
       * Indicates that the create operation did not succeed.
       *
       * @remarks
       * When false, `error` contains the normalized failure information.
       *
       */
      readonly success: false;
      /**
       * Normalized error details for application-level handling.
       *
       * @remarks
       * Presentation code can render field issues without depending on HTTP
       * response schemas.
       *
       */
      readonly error: EnvelopeCreationError;
    };
