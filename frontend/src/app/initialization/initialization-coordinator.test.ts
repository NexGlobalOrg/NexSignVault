import { afterEach, expect, it, vi } from "vitest";

import {
  InitializationCoordinator,
  InitializationOperationTimeoutError,
  type InitializationOperationDefinition,
} from "@/app/initialization/initialization-coordinator.js";
import {
  coordinatorTimeoutMs,
  createDeferred,
  createRetryingCoordinator,
  fullProgressPercent,
  halfProgressPercent,
  oneThirdProgressPercent,
  parallelRetryAttemptCount,
  twoOperationCount,
} from "@/test-utils/initialization.js";
import type { ConfigurationOperationResult } from "@/test-utils/initialization.js";

afterEach(() => {
  vi.useRealTimers();
});

/**
 * Snapshot returned by coordinator start and retry operations.
 *
 * @remarks
 * The alias keeps extracted assertion helpers concise.
 *
 */
type CoordinatorTestSnapshot = Awaited<
  ReturnType<InitializationCoordinator["start"]>
>;

/**
 * Verifies a failed session snapshot leaves the workspace pending.
 *
 * @remarks
 * Configuration ran, the session failed first, and workspace must not start.
 *
 * @param snapshot - Failed coordinator snapshot to inspect.
 *
 * @param events - Recorded operation events to assert.
 *
 * @returns Nothing; assertions run inside the helper.
 *
 */
function expectFailedSessionSnapshot(
  snapshot: CoordinatorTestSnapshot,
  events: string[],
): void {
  expect(snapshot.status).toBe("failed");
  expect(snapshot.failedOperationId).toBe("session");
  expect(snapshot.progress).toBe(oneThirdProgressPercent);
  expect(
    snapshot.operations.find((operation) => operation.id === "session")?.state,
  ).toBe("failed");
  expect(
    snapshot.operations.find((operation) => operation.id === "workspace")
      ?.state,
  ).toBe("pending");
  expect(events).toEqual(["configuration", "session:1"]);
}

/**
 * Verifies a failing parallel operation aborts and resets its sibling.
 *
 * @remarks
 * The slow operation must return to pending after cancellation.
 *
 * @param snapshot - Failed coordinator snapshot to inspect.
 *
 * @param isSlowAborted - Whether the slow operation observed its abort signal.
 *
 * @returns Nothing; assertions run inside the helper.
 *
 */
function expectFailedSiblingSnapshot(
  snapshot: CoordinatorTestSnapshot,
  isSlowAborted: boolean,
): void {
  expect(snapshot.status).toBe("failed");
  expect(snapshot.failedOperationId).toBe("failing");
  expect(isSlowAborted).toBe(true);
  expect(
    snapshot.operations.find((operation) => operation.id === "slow")?.state,
  ).toBe("pending");
}

/**
 * Event recorded when configuration starts in dependent-operation tests.
 *
 * @remarks
 * The same value is asserted in the resulting event order.
 *
 */
const configurationStartEvent = "configuration:start";
/**
 * Event recorded when session starts in dependent-operation tests.
 *
 * @remarks
 * The same value is asserted in the resulting event order.
 *
 */
const sessionStartEvent = "session:start";

it("starts idle at zero percent with all operations pending", () => {
  const coordinator = new InitializationCoordinator([
    { id: "configuration", run: () => undefined },
    { id: "translations", run: () => undefined },
  ]);

  expect(coordinator.getSnapshot()).toEqual({
    status: "idle",
    operations: [
      { id: "configuration", state: "pending", error: undefined },
      { id: "translations", state: "pending", error: undefined },
    ],
    currentOperationId: undefined,
    failedOperationId: undefined,
    completedOperations: 0,
    requiredOperations: twoOperationCount,
    progress: 0,
  });
});

