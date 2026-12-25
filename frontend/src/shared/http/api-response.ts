import {
  ErrorCodes,
  errorCodeCatalog,
  type ErrorCode,
} from "@nexsignvault/contracts";
import type { ValidationIssue } from "@nexsignvault/validation";
import { clientProblemDetailsSchema } from "@nexsignvault/validation/envelopes";
import type { ClientProblemDetails } from "@nexsignvault/validation/envelopes";
import { createZodValidator } from "@nexsignvault/validation/zod";

import type { ApiFailure } from "@/shared/errors/api-failure.js";
import {
  frontendErrorCodes,
  type ApiErrorCode,
} from "@/shared/errors/client-error-codes.js";

/**
 * Adapts the client-tolerant Problem Details schema to runtime validation.
 *
 * @remarks
 * Unknown error codes are accepted here so version-skewed responses can be
 * normalized without exposing their raw diagnostics.
 *
 */
const validateProblemDetails = createZodValidator(clientProblemDetailsSchema);

/**
 * Returns the normalized media type from an HTTP response.
 *
 * @remarks
 * Parameters such as character encoding are removed before comparison.
 *
 * @param response - HTTP response whose content type is inspected.
 *
 * @returns Lowercase media type or an empty string when absent.
 *
 */
export function getResponseMediaType(response: Response): string {
  return (
    response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ??
    ""
  );
}

/**
 * Matches a string to a stable API error-code catalog entry.
 *
 * @remarks
 * Unknown codes remain distinct from malformed response structure.
 *
 * @param value - Untrusted error code received from an API response.
 *
 * @returns The matching contract code or `null` when it is unknown.
 *
 */
function getKnownErrorCode(value: string): ErrorCode | null {
  for (const errorCode of Object.values(ErrorCodes)) {
    const isKnownErrorCode = errorCode === value;

    if (isKnownErrorCode) {
      return errorCode;
    }
  }

  return null;
}

/**
 * Verifies field-error parameters against the shared error catalog.
 *
 * @remarks
 * Parameter names and primitive values must match the stable contract.
 *
 * @param errorCode - Catalog entry associated with the parameters.
 *
 * @param params - Untrusted field-error parameters.
 *
 * @returns Whether parameter names, count, and scalar types are valid.
 *
 */
function hasExpectedParameters(
  errorCode: ErrorCode,
  params: Readonly<Record<string, number | string>> | undefined,
): boolean {
  const expectedParameters = errorCodeCatalog[errorCode].params;
  const parameters: Readonly<Record<string, "number" | "string">> =
    expectedParameters;
  const expectedNames = Object.keys(expectedParameters);
  const isParamsMissing = params === undefined;
  const actualNames = isParamsMissing ? [] : Object.keys(params);
  const hasSameParameterCount = expectedNames.length === actualNames.length;

  if (!hasSameParameterCount) {
    return false;
  }

  return Object.entries(parameters).every(([name, expectedType]) => {
    const value = params?.[name];
    const isNumberValue = typeof value === "number";
    const isFiniteNumber = isNumberValue && Number.isFinite(value);
    const isCorrectNumber = expectedType === "number" && isFiniteNumber;
    const isStringValue = typeof value === "string";
    const isCorrectString = expectedType === "string" && isStringValue;

    return isCorrectNumber || isCorrectString;
  });
}

/**
 * Validates and normalizes field errors from Problem Details.
 *
 * @remarks
 * Unknown field codes or parameters are rejected instead of displayed.
 *
 * @param errors - Optional field errors from the validated problem.
 *
 * @returns Normalized issues, an empty array when absent, or `null` when invalid.
 *
 */
