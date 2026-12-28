import type { ValidationResult } from "@/contracts/validation-result.js";

/**
 * Contract for an adapter that validates unknown input into a value type.
 *
 * @remarks
 *
 * Implementations expose a provider-neutral result so callers can handle
 * successful data and validation issues without depending on the provider.
 *
 * @typeParam T - Value type returned when validation succeeds.
 *
 * @see ValidationResult
 */
export interface Validator<T> {
  /**
   * Validates an input value and returns its outcome.
   *
   * @remarks
   *
   * Implementations return either validated data or the issues that prevented
   * successful validation.
   *
   * @param input - Unknown value to validate.
   *
   * @returns A success result containing `T` or a failure result.
   *
   */
  validate(input: unknown): ValidationResult<T>;
}