it("runs dependent operations sequentially and passes completed results", async () => {
  const events: string[] = [];
  const coordinator = new InitializationCoordinator([
    {
      id: "configuration",
      run: () => {
        events.push(configurationStartEvent);
        return { workspaceId: "demo-workspace" };
      },
    },
    {
      id: "session",
      dependsOn: ["configuration"],
      run: (context) => {
        events.push(sessionStartEvent);
        const config = context.getResult(
          "configuration",
        ) as ConfigurationOperationResult;
        return `session:${config.workspaceId}`;
      },
    },
  ]);
  const snapshots: string[] = [];
  coordinator.subscribe(() => {
    const snapshot = coordinator.getSnapshot();
    snapshots.push(
      `${snapshot.status}:${snapshot.currentOperationId ?? "none"}:${snapshot.progress ?? "indeterminate"}`,
    );
  });

  await coordinator.start();

  expect(events).toEqual([configurationStartEvent, sessionStartEvent]);
  expect(snapshots).toContain("running:configuration:0");
  expect(snapshots).toContain(
    "completed:undefined:100".replace("undefined", "none"),
  );
  const finalSnapshot = coordinator.getSnapshot();
  expect(finalSnapshot.status).toBe("completed");
  expect(finalSnapshot.completedOperations).toBe(twoOperationCount);
  expect(finalSnapshot.requiredOperations).toBe(twoOperationCount);
  expect(finalSnapshot.progress).toBe(fullProgressPercent);
  expect(
    finalSnapshot.operations.every(
      (operation) => operation.state === "completed",
    ),
  ).toBe(true);
  expect(finalSnapshot.currentOperationId).toBeUndefined();
});

it("runs independent operations in parallel and advances progress only on completion", async () => {
  const first = createDeferred<string>();
  const second = createDeferred<string>();
  const started: string[] = [];
  const coordinator = new InitializationCoordinator([
    {
      id: "first",
      run: () => {
        started.push("first");
        return first.promise;
      },
    },
    {
      id: "second",
      run: () => {
        started.push("second");
        return second.promise;
      },
    },
  ]);
  const completion = coordinator.start();
  await Promise.resolve();
  await Promise.resolve();

  expect(started).toEqual(["first", "second"]);
  const runningSnapshot = coordinator.getSnapshot();
  expect(runningSnapshot.status).toBe("running");
  expect(runningSnapshot.progress).toBe(0);
  expect(runningSnapshot.currentOperationId).toBe("first");
  expect(
    runningSnapshot.operations.map((operation) => operation.state),
  ).toEqual(["running", "running"]);

  second.resolve("second-result");
  await vi.waitFor(() => {
    expect(coordinator.getSnapshot().completedOperations).toBe(1);
  });
  const halfSnapshot = coordinator.getSnapshot();
  expect(halfSnapshot.status).toBe("running");
  expect(halfSnapshot.progress).toBe(halfProgressPercent);
  expect(halfSnapshot.currentOperationId).toBe("first");

  first.resolve("first-result");
  const finalSnapshot = await completion;
  expect(finalSnapshot.status).toBe("completed");
  expect(finalSnapshot.progress).toBe(fullProgressPercent);
  expect(finalSnapshot.currentOperationId).toBeUndefined();
});

it("marks failures, keeps dependents pending, and retries unfinished work", async () => {
  const events: string[] = [];
  const { coordinator, state } = createRetryingCoordinator(events);

  const failedSnapshot = await coordinator.start();

  expectFailedSessionSnapshot(failedSnapshot, events);

  const finalSnapshot = await coordinator.retry();

  expect(finalSnapshot.status).toBe("completed");
  expect(finalSnapshot.progress).toBe(fullProgressPercent);
  expect(state.attempts).toBe(parallelRetryAttemptCount);
  expect(events).toEqual([
    "configuration",
    "session:1",
    "session:2",
    "workspace",
  ]);
});

