import { afterEach, expect, it, vi } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";

import {
  createMockFailureResponse,
  createMockFailureSelector,
  type MockFailureOptions,
} from "@/shared/adapters/http/mock-failure.js";

/**
 * Fractional failure rate used to exercise random sampling.
 *
 * @remarks
 * The midpoint keeps deterministic below-rate and above-rate cases distinct.
 *
 */
const FRACTIONAL_RATE = 0.5;
/**
 * Failure mode that always produces a Problem Details response.
 *
 * @remarks
 * It is used for deterministic always-failing selector cases.
 *
 */
const SERVER_ERROR_MODE = "server-error" as const;
/**
 * Failure mode that produces a network error response.
 *
 * @remarks
 * It is used to verify the MSW network-error response shape.
 *
 */
const NETWORK_ERROR_MODE = "network-error" as const;

afterEach(() => {
  vi.restoreAllMocks();
});

it("returns no failure for disabled mode or zero rate without sampling", () => {
  const random = vi.fn(() => 0);
  const disabledMode = createMockFailureSelector(
    { mode: "none", rate: FRACTIONAL_RATE },
    { random },
  );
  const disabledRate = createMockFailureSelector(
    { mode: SERVER_ERROR_MODE, rate: 0 },
    { random },
  );

  expect(disabledMode()).toBeNull();
  expect(disabledRate()).toBeNull();
  expect(random).not.toHaveBeenCalled();
});

it("always fails with deterministic rate one without sampling", () => {
  const random = vi.fn(() => 0);
  const selectFailure = createMockFailureSelector(
    { mode: SERVER_ERROR_MODE, rate: 1 },
    { random },
  );

  expect(selectFailure()).toBe(SERVER_ERROR_MODE);
  expect(selectFailure()).toBe(SERVER_ERROR_MODE);
  expect(random).not.toHaveBeenCalled();
});

it("samples fractional failure rates using deterministic randomness", () => {
  const belowRate = createMockFailureSelector(
    { mode: SERVER_ERROR_MODE, rate: FRACTIONAL_RATE },
    { random: () => 0.25 },
  );
  const aboveRate = createMockFailureSelector(
    { mode: SERVER_ERROR_MODE, rate: FRACTIONAL_RATE },
    { random: () => 0.75 },
  );

  expect(belowRate()).toBe(SERVER_ERROR_MODE);
  expect(aboveRate()).toBeNull();
});

it("uses Math.random when no random source is supplied", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const selectFailure = createMockFailureSelector({
    mode: SERVER_ERROR_MODE,
    rate: FRACTIONAL_RATE,
  });

  expect(selectFailure()).toBe(SERVER_ERROR_MODE);
});

it("rejects unsupported options and invalid random samples", () => {
  const invalidOptions: MockFailureOptions[] = [
    { mode: "unsupported" as MockFailureOptions["mode"], rate: 0 },
    { mode: SERVER_ERROR_MODE, rate: -0.1 },
    { mode: SERVER_ERROR_MODE, rate: 1.1 },
    { mode: SERVER_ERROR_MODE, rate: Number.NaN },
  ];
  for (const options of invalidOptions) {
    expect(() => createMockFailureSelector(options)).toThrow(RangeError);
  }

  const invalidSamples = [1, -0.1, Number.NaN, Number.POSITIVE_INFINITY];
  for (const sample of invalidSamples) {
    const selectFailure = createMockFailureSelector(
      { mode: SERVER_ERROR_MODE, rate: FRACTIONAL_RATE },
      { random: () => sample },
    );
    expect(() => selectFailure()).toThrow(RangeError);
  }
});

it("serializes network and server failure responses", async () => {
  const networkResponse = createMockFailureResponse(NETWORK_ERROR_MODE);
  expect(networkResponse.type).toBe("error");
  expect(networkResponse.ok).toBe(false);

  const serverResponse = createMockFailureResponse(SERVER_ERROR_MODE);
  expect(serverResponse.status).toBe(500);
  expect(serverResponse.headers.get("Content-Type")).toContain(
    "application/problem+json",
  );
  await expect(serverResponse.json()).resolves.toMatchObject({
    errorCode: ErrorCodes.InternalServerError,
    status: 500,
  });
});
