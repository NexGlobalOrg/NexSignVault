import { QueryClient } from "@tanstack/react-query";
import { vi } from "vitest";

import {
  createApplicationInitialization,
  type ApplicationInitializationOptions,
} from "@/app/initialization/application-initialization.js";
import { InitializationCoordinator } from "@/app/initialization/initialization-coordinator.js";
import type { AppConfig } from "@/config/app-config-schema.js";
import { CURRENT_SESSION_FIXTURE } from "@/test-fixtures/current-session.js";

/**
 * Fully completed initialization progress percentage.
 *
 * @remarks
 * Terminal snapshots report this value when every required operation succeeds.
 *
 */
export const fullProgressPercent = 100;
/**
 * Count of required operations in the default initialization test plan.
 *
 * @remarks
 * Both completed and total operation counts assert this plan size.
 *
 */
export const defaultRequiredOperationCount = 6;
/**
 * Completed operation count while translations remain pending.
 *
 * @remarks
 * Four earlier stages finish before translations settle.
 *
 */
export const completedBeforeTranslations = 5;
/**
 * Progress reported once the configuration operation completes.
 *
 * @remarks
 * The session and workspace stages remain pending at this point.
 *
 */
export const progressAfterConfiguration = 83;
/**
 * Completed operation count before the session operation settles.
 *
 * @remarks
 * Configuration, translations, and infrastructure have completed.
 *
 */
export const completedBeforeSession = 4;
/**
 * Progress reported before the session operation completes.
 *
 * @remarks
 * Four of six operations have completed at this stage.
 *
 */
export const progressBeforeSessionCompletion = 67;
/**
 * Simulated session latency used for delayed startup tests.
 *
 * @remarks
 * Fake timers advance this delay before the session resolves.
 *
 */
export const delayedSessionLatencyMs = 250;
/**
 * Fake clock advance before the delayed session operation settles.
 *
 * @remarks
 * Advancing this duration leaves the session operation running.
 *
 */
export const sessionStartAdvanceMs = 100;
/**
 * Fake clock advance remaining before the delayed session resolves.
 *
 * @remarks
 * It completes the delayed session stage after the initial advance.
 *
 */
export const remainingSessionAdvanceMs = 149;
/**
 * Short simulated session latency used by the latency comparison test.
 *
 * @remarks
 * The short and long measurements prove latency affects elapsed time.
 *
 */
export const shortSessionLatencyMs = 100;
/**
 * Long simulated session latency used by the latency comparison test.
 *
 * @remarks
 * It runs four times longer than the short measurement.
 *
 */
export const longSessionLatencyMs = 400;
/**
 * Timeout bound used by the stalled operation test.
 *
 * @remarks
 * The coordinator aborts the stalled session at this bound.
 *
 */
export const stalledOperationTimeoutMs = 100;
/**
 * Expected session attempt count after one retry.
 *
 * @remarks
 * The failed session runs once more during retry.
 *
 */
export const sessionAttemptsAfterRetry = 2;
/**
 * Count of operations in two-operation coordinator scenarios.
 *
 * @remarks
 * These scenarios assert both completed and required operation totals.
 *
 */
export const twoOperationCount = 2;
/**
 * Progress reported when half of a two-operation plan completes.
 *
 * @remarks
 * Parallel completion tests use this midpoint value.
 *
 */
export const halfProgressPercent = 50;
/**
 * Progress reported when one of three operations completes.
 *
 * @remarks
 * Failure scenarios leave dependents pending at this value.
 *
 */
export const oneThirdProgressPercent = 33;
/**
 * Default timeout bound used by coordinator timeout tests.
 *
 * @remarks
 * Fake timers advance this duration to trigger the timeout failure.
 *
 */
export const coordinatorTimeoutMs = 100;
/**
 * Expected attempt count after a parallel-failure retry.
 *
 * @remarks
 * Both failed and aborted operations run once more during retry.
 *
 */
export const parallelRetryAttemptCount = 2;

/**
 * Represents a promise with externally callable resolution controls.
 *
 * @remarks
 * Tests resolve or reject the promise at deterministic points.
 *
 * @typeParam T - Value produced by the deferred promise.
 *
 */
export interface Deferred<T> {
  /**
   * Promise settled by the exposed controls.
   *
   * @remarks
   * Callers await this promise to observe completion.
   *
   */
  readonly promise: Promise<T>;
  /**
   * Rejects the deferred promise with the supplied reason.
   *
   * @remarks
   * Used to simulate failed asynchronous operations.
   *
   */
  readonly reject: (reason?: unknown) => void;
  /**
   * Resolves the deferred promise with the supplied value.
   *
   * @remarks
   * Used to complete operations after progress assertions.
   *
   */
  readonly resolve: (value: T) => void;
}