it("aborts in-flight siblings when one parallel operation fails and can retry", async () => {
  const slow = createDeferred();
  let slowRunCount = 0;
  let isSlowAborted = false;
  const failing = createDeferred();
  let failCount = 0;
  const coordinator = new InitializationCoordinator([
    {
      id: "slow",
      run: (context) => {
        slowRunCount += 1;
        context.signal.addEventListener("abort", () => {
          isSlowAborted = true;
        });
        const isFirstRun = slowRunCount === 1;
        if (isFirstRun) {
          return slow.promise;
        }
        return Promise.resolve();
      },
    },
    {
      id: "failing",
      run: () => {
        failCount += 1;
        const isFirstFailure = failCount === 1;
        if (isFirstFailure) {
          return failing.promise;
        }
        return Promise.resolve();
      },
    },
  ]);
  const completion = coordinator.start();
  await Promise.resolve();
  await Promise.resolve();
  failing.reject(new Error("boom"));

  const failedSnapshot = await completion;
  expectFailedSiblingSnapshot(failedSnapshot, isSlowAborted);
  slow.resolve();

  const finalSnapshot = await coordinator.retry();
  expect(finalSnapshot.status).toBe("completed");
  expect(slowRunCount).toBe(parallelRetryAttemptCount);
  expect(failCount).toBe(parallelRetryAttemptCount);
});

it("fails timed-out operations and aborts their signal", async () => {
  vi.useFakeTimers();
  let isAborted = false;
  const neverResolves = createDeferred();
  const coordinator = new InitializationCoordinator(
    [
      {
        id: "translations",
        run: (context) => {
          context.signal.addEventListener("abort", () => {
            isAborted = true;
          });
          return neverResolves.promise;
        },
      },
    ],
    { defaultTimeoutMs: coordinatorTimeoutMs },
  );
  const completion = coordinator.start();
  await vi.advanceTimersByTimeAsync(coordinatorTimeoutMs);
  const snapshot = await completion;

  expect(snapshot.status).toBe("failed");
  expect(snapshot.failedOperationId).toBe("translations");
  expect(snapshot.operations[0]?.error).toBeInstanceOf(
    InitializationOperationTimeoutError,
  );
  expect(isAborted).toBe(true);
  expect(snapshot.progress).toBe(0);
});

it("reports indeterminate progress for an empty measurable plan", async () => {
  const coordinator = new InitializationCoordinator([]);
  expect(coordinator.getSnapshot().progress).toBeUndefined();
  const snapshot = await coordinator.start();
  expect(snapshot.status).toBe("completed");
  expect(snapshot.progress).toBeUndefined();
});

it("rejects duplicate ids, unknown dependencies, and dependency cycles", () => {
  const duplicate: readonly InitializationOperationDefinition[] = [
    { id: "same", run: () => undefined },
    { id: "same", run: () => undefined },
  ];
  expect(() => new InitializationCoordinator(duplicate)).toThrow(
    "must be unique",
  );
  expect(
    () =>
      new InitializationCoordinator([
        { id: "a", dependsOn: ["missing"], run: () => undefined },
      ]),
  ).toThrow("depends on unknown operation");
  expect(
    () =>
      new InitializationCoordinator([
        { id: "a", dependsOn: ["b"], run: () => undefined },
        { id: "b", dependsOn: ["a"], run: () => undefined },
      ]),
  ).toThrow("contain a cycle");
});

it("rejects retry outside the failed state and stops notifying unsubscribed listeners", async () => {
  const coordinator = new InitializationCoordinator([
    { id: "configuration", run: () => undefined },
  ]);
  expect(() => coordinator.retry()).toThrow(
    "only be retried after a failed state",
  );
  let notifications = 0;
  const unsubscribe = coordinator.subscribe(() => {
    notifications += 1;
  });
  await coordinator.start();
  const notificationsAfterStart = notifications;
  unsubscribe();
  await coordinator.start();
  expect(notifications).toBe(notificationsAfterStart);
});
