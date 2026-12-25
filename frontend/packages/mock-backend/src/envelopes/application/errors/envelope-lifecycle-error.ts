import type { ErrorCodes } from "@nexsignvault/contracts";

/**
 * Represents a stable envelope lifecycle failure returned by persistence.
 *
 * @remarks
 * HTTP controllers map this typed application error to an RFC 9457 response
 * instead of exposing repository implementation details.
 *
 */
export class EnvelopeLifecycleError extends Error {
  /**
   * Stable canonical error code for the lifecycle failure.
   *
   * @remarks
   * The controller uses this value to build catalog-owned Problem Details.
   *
   */
  readonly errorCode: (typeof ErrorCodes)[keyof typeof ErrorCodes];

  /**
   * Creates a typed envelope lifecycle failure.
   *
   * @param message - Internal diagnostic context.
   *
   * @param errorCode - Stable canonical error code for the HTTP response.
   *
   * @remarks
   * The message stays internal; clients receive only the stable error code.
   *
   */
  constructor(
    message: string,
    errorCode: (typeof ErrorCodes)[keyof typeof ErrorCodes],
  ) {
    super(message);
    this.name = "EnvelopeLifecycleError";
    this.errorCode = errorCode;
  }
}
