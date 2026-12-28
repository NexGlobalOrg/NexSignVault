import { ErrorCodes, errorCodeCatalog } from "@nexsignvault/contracts";
import { type EnvelopeCollection } from "@nexsignvault/validation/envelopes";
import {
  problemDetailsSchema,
  type ProblemDetails,
} from "@nexsignvault/validation/problem-details";
import { createZodValidator } from "@nexsignvault/validation/zod";

import { MockPersistenceError } from "@/envelopes/application/errors/mock-persistence-error.js";

/**
 * Validates stable Problem Details bodies before they leave the controller.
 *
 * @remarks
 * This guards the mock transport against invalid error payloads.
 *
 */
const validateProblemDetails = createZodValidator(problemDetailsSchema);

/**
 * Describes a framework-independent HTTP controller response.
 *
 * @remarks
 * The transport adapter serializes this validated body using its media type.
 *
 */
export interface EnvelopeControllerResponse {
  /**
   * HTTP status associated with the API response.
   *
   * @remarks
   * Error statuses match the stable error-code catalog.
   *
   */
  readonly status: number;

  /**
   * Response media type.
   *
   * @remarks
   * Successful resources use JSON; errors use RFC 9457 Problem Details.
   *
   */
  readonly contentType: "application/json" | "application/problem+json";

  /**
   * Validated resource or Problem Details body.
   *
   * @remarks
   * The controller validates the value before returning this boundary object.
   *
   */
  readonly body: EnvelopeCollection | ProblemDetails | object;
}

/**
 * Describes one field validation issue returned in Problem Details.
 *
 * @remarks
 * Codes and interpolation parameters are stable contract values.
 *
 */
interface ProblemFieldError {
  /**
   * Invalid request field path.
   *
   * @remarks
   * The value identifies the field that failed request validation.
   *
   */
  readonly field: string;

  /**
   * Stable code describing the field validation failure.
   *
   * @remarks
   * Client localization uses this code instead of server-authored text.
   *
   */
  readonly errorCode: (typeof ErrorCodes)[keyof typeof ErrorCodes];

  /**
   * Optional parameters used to format a localized message.
   *
   * @remarks
   * Values are restricted to primitive string and number data.
   *
   */
  readonly params?: Readonly<Record<string, number | string>>;
}

/**
 * Creates RFC 9457 Problem Details with a catalog-owned status and message.
 *
 * @remarks
 * Field issues are omitted when none are supplied.
 *
 * @param errorCode - Stable code describing the failure.
 *
 * @param errors - Optional normalized field validation issues.
 *
 * @returns A validated Problem Details response.
 *
 * @throws {Error} If the constructed Problem Details violates its schema.
 *
 */
export function createProblemResponse(
  errorCode: (typeof ErrorCodes)[keyof typeof ErrorCodes],
  errors?: readonly ProblemFieldError[],
): EnvelopeControllerResponse {
  const definition = errorCodeCatalog[errorCode];
  const typeSuffix = errorCode.toLowerCase().replaceAll("_", "-");
  const baseProblem = {
    type: `urn:nexsignvault:problem:${typeSuffix}`,
    title: definition.title,
    status: definition.httpStatus,
    errorCode,
    detail: definition.description,
  };
  const hasErrors = errors !== undefined && errors.length > 0;
  const candidate = hasErrors ? { ...baseProblem, errors } : baseProblem;
  const validationResult = validateProblemDetails.validate(candidate);
  const isProblemValid = validationResult.success;

  if (!isProblemValid) {
    throw new Error("The mock API created invalid Problem Details.");
  }

  return {
    status: validationResult.data.status,
    contentType: "application/problem+json",
    body: validationResult.data,
  };
}

/**
 * Converts typed persistence failures to the stable API error response.
 *
 * @remarks
 * Unexpected programming errors are rethrown rather than hidden as success.
 *
 * @param error - Error thrown by the persistence boundary.
 *
 * @returns An internal-server response for a typed persistence failure.
 *
 * @throws {Error} If the error is not a typed persistence failure.
 *
 */
export function mapPersistenceFailure(
  error: unknown,
): EnvelopeControllerResponse {
  const isPersistenceFailure = error instanceof MockPersistenceError;

  if (!isPersistenceFailure) {
    throw error;
  }

  console.error("Mock envelope persistence failed.", { errorName: error.name });
  return createProblemResponse(ErrorCodes.InternalServerError);
}
