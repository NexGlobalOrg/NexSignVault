import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createMockRequestLatency,
  type MockLatencyOptions,
} from "@/envelopes/adapters/http/mock-request-latency.js";

/**
 * Representative mock delay bounds used to test deterministic range sampling.
 *
 * @remarks
 * The endpoints correspond to the application's documented default interval.
 *
 */
const latencyRange: MockLatencyOptions = {
  enabled: true,
  maxMs: 4_000,
  minMs: 1_000,
};

/**
 * Creates a local mock API request with an optional cancellation signal.
 *
 * @remarks
 * A fresh request keeps one test's abort state isolated from other cases.
 *
 * @param signal - Signal passed to the request, when supplied.
 *
 * @returns A request targeting the mock envelope collection.
 *
 */
function createRequest(signal?: AbortSignal): Request {
  return new Request(
    "https://mock.example.test/api/v1/envelopes",
    signal === undefined ? {} : { signal },
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("createMockRequestLatency", () => {
  it("samples inclusive delay bounds deterministically", async () => {
    const wait = vi.fn(() => Promise.resolve());
    const applyMinimumLatency = createMockRequestLatency(latencyRange, {
      random: () => 0,
      wait,
    });
    const minimumRequest = createRequest();

    await applyMinimumLatency(minimumRequest);

    expect(wait).toHaveBeenCalledWith(1_000, minimumRequest.signal);

    const applyMaximumLatency = createMockRequestLatency(latencyRange, {
      random: () => 0.999_999,
      wait,
    });
    const maximumRequest = createRequest();

    await applyMaximumLatency(maximumRequest);

    expect(wait).toHaveBeenLastCalledWith(4_000, maximumRequest.signal);
  });

  it("does not sample randomness or wait when latency is disabled", async () => {
    const random = vi.fn(() => 0.5);
    const wait = vi.fn(() => Promise.resolve());
    const applyLatency = createMockRequestLatency(
      { enabled: false, maxMs: 0, minMs: 0 },
      { random, wait },
    );

    await applyLatency(createRequest());

    expect(random).not.toHaveBeenCalled();
    expect(wait).not.toHaveBeenCalled();
  });

  it("resolves at the configured delay and removes its timer listener", async () => {
    vi.useFakeTimers();
    const applyLatency = createMockRequestLatency(
      { enabled: true, maxMs: 25, minMs: 25 },
      { random: () => 0 },
    );
    const pendingDelay = applyLatency(createRequest());

    await vi.advanceTimersByTimeAsync(25);
    await expect(pendingDelay).resolves.toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("rejects a pending delay and clears its timer when the request aborts", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const applyLatency = createMockRequestLatency(
      { enabled: true, maxMs: 1_000, minMs: 1_000 },
      { random: () => 0 },
    );
    const pendingDelay = applyLatency(createRequest(controller.signal));

    controller.abort("The request is no longer needed.");

    await expect(pendingDelay).rejects.toMatchObject({ name: "AbortError" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("rejects pre-aborted requests, invalid bounds, and invalid random samples", async () => {
    const controller = new AbortController();
    controller.abort();
    const applyToAbortedRequest = createMockRequestLatency({
      enabled: true,
      maxMs: 1_000,
      minMs: 1_000,
    });

    await expect(
      applyToAbortedRequest(createRequest(controller.signal)),
    ).rejects.toMatchObject({ name: "AbortError" });

    const invalidBounds: MockLatencyOptions[] = [
      { enabled: true, maxMs: 5, minMs: 6 },
      { enabled: true, maxMs: 5, minMs: -1 },
      { enabled: true, maxMs: 1.5, minMs: 1 },
      { enabled: true, maxMs: 2_147_483_648, minMs: 1 },
    ];

    for (const options of invalidBounds) {
      expect(() => createMockRequestLatency(options)).toThrow(RangeError);
    }

    const applyLatency = createMockRequestLatency(latencyRange, {
      random: () => 1,
      wait: vi.fn(() => Promise.resolve()),
    });

    await expect(applyLatency(createRequest())).rejects.toThrow(RangeError);
  });
});
