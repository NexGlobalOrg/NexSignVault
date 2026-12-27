import { afterEach, expect, it, vi } from "vitest";

import { currentSessionQueryKey } from "@/app/hooks/use-current-session-query.js";
import { InitializationOperationTimeoutError } from "@/app/initialization/initialization-coordinator.js";
import { CURRENT_SESSION_FIXTURE } from "@/test-fixtures/current-session.js";
import {
  advanceWhileTracking,
  completedBeforeSession,
  completedBeforeTranslations,
  defaultRequiredOperationCount,
  delayedSessionLatencyMs,
  fullProgressPercent,
  longSessionLatencyMs,
  progressAfterConfiguration,
  progressBeforeSessionCompletion,
  remainingSessionAdvanceMs,
  sessionAttemptsAfterRetry,
  sessionStartAdvanceMs,
  shortSessionLatencyMs,
  stalledOperationTimeoutMs,
  createCoordinator,
  httpConfig,
  mockConfig,
} from "@/test-utils/initialization.js";

afterEach(() => {
  vi.useRealTimers();
});

it("completes real required operations and seeds the session cache", async () => {
  const {
    applyPreferences,
    coordinator,
    getConfig,
    getCurrentSession,
    queryClient,
    setWorkspaceId,
    startMockBackend,
    waitForTranslations,
  } = createCoordinator();

  const snapshot = await coordinator.start();

  expect(snapshot.status).toBe("completed");
  expect(snapshot.progress).toBe(fullProgressPercent);
  expect(snapshot.completedOperations).toBe(defaultRequiredOperationCount);
  expect(snapshot.requiredOperations).toBe(defaultRequiredOperationCount);
  expect(snapshot.operations.map((operation) => operation.id)).toEqual([
    "preferences",
    "configuration",
    "translations",
    "infrastructure",
    "session",
    "workspace",
  ]);
  expect(applyPreferences).toHaveBeenCalledOnce();
  expect(getConfig).toHaveBeenCalledOnce();
  expect(waitForTranslations).toHaveBeenCalledOnce();
  expect(startMockBackend).toHaveBeenCalledWith(mockConfig.mockLatency);
  expect(getCurrentSession).toHaveBeenCalledOnce();
  expect(setWorkspaceId).toHaveBeenCalledWith(
    CURRENT_SESSION_FIXTURE.activeWorkspace.id,
  );
  expect(
    queryClient.getQueryData(
      currentSessionQueryKey(CURRENT_SESSION_FIXTURE.activeWorkspace.id),
    ),
  ).toEqual(CURRENT_SESSION_FIXTURE);
  expect(snapshot.currentOperationId).toBeUndefined();
});

it("skips the mock backend for HTTP mode and non-demo mock builds", async () => {
  const http = createCoordinator({
    getConfig: () => httpConfig,
  });
  const httpSnapshot = await http.coordinator.start();
  expect(httpSnapshot.status).toBe("completed");
  expect(http.startMockBackend).not.toHaveBeenCalled();

  const productionMock = createCoordinator({
    isDevelopmentOrDemo: false,
  });
  const productionSnapshot = await productionMock.coordinator.start();
  expect(productionSnapshot.status).toBe("completed");
  expect(productionMock.startMockBackend).not.toHaveBeenCalled();
});

it("stays below completion while translations remain pending", async () => {
  let resolveTranslations: (() => void) | undefined;
  const translations = new Promise<void>((resolve) => {
    resolveTranslations = resolve;
  });
  const { coordinator } = createCoordinator({
    waitForTranslations: () => translations,
  });
  const completion = coordinator.start();

  await vi.waitFor(() => {
    expect(coordinator.getSnapshot().completedOperations).toBe(
      completedBeforeTranslations,
    );
  });
  const pendingSnapshot = coordinator.getSnapshot();
  expect(pendingSnapshot.status).toBe("running");
  expect(pendingSnapshot.progress).toBe(progressAfterConfiguration);
  expect(pendingSnapshot.currentOperationId).toBe("translations");

  resolveTranslations?.();
  const finalSnapshot = await completion;
  expect(finalSnapshot.status).toBe("completed");
  expect(finalSnapshot.progress).toBe(fullProgressPercent);
});

it("keeps progress at the last completed stage through delayed session latency", async () => {
  vi.useFakeTimers();
  const { coordinator } = createCoordinator({
    getCurrentSession: (signal) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          resolve(CURRENT_SESSION_FIXTURE);
        }, delayedSessionLatencyMs);
        signal.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(new Error("aborted"));
        });
      }),
  });
  const completion = coordinator.start();

  expect(await advanceWhileTracking(coordinator, sessionStartAdvanceMs)).toBe(
    false,
  );
  const delayedSnapshot = coordinator.getSnapshot();
  expect(delayedSnapshot.status).toBe("running");
  expect(delayedSnapshot.completedOperations).toBe(completedBeforeSession);
  expect(delayedSnapshot.progress).toBe(progressBeforeSessionCompletion);
  expect(delayedSnapshot.currentOperationId).toBe("session");

  expect(
    await advanceWhileTracking(coordinator, remainingSessionAdvanceMs),
  ).toBe(false);
  expect(coordinator.getSnapshot().progress).toBe(
    progressBeforeSessionCompletion,
  );

  expect(await advanceWhileTracking(coordinator, 1)).toBe(true);
  const finalSnapshot = await completion;
  expect(finalSnapshot.status).toBe("completed");
  expect(finalSnapshot.progress).toBe(fullProgressPercent);
});

