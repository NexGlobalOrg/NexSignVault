import type { ValidationIssue } from "@/contracts/validation-issue.js";

/**
 * Successful outcome of validating an input value.
 *
 * @remarks
 *
 * The data field contains the value returned by the validation implementation,
 * which may be transformed from the original input.
 *
 * @typeParam T - Validated value type carried by the success result.
 *
 */
export interface ValidationSuccess<T> {
  /**
   * Discriminant identifying this result as successful.
   *
   * @remarks
   *
   * Narrowing this property to `true` makes the `data` field available.
   *
   */
  readonly success: true;
  /**
   * Value produced by successful validation.
   *
   * @remarks
   *
   * Adapters may return the original input or a schema-transformed value.
   *
   */
  readonly data: T;
}

/**
 * Failed outcome containing the validation issues found.
 *
 * @remarks
 *
 * The false discriminant lets callers distinguish a failure from
 * `ValidationSuccess` without inspecting issue contents.
 *
 */
export interface ValidationFailure {
  /**
   * Discriminant identifying this result as a failure.
   *
   * @remarks
   *
   * Narrowing this property to `false` makes the `issues` field available.
   *
   */
  readonly success: false;
  /**
   * Issues explaining why validation failed.
   *
   * @remarks
   *
   * The array is readonly to callers and each entry uses the shared issue
   * contract.
   *
   */
  readonly issues: readonly ValidationIssue[];
}

/**
 * Discriminated union representing either outcome of validation.
 *
 * @remarks
 *
 * Consumers narrow on `success` to access either the validated data or the
 * failure issues.
 *
 * @typeParam T - Value type returned when validation succeeds.
 *
 * @see ValidationSuccess
 *
 * @see ValidationFailure
 */
export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;
