import type { ValidationResult } from "@/contracts/validation-result.js";

/**
 * JSON-compatible values permitted in the repository's schema definition.
 *
 * @remarks
 *
 * Objects and arrays are readonly recursively; schema keywords are represented
 * by the keys and values of the JSON object structure.
 *
 */
export type JsonSchemaValue =
  | boolean
  | number
  | string
  | null
  | readonly JsonSchemaValue[]
  | { readonly [key: string]: JsonSchemaValue };

/**
 * Readonly object form accepted as a JSON Schema definition.
 *
 * @remarks
 *
 * Values are restricted to the recursive JSON-compatible schema value union.
 *
 */
export type JsonSchemaDefinition = Readonly<Record<string, JsonSchemaValue>>;

/**
 * Contract for adapters that validate input against JSON Schema.
 *
 * @remarks
 *
 * Implementations return the shared validation result so callers do not
 * depend on a specific schema provider.
 *
 * @see ValidationResult
 */
export interface JsonSchemaValidator {
  /**
   * Validates an input value against a schema.
   *
   * @remarks
   *
   * The returned result contains the original input on success or normalized
   * validation issues on failure.
   *
   * @param schema - JSON Schema definition to apply.
   *
   * @param input - Value to validate.
   *
   * @returns A success result or the issues found by the implementation.
   *
   */
  validate(
    schema: JsonSchemaDefinition,
    input: unknown,
  ): ValidationResult<unknown>;
}
