import { HttpResponse } from "msw";

import { ErrorCodes, errorCodeCatalog } from "@nexsignvault/contracts";
import { problemDetailsSchema } from "@nexsignvault/validation/problem-details";

/**
 * Identifies the supported mock transport failure scenarios.
 *
 * @remarks
 * Validation failures are produced by controller request schemas. This mode
 * selects failures that occur outside normal request validation.
 *
 */
const mockFailureModes = {
  networkError: "network-error",
  none: "none",
  serverError: "server-error",
} as const;

/**
 * A supported mock failure mode.
 *
 * @remarks
 * `none` disables injected failures and leaves controller behavior intact.
 *
 */
type MockFailureMode = (typeof mockFailureModes)[keyof typeof mockFailureModes];

/**
 * A concrete injected failure returned by the failure selector.
 *
 * @remarks
 * The selector never returns `none`; it returns null instead.
 *
 */
export type MockInjectedFailure = Exclude<MockFailureMode, "none">;

/**
 * Controls centralized failure simulation for mock HTTP responses.
 *
 * @remarks
 * Rate values are normalized probabilities in the closed interval `[0, 1]`.
 * Rates of zero and one are deterministic and skip random sampling.
 *
 */
export interface MockFailureOptions {
  /**
   * Failure scenario returned when a request is selected for failure.
   *
   * @remarks
   * `none` disables failure simulation without sampling randomness.
   *
   */
  readonly mode: MockFailureMode;
  /**
   * Probability in the closed interval `[0, 1]` that a request fails.
   *
   * @remarks
   * Zero never fails and one always fails; fractional values sample once.
   *
   */
  readonly rate: number;
}

/**
 * Injectable randomness for deterministic failure selection tests.
 *
 * @remarks
 * Production uses `Math.random` when this value is omitted.
 *
 */
export interface MockFailureDependencies {
  /**
   * Supplies a value in the half-open interval from zero to one.
   *
   * @remarks
   * Samples outside the supported interval cause the selector to throw.
   *
   */
  readonly random?: () => number;
}

/**
 * Chooses which mock requests fail for one configured scenario.
 *
 * @remarks
 * Selection validates options before use. Deterministic rates avoid consuming
 * randomness, while fractional rates require one valid sample per request.
 *
 * @param options - Validated failure mode and normalized failure rate.
 *
 * @param dependencies - Optional deterministic randomness source.
 *
 * @returns A selector returning an injected failure or null for success.
 *
 * @throws {RangeError} If the mode or rate is unsupported, or a random sample
 * is outside `[0, 1)`.
 *
 */
export function createMockFailureSelector(
  options: MockFailureOptions,
  dependencies: MockFailureDependencies = {},
): () => MockInjectedFailure | null {
  assertValidFailureOptions(options);
  const hasNoFailure =
    options.mode === mockFailureModes.none || options.rate === 0;
  if (hasNoFailure) {
    return () => null;
  }
  const concreteMode = options.mode;
  const isAlwaysFailing = options.rate === 1;
  if (isAlwaysFailing) {
    return () => concreteMode;
  }
  const random = dependencies.random ?? Math.random;
  return () => {
    const sample = getValidSample(random);
    const isSampleBelowRate = sample < options.rate;
    return isSampleBelowRate ? concreteMode : null;
  };
}

/**
 * Rejects failure options that cannot represent a supported scenario.
 *
 * @remarks
 * Runtime validation complements the TypeScript mode union so unvalidated
 * configuration cannot silently disable or exaggerate failure simulation.
 *
 * @param options - Candidate failure simulation options.
 *
 * @returns No value when mode and rate are valid.
 *
 * @throws {RangeError} If the mode is unknown or the rate is outside `[0, 1]`.
 *
 */
function assertValidFailureOptions(options: MockFailureOptions): void {
  const supportedModes: readonly string[] = Object.values(mockFailureModes);
  const isModeSupported = supportedModes.includes(options.mode);
  const isRateValid =
    Number.isFinite(options.rate) && options.rate >= 0 && options.rate <= 1;
  const hasValidOptions = isModeSupported && isRateValid;
  if (!hasValidOptions) {
    throw new RangeError(
      "Mock failure options require a supported mode and a rate between 0 and 1.",
    );
  }
}

/**
 * Reads one normalized random sample for fractional failure rates.
 *
 * @remarks
 * Invalid values are rejected instead of producing unpredictable failures.
 *
 * @param random - Source of the next normalized sample.
 *
 * @returns A finite sample in the half-open interval `[0, 1)`.
 *
 * @throws {RangeError} If the random source returns an unsupported sample.
 *
 */
function getValidSample(random: () => number): number {
  const sample = random();
  const isValidSample = Number.isFinite(sample) && sample >= 0 && sample < 1;
  if (!isValidSample) {
    throw new RangeError(
      "The mock failure random source must return a value in [0, 1).",
    );
  }
  return sample;
}

/**
 * Serializes a selected mock failure using realistic MSW transport behavior.
 *
 * @remarks
 * Server errors return validated Problem Details with the contract's internal
 * error code. Network errors return MSW's network error response so browser
 * fetch calls reject like an unavailable backend.
 *
 * @param mode - Injected failure mode excluding `none`.
 *
 * @returns A generated server-error or network-error response.
 *
 */
export function createMockFailureResponse(mode: MockInjectedFailure): Response {
  const isNetworkError = mode === mockFailureModes.networkError;
  if (isNetworkError) {
    return HttpResponse.error();
  }
  return createInternalServerErrorResponse();
}

/**
 * Builds a validated internal-server-error Problem Details response.
 *
 * @remarks
 * The body uses the shared error-code catalog so clients receive the same
 * stable code and status as a real server failure.
 *
 * @returns A 500 Problem Details HTTP response.
 *
 */
function createInternalServerErrorResponse(): Response {
  const definition = errorCodeCatalog[ErrorCodes.InternalServerError];
  const body = problemDetailsSchema.parse({
    type: "urn:nexsignvault:problem:internal-server-error",
    title: definition.title,
    status: definition.httpStatus,
    errorCode: ErrorCodes.InternalServerError,
    detail: definition.description,
  });
  return HttpResponse.json(body, {
    status: definition.httpStatus,
    headers: { ["Content-Type"]: "application/problem+json" },
  });
}
