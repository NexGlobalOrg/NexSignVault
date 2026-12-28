import { Ajv, type ErrorObject } from "ajv";
import { fullFormats } from "ajv-formats/dist/formats.js";

import { ErrorCodes, type ErrorCode } from "@nexsignvault/contracts";

import type {
  JsonSchemaDefinition,
  JsonSchemaValidator,
} from "@/contracts/json-schema-validator.js";
import type {
  ValidationIssue,
  ValidationParameters,
} from "@/contracts/validation-issue.js";
import type { ValidationResult } from "@/contracts/validation-result.js";

/**
 * Narrows unknown data to a non-array object record.
 *
 * @remarks
 *
 * Ajv parameter maps are treated as unknown until their runtime shape is
 * checked.
 *
 * @param value - Value to inspect.
 *
 * @returns Whether the value is a non-null object other than an array.
 *
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads a string-valued entry from an unknown parameter map.
 *
 * @remarks
 *
 * Missing maps, non-record values, and non-string entries return `null`.
 *
 * @param params - Candidate parameter map.
 *
 * @param key - Entry name to read.
 *
 * @returns The string value, or `null` when it is unavailable.
 *
 */
function getStringParameter(params: unknown, key: string): string | null {
  const isParameterRecord = isRecord(params);
  if (!isParameterRecord) {
    return null;
  }

  const value = params[key];
  const isStringValue = typeof value === "string";
  return isStringValue ? value : null;
}

/**
 * Reads a number-valued entry from an unknown parameter map.
 *
 * @remarks
 *
 * Missing maps, non-record values, and non-number entries return `null`.
 *
 * @param params - Candidate parameter map.
 *
 * @param key - Entry name to read.
 *
 * @returns The number value, or `null` when it is unavailable.
 *
 */
function getNumberParameter(params: unknown, key: string): number | null {
  const isParameterRecord = isRecord(params);
  if (!isParameterRecord) {
    return null;
  }

  const value = params[key];
  const isNumberValue = typeof value === "number";
  return isNumberValue ? value : null;
}

/**
 * Maps an Ajv keyword to the shared application error-code catalog.
 *
 * @remarks
 *
 * Email format failures receive the email-specific code; unsupported keywords
 * and other formats use the generic invalid-value code.
 *
 * @param error - Ajv validation error to classify.
 *
 * @returns The application error code representing the failure.
 *
 */
function getIssueErrorCode(error: ErrorObject): ErrorCode {
  switch (error.keyword) {
    case "required": {
      return ErrorCodes.RequiredField;
    }
    case "format": {
      const isEmailFormat =
        getStringParameter(error.params, "format") === "email";
      return isEmailFormat ? ErrorCodes.InvalidEmail : ErrorCodes.InvalidValue;
    }
    case "minLength": {
      return ErrorCodes.MinLength;
    }
    case "maxLength": {
      return ErrorCodes.MaxLength;
    }
    default: {
      return ErrorCodes.InvalidValue;
    }
  }
}

/**
 * Extracts length limits from an Ajv error when the mapped code uses them.
 *
 * @remarks
 *
 * Only minimum- and maximum-length errors produce parameters; missing or
 * malformed limits leave the parameters undefined.
 *
 * @param error - Ajv validation error containing keyword parameters.
 *
 * @param errorCode - Shared error code selected for the failure.
 *
 * @returns The applicable length parameter, or `undefined` when none applies.
 *
 */
function getIssueParameters(
  error: ErrorObject,
  errorCode: ErrorCode,
): ValidationParameters | undefined {
  const isMinimumLengthError = errorCode === ErrorCodes.MinLength;
  if (isMinimumLengthError) {
    const min = getNumberParameter(error.params, "limit");
    const hasMinimumLength = min !== null;
    return hasMinimumLength ? { min } : undefined;
  }

  const isMaximumLengthError = errorCode === ErrorCodes.MaxLength;
  if (isMaximumLengthError) {
    const max = getNumberParameter(error.params, "limit");
    const hasMaximumLength = max !== null;
    return hasMaximumLength ? { max } : undefined;
  }

  return undefined;
}