/**
 * Creates a controllable promise for deterministic async tests.
 *
 * @remarks
 * The Promise executor initializes both controls before the deferred value is
 * returned, so callers can settle it explicitly.
 *
 * @typeParam T - Value produced by the deferred promise.
 *
 * @returns Deferred promise and its resolver/rejecter.
 *
 */
export function createDeferred<T = void>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });
  return { promise, reject, resolve };
}

/**
 * Primary mock-mode configuration used by initialization tests.
 *
 * @remarks
 * Latency bounds exercise deterministic startup stages with fake timers.
 *
 */
export const mockConfig = {
  apiMode: "mock",
  locale: "pt-BR",
  mockLatency: { enabled: true, maxMs: 400, minMs: 100 },
  workspaceId: "demo-workspace",
} satisfies AppConfig;

/**
 * HTTP-mode configuration used by initialization tests.
 *
 * @remarks
 * HTTP mode skips mock backend startup during initialization.
 *
 */
export const httpConfig: AppConfig = {
  apiBaseUrl: "https://api.example.test",
  apiMode: "http",
  locale: "pt-BR",
  workspaceId: "workspace-a",
};

/**
 * Creates deterministic application initialization options.
 *
 * @param overrides - Operation overrides for the test scenario.
 *
 * @remarks
 * Every operation spy resolves successfully unless the scenario overrides it.
 *
 * @returns Complete options and observable test spies.
 *
 */
function createOptions(
  overrides: Partial<ApplicationInitializationOptions> = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: 0, retry: false, staleTime: 0 } },
  });
  const applyPreferences = vi.fn();
  const getConfig = vi.fn(() => mockConfig);
  const waitForTranslations = vi.fn(() => Promise.resolve());
  const startMockBackend = vi.fn(() => Promise.resolve());
  const setWorkspaceId = vi.fn();
  const getCurrentSession = vi.fn(() =>
    Promise.resolve(CURRENT_SESSION_FIXTURE),
  );
  const options: ApplicationInitializationOptions = {
    applyPreferences,
    defaultTimeoutMs: 5_000,
    getConfig,
    getCurrentSession,
    isDevelopmentOrDemo: true,
    queryClient,
    setWorkspaceId,
    startMockBackend,
    waitForTranslations,
    ...overrides,
  };
  return {
    applyPreferences,
    getConfig,
    getCurrentSession,
    options,
    queryClient,
    setWorkspaceId,
    startMockBackend,
    waitForTranslations,
  };
}

/**
 * Creates application initialization with test options.
 *
 * @param overrides - Operation overrides for the test scenario.
 *
 * @remarks
 * The coordinator uses the same deterministic options as the spy bundle.
 *
 * @returns Coordinator and observable test spies.
 *
 */
export function createCoordinator(
  overrides: Partial<ApplicationInitializationOptions> = {},
) {
  const context = createOptions(overrides);
  return {
    ...context,
    coordinator: createApplicationInitialization(context.options),
  };
}

/**
 * Advances fake timers while flushing pending promise microtasks.
 *
 * @param coordinator - Coordinator whose completion is observed.
 *
 * @param milliseconds - Time to advance in milliseconds.
 *
 * @remarks
 * The helper lets latency tests observe progress between timer advances.
 *
 * @returns Whether the coordinator reached a terminal state.
 *
 */
export async function advanceWhileTracking(
  coordinator: InitializationCoordinator,
  milliseconds: number,
): Promise<boolean> {
  await vi.advanceTimersByTimeAsync(milliseconds);
  const status = coordinator.getSnapshot().status;
  return status === "completed" || status === "failed";
}

/**
 * Creates a coordinator whose session operation fails once before retrying.
 *
 * @remarks
 * Configuration runs first, the session fails on the first attempt, and the
 * workspace waits for a successful session retry.
 *
 * @param events - Event log shared with operation closures.
 *
 * @returns Coordinator and mutable attempt state observed by assertions.
 *
 */
export function createRetryingCoordinator(events: string[]) {
  const state = { attempts: 0 };
  const coordinator = new InitializationCoordinator([
    {
      id: "configuration",
      run: () => {
        events.push("configuration");
        return "config";
      },
    },
    {
      id: "session",
      dependsOn: ["configuration"],
      run: () => {
        state.attempts += 1;
        events.push(`session:${state.attempts}`);
        const isFirstAttempt = state.attempts === 1;
        if (isFirstAttempt) {
          return Promise.reject(new Error("session unavailable"));
        }
        return "session";
      },
    },
    {
      id: "workspace",
      dependsOn: ["session"],
      run: () => {
        events.push("workspace");
        return "workspace";
      },
    },
  ]);
  return { coordinator, state };
}

/**
 * Resolved configuration operation payload used by dependent-operation tests.
 *
 * @remarks
 * The configuration operation returns a workspace identifier for dependents.
 *
 */
export interface ConfigurationOperationResult {
  /**
   * Workspace selected by the configuration operation.
   *
   * @remarks
   * Dependent session operations include it in their result.
   *
   */
  readonly workspaceId: string;
}
