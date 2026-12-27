import { MotionProvider, ThemeProvider } from "@nex-ui/react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { ApplicationStartup } from "@/app/components/ApplicationStartup.js";
import {
  InitializationCoordinator,
  type InitializationOperationDefinition,
} from "@/app/initialization/initialization-coordinator.js";
import { startupMessages } from "@/i18n.js";

import type { ReactNode } from "react";

/**
 * Accessible text rendered by the mocked ready application.
 *
 * @remarks
 * The same label is asserted before and after startup completion.
 *
 */
const applicationReadyLabel = "Application ready";
/**
 * Progress value reported once every required operation completes.
 *
 * @remarks
 * Completion is derived from the coordinator's completed operation count.
 *
 */
const completedProgress = 100;
/**
 * Attempt count expected after one failure and one successful retry.
 *
 * @remarks
 * Only the unfinished operation is executed again.
 *
 */
const attemptsAfterRetry = 2;
/**
 * Creates a controllable promise for startup operation tests.
 *
 * @remarks
 * The deferred exposes resolve and reject controls so startup operations can
 * complete or fail at a controlled point in each scenario. The promise
 * executor assigns both controls synchronously.
 *
 * @typeParam T - Resolved value type of the deferred promise.
 *
 * @returns Deferred promise with resolve and reject callbacks.
 *
 */
function createDeferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });
  return { promise, reject, resolve };
}

/**
 * Renders ApplicationStartup inside theme and reduced-motion providers.
 *
 * @remarks
 * The providers supply the theme and reduced-motion context required by the
 * startup surface without persisting theme state.
 *
 * @param coordinator - Coordinator observed by the startup container.
 *
 * @param renderApplication - Application renderer shown after completion.
 *
 * @returns Testing Library render result.
 *
 */
function renderApplicationStartup(
  coordinator: InitializationCoordinator,
  renderApplication: () => ReactNode,
) {
  return render(
    <ThemeProvider storage={null}>
      <MotionProvider mode="reduced">
        <ApplicationStartup
          coordinator={coordinator}
          renderApplication={renderApplication}
        />
      </MotionProvider>
    </ThemeProvider>,
  );
}

afterEach(cleanup);

it("starts at zero, reflects stage progress, and mounts the app only after completion", async () => {
  const translations = createDeferred();
  const session = createDeferred();
  const operations: readonly InitializationOperationDefinition[] = [
    {
      id: "translations",
      run: () => translations.promise,
    },
    {
      id: "session",
      dependsOn: ["translations"],
      run: () => session.promise,
    },
  ];
  const coordinator = new InitializationCoordinator(operations);
  renderApplicationStartup(coordinator, () => (
    <div>{applicationReadyLabel}</div>
  ));

  expect(screen.getByRole("progressbar")).toHaveAttribute("value", "0");
  expect(screen.getByRole("status")).toHaveTextContent(
    startupMessages.stages.translations,
  );
  expect(screen.queryByText(applicationReadyLabel)).toBeNull();

  translations.resolve();
  await waitFor(() => {
    expect(screen.getByRole("status")).toHaveTextContent(
      startupMessages.stages.session,
    );
  });
  expect(screen.getByRole("progressbar")).toHaveAttribute("value", "50");
  expect(screen.queryByText(applicationReadyLabel)).toBeNull();

  session.resolve();
  await waitFor(() => {
    expect(screen.getByText(applicationReadyLabel)).toBeVisible();
  });
  expect(readProgress(coordinator)).toBe(completedProgress);
  await waitFor(() => {
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});

it("shows recovery on failure and retries only unfinished operations", async () => {
  let attempts = 0;
  const retryable = createDeferred();
  const coordinator = new InitializationCoordinator([
    {
      id: "session",
      run: () => {
        attempts += 1;
        const isFirstAttempt = attempts === 1;
        if (isFirstAttempt) return retryable.promise;
        return Promise.resolve();
      },
    },
  ]);
  renderApplicationStartup(coordinator, () => (
    <div>{applicationReadyLabel}</div>
  ));

  retryable.reject(new Error("network failed"));
  await waitFor(() => {
    expect(screen.getByRole("alert")).toHaveTextContent(
      startupMessages.startupError,
    );
  });
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  expect(screen.queryByText(applicationReadyLabel)).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: startupMessages.retry }));
  await waitFor(() => {
    expect(screen.getByText(applicationReadyLabel)).toBeVisible();
  });
  expect(attempts).toBe(attemptsAfterRetry);
  expect(readProgress(coordinator)).toBe(completedProgress);
});

it("passes retry callbacks through the observable snapshot only", async () => {
  const failure = vi.fn(() => Promise.reject(new Error("failed")));
  const coordinator = new InitializationCoordinator([
    { id: "configuration", run: failure },
  ]);
  renderApplicationStartup(coordinator, () => (
    <div>{applicationReadyLabel}</div>
  ));

  await waitFor(() => {
    expect(screen.getByRole("alert")).toBeVisible();
  });
  expect(coordinator.getSnapshot().failedOperationId).toBe("configuration");
  expect(coordinator.getSnapshot().progress).toBeLessThan(completedProgress);
  expect(screen.queryByText(applicationReadyLabel)).toBeNull();
});

/**
 * Reads coordinator progress from its current snapshot.
 *
 * @remarks
 * The helper centralizes snapshot access so each scenario asserts measured
 * progress from the same observable state.
 *
 * @param coordinator - Coordinator whose snapshot is checked.
 *
 * @returns Measured progress value.
 *
 */
function readProgress(
  coordinator: InitializationCoordinator,
): number | undefined {
  return coordinator.getSnapshot().progress;
}