function getFieldErrors(
  errors: ClientProblemDetails["errors"],
): readonly ValidationIssue[] | null {
  const isErrorsMissing = errors === undefined;
  if (isErrorsMissing) {
    return [];
  }

  const fieldErrors: ValidationIssue[] = [];

  for (const error of errors) {
    const errorCode = getKnownErrorCode(error.errorCode);
    const isKnownCode = errorCode !== null;

    if (!isKnownCode) {
      return null;
    }

    const hasValidParameters = hasExpectedParameters(errorCode, error.params);

    if (!hasValidParameters) {
      return null;
    }

    const params = error.params;
    const hasParams = params !== undefined;

    if (hasParams) {
      fieldErrors.push({
        field: error.field,
        errorCode,
        params,
      });
    } else {
      fieldErrors.push({ field: error.field, errorCode });
    }
  }

  return fieldErrors;
}

/**
 * Creates a normalized failure without leaking the raw response body.
 *
 * @remarks
 * Only validated codes, field issues, and optional trace IDs cross the boundary.
 *
 * @param errorCode - Stable API or client error code.
 *
 * @param fieldErrors - Validated field issues.
 *
 * @param traceId - Optional server trace identifier.
 *
 * @returns An application-safe error representation.
 *
 */
function createApiFailure(
  errorCode: ApiErrorCode,
  fieldErrors: readonly ValidationIssue[] = [],
  traceId?: string,
): ApiFailure {
  const hasTraceId = traceId !== undefined;

  return hasTraceId
    ? { errorCode, fieldErrors, traceId }
    : { errorCode, fieldErrors };
}

/**
 * Validates RFC 9457 data and maps it to an application-safe API failure.
 *
 * @remarks
 * HTTP status, catalog status, error codes, and field parameters must agree.
 *
 * @param response - HTTP response carrying the error.
 *
 * @param responseBody - Parsed, untrusted JSON response body.
 *
 * @returns The normalized API failure; malformed responses use a client code.
 *
 */
export function normalizeApiProblem(
  response: Response,
  responseBody: unknown,
): ApiFailure {
  const problemResult = validateProblemDetails.validate(responseBody);
  const isProblemValid = problemResult.success;

  if (!isProblemValid) {
    return createApiFailure(frontendErrorCodes.invalidApiResponse);
  }

  const problem = problemResult.data;
  const hasMatchingStatus = problem.status === response.status;

  if (!hasMatchingStatus) {
    return createApiFailure(frontendErrorCodes.invalidApiResponse);
  }

  const errorCode = getKnownErrorCode(problem.errorCode);
  const isKnownErrorCode = errorCode !== null;

  if (!isKnownErrorCode) {
    return createApiFailure(
      frontendErrorCodes.unknownError,
      [],
      problem.traceId,
    );
  }

  const hasMatchingErrorStatus =
    errorCodeCatalog[errorCode].httpStatus === response.status;

  if (!hasMatchingErrorStatus) {
    return createApiFailure(frontendErrorCodes.invalidApiResponse);
  }

  const fieldErrors = getFieldErrors(problem.errors);
  const isFieldErrorsValid = fieldErrors !== null;

  if (!isFieldErrorsValid) {
    return createApiFailure(
      frontendErrorCodes.unknownError,
      [],
      problem.traceId,
    );
  }

  return createApiFailure(errorCode, fieldErrors, problem.traceId);
}

/**
 * Maps a transport exception to a stable client-side API failure.
 *
 * @remarks
 * Timeout, abort, and network failures have distinct user-facing codes.
 *
 * @param error - Exception raised while sending or reading a response.
 *
 * @returns A normalized failure suitable for localized presentation.
 *
 */
export function normalizeApiTransportError(error: unknown): ApiFailure {
  const isDomException = error instanceof DOMException;
  const isTimeoutName = isDomException && error.name === "TimeoutError";
  const isAbortName = isDomException && error.name === "AbortError";
  const isTimeout = isTimeoutName || isAbortName;

  if (isTimeout) {
    return createApiFailure(frontendErrorCodes.requestTimeout);
  }

  const isNetworkError = error instanceof TypeError;

  if (isNetworkError) {
    return createApiFailure(frontendErrorCodes.networkError);
  }

  const isErrorInstance = error instanceof Error;
  const errorName = isErrorInstance ? error.name : "Unknown";
  console.error("Unexpected envelope API transport failure.", { errorName });
  return createApiFailure(frontendErrorCodes.unknownError);
}
