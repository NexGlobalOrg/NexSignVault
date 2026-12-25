import type { ValidationIssue } from "@nexsignvault/validation";

import type { ApiErrorCode } from "@/shared/errors/client-error-codes.js";

/**
 * Application-safe failure normalized from an HTTP API response.
 *
 * @remarks
 * Presentation code receives stable error codes and validated field issues,
 * never raw server diagnostics.
 *
 */
export interface ApiFailure {
  /**
   * Stable API or client transport error code.
   *
   * @remarks
   * Consumers translate this value through the canonical error namespace.
   *
   */
  readonly errorCode: ApiErrorCode;

  /**
   * Validated field-specific issues, if supplied by the API.
   *
   * @remarks
   * The collection is empty when the failure is not tied to form fields.
   *
   */
  readonly fieldErrors: readonly ValidationIssue[];

  /**
   * Optional server trace identifier for support diagnostics.
   *
   * @remarks
   * This value is not displayed as an error message.
   *
   */
  readonly traceId?: string;
}
