import { useCallback, useEffect, useSyncExternalStore } from "react";

import { StartupExperience } from "@/app/components/StartupExperience.js";
import type { InitializationCoordinator } from "@/app/initialization/initialization-coordinator.js";

import type { ReactNode } from "react";

/**
 * Properties for the application startup container.
 *
 * @remarks
 * The container depends only on the coordinator's observable contract and a
 * renderer for the application shell.
 *
 */
export interface ApplicationStartupProps {
  /**
   * Observable initialization coordinator that owns startup operations.
   *
   * @remarks
   * The container subscribes to its immutable startup snapshot.
   *
   */
  readonly coordinator: InitializationCoordinator;
  /**
   * Returns the application element mounted after all operations complete.
   *
   * @remarks
   * The renderer runs only when the coordinator reports completion.
   *
   */
  readonly renderApplication: () => ReactNode;
}

/**
 * Connects observable initialization state to the startup presentation.
 *
 * @remarks
 * The container starts the coordinator after initial render, subscribes to its
 * immutable snapshot, mounts the application only when initialization completes,
 * and passes recovery actions without executing initialization operations itself.
 *
 * @param props - Initialization coordinator and application renderer.
 *
 * @param props.coordinator - Observable coordinator that owns startup operations.
 *
 * @param props.renderApplication - Returns the application element mounted after completion.
 *
 * @returns The startup surface and, when ready, the mounted application.
 *
 */
export function ApplicationStartup({
  coordinator,
  renderApplication,
}: ApplicationStartupProps) {
  const subscribe = useCallback(
    (listener: () => void) => coordinator.subscribe(listener),
    [coordinator],
  );
  const getSnapshot = useCallback(
    () => coordinator.getSnapshot(),
    [coordinator],
  );
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    const isIdle = snapshot.status === "idle";
    if (isIdle) {
      void coordinator.start();
    }
  }, [coordinator, snapshot.status]);

  const isReady = snapshot.status === "completed";
  const isFailed = snapshot.status === "failed";
  const stage = snapshot.currentOperationId;
  const hasProgress = snapshot.progress !== undefined;
  const hasStage = stage !== undefined;

  /**
   * Retries failed or unfinished initialization operations.
   *
   * @remarks
   * Retry is ignored unless the observable coordinator reports a failure.
   *
   * @returns Nothing; delegates the retry request to the coordinator.
   *
   */
  function retryInitialization(): void {
    const canRetry = coordinator.getSnapshot().status === "failed";
    if (canRetry) {
      void coordinator.retry();
    }
  }

  return (
    <StartupExperience
      failed={isFailed}
      onRetry={retryInitialization}
      {...(hasProgress ? { progress: snapshot.progress } : {})}
      ready={isReady}
      {...(hasStage ? { stage } : {})}
    >
      {isReady ? renderApplication() : undefined}
    </StartupExperience>
  );
}
