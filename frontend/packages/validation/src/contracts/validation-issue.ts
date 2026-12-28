import type { ErrorCode } from "@nexsignvault/contracts";

/**
 * Scalar parameters attached to a normalized validation issue.
 *
 * @remarks
 *
 * This shape carries simple values such as minimum or maximum lengths without
 * exposing provider-specific error objects.
 *
 */
export type ValidationParameters = Readonly<Record<string, number | string>>;

/**
 * Provider-neutral description of one validation failure.
 *
 * @remarks
 *
 * Adapters map provider errors into this contract so application code can
 * handle failures consistently.
 *
 */
export interface ValidationIssue {
  /**
   * Field path associated with the issue, or `$` when no field path exists.
   *
   * @remarks
   *
   * Provider adapters format nested fields into a string before constructing
   * this issue.
   *
   */
  readonly field: string;
  /**
   * Stable catalog code identifying the kind of validation failure.
   *
   * @remarks
   *
   * Consumers can use this value for consistent handling and localization.
   *
   */
  readonly errorCode: ErrorCode;
  /**
   * Optional scalar details relevant to the selected error code.
   *
   * @remarks
   *
   * Adapters include this only when the underlying provider supplies
   * recognized parameters.
   *
   */
  readonly params?: ValidationParameters;
}
