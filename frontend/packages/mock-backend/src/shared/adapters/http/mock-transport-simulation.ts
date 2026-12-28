import {
  createMockFailureSelector,
  createMockFailureResponse,
  type MockFailureOptions,
} from "@/shared/adapters/http/mock-failure.js";
import {
  createMockRequestLatency,
  type MockLatencyOptions,
} from "@/shared/adapters/http/mock-latency.js";

export type { MockLatencyOptions } from "@/shared/adapters/http/mock-latency.js";

/**
 * Centralized latency and failure policy for every mocked HTTP endpoint.
 *
 * @remarks
 * Handlers receive this single configuration object at registration so no
 * feature owns or duplicates transport simulation behavior.
 *
 */
export interface MockTransportOptions {
  /**
   * Optional randomized response delay applied before processing.
   *
   * @remarks
   * Disabled latency resolves without randomness or timers.
   *
   */
  readonly latency: MockLatencyOptions;
  /**
   * Injected server or network failure scenario applied after latency.
   *
   * @remarks
   * `none` mode preserves normal controller success and validation behavior.
   *
   */
  readonly failure: MockFailureOptions;
}

/**
 * Injectable timing and randomness dependencies for deterministic tests.
 *
 * @remarks
 * Production uses abort-aware timers and `Math.random` when omitted.
 *
 */
export interface MockTransportDependencies {
  /**
   * Supplies normalized random samples for latency and fractional failures.
   *
   * @remarks
   * Deterministic rates and disabled latency do not consume samples.
   *
   */
  readonly random?: () => number;
  /**
   * Waits for a mock delay while observing request cancellation.
   *
   * @remarks
   * Tests inject this function to avoid real elapsed time.
   *
   */
  readonly wait?: (delayMs: number, signal: AbortSignal) => Promise<void>;
}

/**
 * Applies configured mock transport behavior before a route resolver runs.
 *
 * @remarks
 * The simulator resolves to null when processing should continue to the
 * controller, or to a generated failure response that short-circuits it.
 *
 */
export type MockTransportSimulator = (
  request: Request,
) => Promise<Response | null>;

/**
 * Creates the shared request simulator for latency and failure policy.
 *
 * @remarks
 * Each request waits for its sampled latency before failure selection so
 * aborted requests reject as cancellation. Failure selection then returns a
 * server Problem Details or network error response without invoking the
 * controller.
 *
 * @param configuration - Validated latency and failure settings for the transport.
 *
 * @param dependencies - Optional deterministic timing and random sources.
 *
 * @returns A request simulator returning null for normal processing.
 *
 */
export function createMockTransportSimulator(
  configuration: MockTransportOptions | MockLatencyOptions,
  dependencies: MockTransportDependencies = {},
): MockTransportSimulator {
  const options = normalizeTransportOptions(configuration);
  const waitForLatency = createMockRequestLatency(
    options.latency,
    dependencies,
  );
  const selectFailure = createMockFailureSelector(
    options.failure,
    dependencies,
  );
  return async (request) => {
    await waitForLatency(request);
    const failure = selectFailure();
    const hasFailure = failure !== null;
    return hasFailure ? createMockFailureResponse(failure) : null;
  };
}

/**
 * Minimal route resolver input carrying the intercepted request.
 *
 * @remarks
 * Route parameters remain optional because handlers rely only on the request.
 *
 */
interface MockRouteResolverInput {
  /**
   * Intercepted HTTP request passed to transport simulation.
   *
   * @remarks
   * Cancellation signals are observed while waiting for latency.
   *
   */
  readonly request: Request;
  /**
   * Route parameters resolved by the mocked route pattern.
   *
   * @remarks
   * Values are forwarded to the wrapped resolver unchanged.
   *
   */
  readonly params: Readonly<
    Record<string, string | readonly string[] | undefined>
  >;
}

/**
 * Wraps an MSW route resolver with shared transport simulation.
 *
 * @remarks
 * The wrapper executes latency and configured failure before delegating to
 * the route resolver, ensuring every read and mutation shares one boundary.
 *
 * @typeParam TInput - Route resolver input containing the intercepted request.
 *
 * @param simulate - Shared transport simulator bound to the handler factory.
 *
 * @param resolver - Controller-delegating route resolver for normal requests.
 *
 * @returns A resolver preserving the original response or failure response.
 *
 */
export function withMockTransport<TInput extends MockRouteResolverInput>(
  simulate: MockTransportSimulator,
  resolver: (input: TInput) => Response | Promise<Response>,
): (input: TInput) => Promise<Response> {
  return async (input) => {
    const failureResponse = await simulate(input.request);
    const hasFailureResponse = failureResponse !== null;
    if (hasFailureResponse) {
      return failureResponse;
    }
    return resolver(input);
  };
}

/**
 * Normalizes latency-only settings into complete mock transport options.
 *
 * @remarks
 * Existing callers that configure only latency receive disabled failure
 * simulation; complete transport settings pass through unchanged.
 *
 * @param configuration - Latency-only settings or complete transport settings.
 *
 * @returns Complete transport options with an explicit failure policy.
 *
 */
function normalizeTransportOptions(
  configuration: MockTransportOptions | MockLatencyOptions,
): MockTransportOptions {
  const hasCompleteTransportOptions = "latency" in configuration;
  if (hasCompleteTransportOptions) {
    return configuration;
  }
  return {
    failure: { mode: "none", rate: 0 },
    latency: configuration,
  };
}