it("increases elapsed initialization time with larger simulated session latency", async () => {
  /**
   * Measures actual coordinator completion duration for one latency.
   *
   * @param latencyMs - Simulated session response delay.
   *
   * @remarks
   * Fake timers make elapsed time deterministic for both latency bounds.
   *
   * @returns Elapsed fake-clock milliseconds and final progress.
   *
   */
  async function runLatencyMeasurement(latencyMs: number) {
    vi.useFakeTimers();
    const { coordinator } = createCoordinator({
      getCurrentSession: () =>
        new Promise((resolve) => {
          setTimeout(() => {
            resolve(CURRENT_SESSION_FIXTURE);
          }, latencyMs);
        }),
    });
    const startedAt = Date.now();
    const completion = coordinator.start();
    const isCompletedEarly = await advanceWhileTracking(
      coordinator,
      latencyMs - 1,
    );
    expect(isCompletedEarly).toBe(false);
    expect(coordinator.getSnapshot().progress).toBe(
      progressBeforeSessionCompletion,
    );
    await advanceWhileTracking(coordinator, 1);
    const snapshot = await completion;
    return {
      elapsed: Date.now() - startedAt,
      progress: snapshot.progress,
    };
  }

  const fast = await runLatencyMeasurement(shortSessionLatencyMs);
  const slow = await runLatencyMeasurement(longSessionLatencyMs);
  expect(fast).toEqual({
    elapsed: shortSessionLatencyMs,
    progress: fullProgressPercent,
  });
  expect(slow).toEqual({
    elapsed: longSessionLatencyMs,
    progress: fullProgressPercent,
  });
  expect(slow.elapsed).toBeGreaterThan(fast.elapsed);
});

it("fails on session rejection and completes after retry without rerunning completed operations", async () => {
  const getCurrentSession = vi
    .fn()
    .mockRejectedValueOnce(new Error("session unavailable"))
    .mockResolvedValue(CURRENT_SESSION_FIXTURE);
  const {
    applyPreferences,
    coordinator,
    getConfig,
    queryClient,
    setWorkspaceId,
  } = createCoordinator({ getCurrentSession });

  const failedSnapshot = await coordinator.start();
  expect(failedSnapshot.status).toBe("failed");
  expect(failedSnapshot.failedOperationId).toBe("session");
  expect(failedSnapshot.progress).toBeLessThan(fullProgressPercent);
  expect(
    failedSnapshot.operations.find((operation) => operation.id === "workspace")
      ?.state,
  ).toBe("pending");

  const finalSnapshot = await coordinator.retry();
  expect(finalSnapshot.status).toBe("completed");
  expect(finalSnapshot.progress).toBe(fullProgressPercent);
  expect(getCurrentSession).toHaveBeenCalledTimes(sessionAttemptsAfterRetry);
  expect(getConfig).toHaveBeenCalledOnce();
  expect(applyPreferences).toHaveBeenCalledOnce();
  expect(setWorkspaceId).toHaveBeenCalledWith(
    CURRENT_SESSION_FIXTURE.activeWorkspace.id,
  );
  expect(
    queryClient.getQueryData(
      currentSessionQueryKey(CURRENT_SESSION_FIXTURE.activeWorkspace.id),
    ),
  ).toEqual(CURRENT_SESSION_FIXTURE);
});

it("times out stalled work, aborts it, and recovers on retry", async () => {
  vi.useFakeTimers();
  let sessionAttempts = 0;
  let isAborted = false;
  const { coordinator } = createCoordinator({
    defaultTimeoutMs: stalledOperationTimeoutMs,
    getCurrentSession: (signal) => {
      sessionAttempts += 1;
      const isFirstAttempt = sessionAttempts === 1;
      if (isFirstAttempt) {
        return new Promise((...callbacks) => {
          const reject = callbacks[1];
          signal.addEventListener("abort", () => {
            isAborted = true;
            reject(new Error("aborted"));
          });
        });
      }
      return Promise.resolve(CURRENT_SESSION_FIXTURE);
    },
  });

  const completion = coordinator.start();
  await vi.advanceTimersByTimeAsync(stalledOperationTimeoutMs);
  const failedSnapshot = await completion;
  expect(failedSnapshot.status).toBe("failed");
  expect(failedSnapshot.failedOperationId).toBe("session");
  expect(
    failedSnapshot.operations.find((operation) => operation.id === "session")
      ?.error,
  ).toBeInstanceOf(InitializationOperationTimeoutError);
  expect(isAborted).toBe(true);
  expect(failedSnapshot.progress).toBeLessThan(fullProgressPercent);

  const finalSnapshot = await coordinator.retry();
  expect(finalSnapshot.status).toBe("completed");
  expect(finalSnapshot.progress).toBe(fullProgressPercent);
  expect(sessionAttempts).toBe(sessionAttemptsAfterRetry);
});