/**
 * Decodes one JSON Pointer path segment.
 *
 * @remarks
 *
 * Pointer escapes are decoded in the required order so escaped tildes are not
 * reinterpreted as slash escapes.
 *
 * @param segment - Encoded pointer segment.
 *
 * @returns The segment with `~1` and `~0` decoded.
 *
 */
function decodePointerSegment(segment: string): string {
  return segment.replaceAll("~1", "/").replaceAll("~0", "~");
}

/**
 * Converts an Ajv instance path into application field-path segments.
 *
 * @remarks
 *
 * It decodes JSON Pointer segments and appends the missing or additional
 * property name for those corresponding keyword errors when available.
 *
 * @param error - Ajv validation error to locate.
 *
 * @returns Path segments identifying the affected field, possibly empty.
 *
 */
function getIssuePath(error: ErrorObject): readonly string[] {
  const basePath = error.instancePath
    .split("/")
    .filter((segment) => segment.length > 0)
    .map(decodePointerSegment);

  const isRequiredFieldError = error.keyword === "required";
  if (isRequiredFieldError) {
    const missingProperty = getStringParameter(error.params, "missingProperty");
    const hasMissingProperty = missingProperty !== null;
    if (hasMissingProperty) {
      return [...basePath, missingProperty];
    }
  }

  const isAdditionalPropertyError = error.keyword === "additionalProperties";
  if (isAdditionalPropertyError) {
    const additionalProperty = getStringParameter(
      error.params,
      "additionalProperty",
    );
    const hasAdditionalProperty = additionalProperty !== null;
    if (hasAdditionalProperty) {
      return [...basePath, additionalProperty];
    }
  }

  return basePath;
}

/**
 * Converts one Ajv error into the provider-neutral validation issue shape.
 *
 * @remarks
 *
 * An empty path is represented by `$`; length parameters are included only
 * when recognized from the error.
 *
 * @param error - Ajv validation error to normalize.
 *
 * @returns The application validation issue.
 *
 * @see ValidationIssue
 */
function toValidationIssue(error: ErrorObject): ValidationIssue {
  const errorCode = getIssueErrorCode(error);
  const params = getIssueParameters(error, errorCode);
  const issuePath = getIssuePath(error);
  const hasParameters = params !== undefined;
  const hasIssuePath = issuePath.length > 0;
  const fieldPath = hasIssuePath ? issuePath.join(".") : "$";

  return hasParameters
    ? { field: fieldPath, errorCode, params }
    : { field: fieldPath, errorCode };
}

/**
 * Validates values against JSON Schema definitions using Ajv.
 *
 * @remarks
 *
 * Each call compiles the supplied schema and translates Ajv failures into the
 * shared validation result contract.
 *
 * @example
 *
 * const result = validator.validate(schema, input);
 *
 * @see JsonSchemaValidator
 */
export class AjvJsonSchemaValidator implements JsonSchemaValidator {
  /**
   * Ajv instance configured for strict, complete validation and standard formats.
   *
   * @remarks
   *
   * The instance is reused across calls while each call compiles its supplied
   * schema.
   *
   */
  private readonly ajv: Ajv;

  /**
   * Creates the validator with strict checking and all supported formats.
   *
   * @remarks
   *
   * `allErrors` allows a failed validation to return every issue Ajv collects.
   *
   * @returns Nothing; initializes the Ajv instance used by later validation.
   *
   */
  public constructor() {
    this.ajv = new Ajv({
      allErrors: true,
      strict: true,
      formats: fullFormats,
    });
  }

  /**
   * Validates an input value against a JSON Schema definition.
   *
   * @remarks
   *
   * Successful results preserve the original input; failures contain
   * normalized Ajv issues.
   *
   * @param schema - Schema to compile and apply to the input.
   *
   * @param input - Value to validate.
   *
   * @returns A success result with the input or a failure result with issues.
   *
   * @throws {Error} - When Ajv cannot compile the supplied schema.
   *
   */
  public validate(
    schema: JsonSchemaDefinition,
    input: unknown,
  ): ValidationResult<unknown> {
    const validate = this.ajv.compile(schema);
    const isInputValid = validate(input);

    if (isInputValid) {
      return {
        success: true,
        data: input,
      };
    }

    const errors = validate.errors ?? [];
    return {
      success: false,
      issues: errors.map(toValidationIssue),
    };
  }
}
