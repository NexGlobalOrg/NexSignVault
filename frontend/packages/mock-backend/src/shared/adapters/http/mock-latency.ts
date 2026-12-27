/**
 * Controls the optional response delay applied to mock HTTP requests.
 *
 * @remarks
 * Bounds are inclusive integer milliseconds. The frontend validates these
 * values from environment configuration before starting the browser worker.
 *
 */
export interface MockLatencyOptions {
  /**
   * Whether the mock transport should wait before processing a request.
   *
   * @remarks
   * Disabled settings resolve without sampling randomness or creating a timer.
   *
   */
  readonly enabled: boolean;
  /**
   * Minimum randomized delay in milliseconds, inclusive.
   *
   * @remarks
   * The value must be a non-negative integer.
   *
   */
  readonly minMs: number;
  /**
   * Maximum randomized delay in milliseconds, inclusive.
   *
   * @remarks
   * The value must be at least `minMs` and supported by browser timers.
   *
   */
  readonly maxMs: number;
}

/**
 * Injectable timing dependencies for deterministic unit verification.
 *
 * @remarks
 * Production uses `Math.random` and an abort-aware timer when omitted.
 *
 */
export interface MockLatencyDependencies {
  /**
   * Supplies a value in the half-open interval from zero to one.
   *
   * @remarks
   * Invalid samples cause the request-delay operation to reject.
   *
   */
  readonly random?: () => number;
  /**
   * Waits for a delay while observing cancellation of the originating request.
   *
   * @remarks
   * Tests inject this function to avoid real elapsed time.
   *
   */
  readonly wait?: (delayMs: number, signal: AbortSignal) => Promise<void>;
}

/**
 * Highest timer duration supported consistently by browser and Node runtimes.
 *
 * @remarks
 * Larger timeout values can overflow platform timer implementations.
 *
 */
const maximumTimerDelayMs = 2_147_483_647;

/**
 * Creates one shared, abort-aware response-delay operation for mock handlers.
 *
 * @remarks
 * Each request samples an inclusive integer delay and uses that request's
 * signal to cancel the pending timer.
 *
 * @param options - Validated enablement and inclusive delay bounds.
 *
 * @param dependencies - Optional deterministic random and wait implementations.
 *
 * @returns A request-bound delay operation; disabled configuration resolves
 * immediately without sampling randomness or creating a timer.
 *
 * @throws {RangeError} If delay bounds are invalid or the random source returns
 * a value outside the supported half-open interval.
 *
 */
export function createMockRequestLatency(
  options: MockLatencyOptions,
  dependencies: MockLatencyDependencies = {},
): (request: Request) => Promise<void> {
  assertValidLatencyBounds(options);
  const isEnabled = options.enabled;

  if (!isEnabled) {
    return () => Promise.resolve();
  }

  const random = dependencies.random ?? Math.random;
  const wait = dependencies.wait ?? waitForAbortableDelay;

  return async (request) => {
    const delayMs = getRandomLatencyDelay(options, random);
    await wait(delayMs, request.signal);
  };
}

/**
 * Rejects delay settings that cannot be represented safely by timers.
 *
 * @remarks
 * Both endpoints are inclusive non-negative integer milliseconds.
 *
 * @param options - Delay bounds to validate.
 *
 * @returns No value when the bounds are valid.
 *
 * @throws {RangeError} When a bound is fractional, negative, inverted, or too large.
 *
 */
function assertValidLatencyBounds(options: MockLatencyOptions): void {
  const { maxMs, minMs } = options;
  const hasValidBounds =
    Number.isInteger(minMs) &&
    Number.isInteger(maxMs) &&
    minMs >= 0 &&
    maxMs >= minMs &&
    maxMs <= maximumTimerDelayMs;

  if (!hasValidBounds) {
    throw new RangeError(
      "Mock latency bounds must be supported non-negative integers with maxMs >= minMs.",
    );
  }
}

/**
 * Maps one valid random sample onto the configured inclusive delay interval.
 *
 * @remarks
 * The sample must be finite and fall in the half-open interval `[0, 1)`.
 *
 * @param options - Validated minimum and maximum delay.
 *
 * @param random - Source of the next normalized sample.
 *
 * @returns An integer delay in milliseconds within the configured bounds.
 *
 * @throws {RangeError} If the random source returns an unsupported sample.
 *
 */
function getRandomLatencyDelay(
  options: MockLatencyOptions,
  random: () => number,
): number {
  const sample = random();
  const isValidSample = Number.isFinite(sample) && sample >= 0 && sample < 1;

  if (!isValidSample) {
    throw new RangeError(
      "The mock latency random source must return a value in [0, 1).",
    );
  }

  const delayRange = options.maxMs - options.minMs + 1;
  return options.minMs + Math.floor(sample * delayRange);
}

/**
 * Waits for the configured response delay and rejects when its request aborts.
 *
 * @remarks
 * The abort listener is removed after either completion path to avoid retaining
 * the request signal beyond the pending delay.
 *
 * @param delayMs - Non-negative integer duration before the response continues.
 *
 * @param signal - Request signal used to cancel the pending timer.
 *
 * @returns A promise that resolves after the delay or rejects on cancellation.
 *
 */
function waitForAbortableDelay(
  delayMs: number,
  signal: AbortSignal,
): Promise<void> {
  const wasAlreadyAborted = signal.aborted;
  if (wasAlreadyAborted) {
    return Promise.reject(getAbortReason(signal));
  }

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", handleAbort);
      resolve();
    }, delayMs);

    /**
     * Cancels the pending timer and rejects with the request's abort exception.
     *
     * @remarks
     * The handler removes itself after clearing the timer to release the signal.
     *
     * @returns No value; rejects the enclosing delay promise.
     *
     */
    function handleAbort() {
      clearTimeout(timer);
      signal.removeEventListener("abort", handleAbort);
      reject(getAbortReason(signal));
    }

    signal.addEventListener("abort", handleAbort, { once: true });
  });
}

/**
 * Returns an existing error reason or a standard abort exception.
 *
 * @remarks
 * Non-Error abort reasons are normalized to an `AbortError` DOMException.
 *
 * @param signal - Aborted request signal.
 *
 * @returns The original error reason or a standard abort exception.
 *
 */
function getAbortReason(signal: AbortSignal): Error {
  const hasErrorReason = signal.reason instanceof Error;
  if (hasErrorReason) {
    return signal.reason;
  }

  return new DOMException("Request aborted.", "AbortError");
}
