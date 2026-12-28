import { ErrorCodes, type ErrorCode } from "@nexsignvault/contracts";

import type {
  ValidationIssue,
  ValidationParameters,
} from "@/contracts/validation-issue.js";
import type { ValidationResult } from "@/contracts/validation-result.js";
import type { Validator } from "@/contracts/validator.js";

import type { z, ZodType } from "zod";

/**
 * Zod issue shape accepted by the normalization helpers below.
 *
 * @remarks
 *
 * Keeping the provider type behind this local alias makes the helper
 * signatures concise while preserving Zod's discriminated issue variants.
 *
 */
type ZodIssue = z.core.$ZodIssue;

/**
 * Resolves a configured application error code from an issue message.
 *
 * @remarks
 *
 * Matching is exact against the values in the shared error-code catalog.
 *
 * @param message - Message supplied by the Zod issue.
 *
 * @returns The matching error code, or `null` when the message is not a code.
 *
 */
function getConfiguredErrorCode(message: string): ErrorCode | null {
  for (const errorCode of Object.values(ErrorCodes)) {
    const isConfiguredErrorCode = message === errorCode;

    if (isConfiguredErrorCode) {
      return errorCode;
    }
  }

  return null;
}

/**
 * Maps an invalid-type issue to a required-field or generic error code.
 *
 * @remarks
 *
 * An undefined input is treated as missing; other invalid types use the
 * generic invalid-value code.
 *
 * @param issue - Zod invalid-type issue to classify.
 *
 * @returns The corresponding shared error code.
 *
 */
function getInvalidTypeErrorCode(
  issue: z.core.$ZodIssueInvalidType,
): ErrorCode {
  const isMissingInput = issue.input === undefined;
  return isMissingInput ? ErrorCodes.RequiredField : ErrorCodes.InvalidValue;
}

/**
 * Maps a Zod invalid-string-format issue to an application error code.
 *
 * @remarks
 *
 * Email format failures receive the email-specific code; other formats use
 * the generic invalid-value code.
 *
 * @param issue - Zod format issue to classify.
 *
 * @returns The corresponding shared error code.
 *
 */
function getInvalidFormatErrorCode(
  issue: z.core.$ZodIssueInvalidStringFormat,
): ErrorCode {
  const isEmailFormat = issue.format === "email";
  return isEmailFormat ? ErrorCodes.InvalidEmail : ErrorCodes.InvalidValue;
}

/**
 * Maps a lower-bound issue to a length or generic error code.
 *
 * @remarks
 *
 * Only string-origin issues map to the shared minimum-length code.
 *
 * @param issue - Zod lower-bound issue to classify.
 *
 * @returns The corresponding shared error code.
 *
 */
function getTooSmallErrorCode(issue: z.core.$ZodIssueTooSmall): ErrorCode {
  const isStringIssue = issue.origin === "string";
  return isStringIssue ? ErrorCodes.MinLength : ErrorCodes.InvalidValue;
}

/**
 * Maps an upper-bound issue to a length or generic error code.
 *
 * @remarks
 *
 * Only string-origin issues map to the shared maximum-length code.
 *
 * @param issue - Zod upper-bound issue to classify.
 *
 * @returns The corresponding shared error code.
 *
 */
function getTooBigErrorCode(issue: z.core.$ZodIssueTooBig): ErrorCode {
  const isStringIssue = issue.origin === "string";
  return isStringIssue ? ErrorCodes.MaxLength : ErrorCodes.InvalidValue;
}

/**
 * Selects the shared error code that represents a Zod issue.
 *
 * @remarks
 *
 * Explicit catalog codes in the message take precedence over mappings based
 * on the issue variant; unrecognized variants use the generic invalid-value
 * code.
 *
 * @param issue - Zod issue to classify.
 *
 * @returns The corresponding shared error code.
 *
 */
function getValidationErrorCode(issue: ZodIssue): ErrorCode {
  const configuredErrorCode = getConfiguredErrorCode(issue.message);
  const hasConfiguredErrorCode = configuredErrorCode !== null;

  if (hasConfiguredErrorCode) {
    return configuredErrorCode;
  }

  const isInvalidTypeIssue = issue.code === "invalid_type";
  if (isInvalidTypeIssue) {
    return getInvalidTypeErrorCode(issue);
  }

  const isInvalidFormatIssue = issue.code === "invalid_format";
  if (isInvalidFormatIssue) {
    return getInvalidFormatErrorCode(issue);
  }

  const isTooSmallIssue = issue.code === "too_small";
  if (isTooSmallIssue) {
    return getTooSmallErrorCode(issue);
  }

  const isTooBigIssue = issue.code === "too_big";
  if (isTooBigIssue) {
    return getTooBigErrorCode(issue);
  }

  return ErrorCodes.InvalidValue;
}

