import { Button, SplashScreen, useTheme } from "@nex-ui/react";

import { startupMessages } from "@/i18n.js";

import type { ReactNode } from "react";

/**
 * Resolves the localized startup message for the current operation.
 *
 * @remarks
 * Unknown or absent operation identifiers fall back to the general startup
 * message shared by all startup states.
 *
 * @param stage - Current initialization operation identifier, when running.
 *
 * @returns Localized stage message or the general startup message.
 *
 */
function getStartupStageMessage(stage: string | undefined): string {
  const stageMessages: Readonly<Record<string, string>> =
    startupMessages.stages;
  const hasStage = stage !== undefined;
  if (hasStage) {
    return stageMessages[stage] ?? startupMessages.starting;
  }
  return startupMessages.starting;
}

/**
 * Renders the startup surface from observable initialization state.
 *
 * @remarks
 * Initialization failures replace measured or indeterminate progress with a
 * consumer-owned retry action. The component never executes initialization work.
 *
 * @param props - Startup state, progress, stage, content, and retry action.
 *
 * @param props.children - Application content shown when startup has finished.
 *
 * @param props.errorMessage - Optional localized explanation of a failure.
 *
 * @param props.failed - Whether startup failed or exceeded its time limit.
 *
 * @param props.onRetry - Retries failed or unfinished initialization.
 *
 * @param props.progress - Measured task-completion percentage, or undefined for indeterminate feedback.
 *
 * @param props.ready - Whether the application can be displayed.
 *
 * @param props.stage - Current initialization operation identifier.
 *
 * @returns The usable application and its transitioning startup surface.
 *
 */
export function StartupExperience({
  children,
  errorMessage,
  failed,
  onRetry,
  progress,
  ready,
  stage,
}: {
  /**
   * Application shell rendered when essential startup finishes.
   *
   * @remarks Unrelated background requests can continue after the shell appears.
   *
   */
  readonly children?: ReactNode;
  /**
   * Localized explanation of the failed dependency.
   *
   * @remarks The default describes a general application startup failure.
   *
   */
  readonly errorMessage?: string;
  /**
   * Whether essential initialization failed or timed out.
   *
   * @remarks Failures replace progress with a localized recovery action.
   *
   */
  readonly failed: boolean;
  /**
   * Retries failed or unfinished initialization operations.
   *
   * @remarks The bootstrap coordinator controls the actual retry mechanism.
   *
   */
  readonly onRetry: () => void;
  /**
   * Measured task-completion percentage from the initialization coordinator.
   *
   * @remarks Omitting it selects indeterminate progress.
   *
   */
  readonly progress?: number;
  /**
   * Whether essential startup dependencies are ready.
   *
   * @remarks Readiness dismisses the splash without delaying the shell.
   *
   */
  readonly ready: boolean;
  /**
   * Current initialization operation identifier for the localized stage message.
   *
   * @remarks Missing or unknown identifiers fall back to the startup message.
   *
   */
  readonly stage?: string;
}) {
  const { resolvedTheme } = useTheme();
  const message = getStartupStageMessage(stage);
  const hasProgress = progress !== undefined;
  return (
    <>
      {children}
      <SplashScreen
        appName="NexSignVault"
        logo={
          <img
            alt=""
            height={48}
            src={`/branding/nexsignvault-icon-${resolvedTheme}.svg`}
            width={48}
          />
        }
        message={message}
        {...(hasProgress ? { progress } : {})}
        visible={!ready}
      >
        {failed ? (
          <div role="alert">
            <p>{errorMessage ?? startupMessages.startupError}</p>
            <Button onClick={onRetry}>{startupMessages.retry}</Button>
          </div>
        ) : undefined}
      </SplashScreen>
    </>
  );
}