/**
 * Extracts numeric length limits for a normalized Zod issue.
 *
 * @remarks
 *
 * A parameter is returned only when the issue variant and selected error code
 * correspond to a string minimum or maximum.
 *
 * @param issue - Zod issue carrying validation constraints.
 *
 * @param errorCode - Normalized code selected for the issue.
 *
 * @returns Applicable length parameters, or `undefined` when none apply.
 *
 */
function getValidationParameters(
  issue: ZodIssue,
  errorCode: ErrorCode,
): ValidationParameters | undefined {
  const isMinimumLengthIssue =
    issue.code === "too_small" && errorCode === ErrorCodes.MinLength;
  if (isMinimumLengthIssue) {
    const min = issue.minimum;
    const hasNumericMinimum = typeof min === "number";
    return hasNumericMinimum ? { min } : undefined;
  }

  const isMaximumLengthIssue =
    issue.code === "too_big" && errorCode === ErrorCodes.MaxLength;
  if (isMaximumLengthIssue) {
    const max = issue.maximum;
    const hasNumericMaximum = typeof max === "number";
    return hasNumericMaximum ? { max } : undefined;
  }

  return undefined;
}

/**
 * Converts one Zod path key to its display representation.
 *
 * @remarks
 *
 * Numeric indices use bracket notation; other property keys use their string
 * representation.
 *
 * @param segment - Property key from a Zod issue path.
 *
 * @returns String representation for a field path.
 *
 */
function toPathSegment(segment: PropertyKey): string {
  const isNumericSegment = typeof segment === "number";
  if (isNumericSegment) {
    return `[${segment}]`;
  }

  return String(segment);
}

/**
 * Formats a Zod issue path as a field name.
 *
 * @remarks
 *
 * Numeric segments remain bracketed, adjacent dot-and-bracket separators are
 * normalized, and an empty path is represented by `$`.
 *
 * @param issue - Zod issue whose path should be formatted.
 *
 * @returns The normalized field path.
 *
 */
function toFieldPath(issue: ZodIssue): string {
  const fieldPath = issue.path
    .map(toPathSegment)
    .join(".")
    .replaceAll(".[", "[");

  const hasFieldPath = fieldPath.length > 0;
  return hasFieldPath ? fieldPath : "$";
}

/**
 * Converts a Zod issue into the provider-neutral validation issue shape.
 *
 * @remarks
 *
 * The field path and shared error code are always included; length parameters
 * are added only when they can be extracted.
 *
 * @param issue - Zod issue to normalize.
 *
 * @returns The application validation issue.
 *
 * @see ValidationIssue
 */
function toValidationIssue(issue: ZodIssue): ValidationIssue {
  const errorCode = getValidationErrorCode(issue);
  const params = getValidationParameters(issue, errorCode);

  const hasParameters = params !== undefined;
  return hasParameters
    ? { field: toFieldPath(issue), errorCode, params }
    : { field: toFieldPath(issue), errorCode };
}

/**
 * Adapts a Zod schema to the shared validator contract.
 *
 * @remarks
 *
 * Successful parsing returns Zod's parsed output; failed parsing maps each
 * issue into the provider-neutral validation contract.
 *
 * @typeParam TSchema - Zod schema whose output type is exposed by the adapter.
 *
 * @param schema - Schema used to validate incoming values.
 *
 * @returns A validator for the schema's output type.
 *
 * @throws {Error} - When `safeParse` throws while evaluating the schema.
 *
 * @example
 *
 * const validator = createZodValidator(schema);
 *
 * @see Validator
 */
export function createZodValidator<TSchema extends ZodType>(
  schema: TSchema,
): Validator<TSchema["_output"]> {
  return {
    validate(input: unknown): ValidationResult<TSchema["_output"]> {
      const parseResult = schema.safeParse(input);
      const isParseSuccessful = parseResult.success;

      if (isParseSuccessful) {
        return {
          success: true,
          data: parseResult.data,
        };
      }

      return {
        success: false,
        issues: parseResult.error.issues.map(toValidationIssue),
      };
    },
  };
}
