import { applyInitialTheme } from "@nex-ui/react";

import type { SessionPort } from "@/app/contracts/session-port.js";
import { currentSessionQueryKey } from "@/app/hooks/use-current-session-query.js";
import {
  InitializationCoordinator,
  type InitializationOperationDefinition,
} from "@/app/initialization/initialization-coordinator.js";
import { apiModes } from "@/config/app-config-schema.js";
import type { AppConfig } from "@/config/app-config-schema.js";
import { getAppConfig, setRuntimeWorkspaceId } from "@/config/app-config.js";
import { i18nReady } from "@/i18n.js";
import { nexSignVaultTheme } from "@/theme/nexsignvault-theme.js";

import type { QueryClient } from "@tanstack/react-query";

/**
 * Latency options forwarded to the optional development mock backend.
 *
 * @remarks
 * Bounds are validated configuration values supplied when mock mode starts the
 * browser worker.
 *
 */
interface MockBackendLatencyOptions {
  /**
   * Whether randomized response delay is enabled.
   *
   * @remarks
   * Disabled latency options produce immediate mock responses.
   *
   */
  readonly enabled: boolean;
  /**
   * Inclusive minimum delay in milliseconds.
   *
   * @remarks
   * The lower bound applies only when randomized latency is enabled.
   *
   */
  readonly minMs: number;
  /**
   * Inclusive maximum delay in milliseconds.
   *
   * @remarks
   * The upper bound applies only when randomized latency is enabled.
   *
   */
  readonly maxMs: number;
}

/**
 * Dependencies and injectable operations for application initialization.
 *
 * @remarks
 * Presentation consumes the resulting coordinator snapshot and never executes
 * these operations directly. Tests inject deterministic ports and operations.
 *
 */
export interface ApplicationInitializationOptions {
  /**
   * Query client that receives the restored session before the app mounts.
   *
   * @remarks
   * The restored session seeds the cache for the active workspace scope.
   *
   */
  readonly queryClient: QueryClient;
  /**
   * HTTP-backed session restoration and essential initial API operation.
   *
   * @remarks
   * The operation receives the coordinator abort signal for cancellation.
   *
   */
  readonly getCurrentSession: SessionPort["getCurrentSession"];
  /**
   * Validates and returns the application configuration.
   *
   * @remarks
   * Defaults to the cached environment configuration when omitted.
   *
   */
  readonly getConfig?: () => AppConfig;
  /**
   * Awaits translation initialization and language preference resolution.
   *
   * @remarks
   * Defaults to the shared i18n readiness promise when omitted.
   *
   */
  readonly waitForTranslations?: () => Promise<unknown>;
  /**
   * Applies persisted local theme preferences before presentation mounts.
   *
   * @remarks
   * Defaults to applying the Nex UI initial theme when omitted.
   *
   */
  readonly applyPreferences?: () => void | Promise<void>;
  /**
   * Starts the development/demo mock API with validated latency bounds.
   *
   * @remarks
   * Defaults to loading and starting the browser mock backend when omitted.
   *
   */
  readonly startMockBackend?: (
    latency: MockBackendLatencyOptions,
  ) => Promise<void>;
  /**
   * Whether the current build may start the mock backend.
   *
   * @remarks
   * Defaults to a development or explicit demo Vite build check when omitted.
   *
   */
  readonly isDevelopmentOrDemo?: boolean;
  /**
   * Applies the resolved active workspace to runtime request configuration.
   *
   * @remarks
   * Defaults to updating the shared runtime configuration when omitted.
   *
   */
  readonly setWorkspaceId?: (workspaceId: string) => void;
  /**
   * Default timeout applied to initialization operations in milliseconds.
   *
   * @remarks
   * The coordinator default applies when this bound is omitted.
   *
   */
  readonly defaultTimeoutMs?: number | undefined;
}

/**
 * Context supplied to one initialization operation run callback.
 *
 * @remarks
 * The alias derives the context type from the public operation definition
 * contract without exposing coordinator internals.
 *
 */
type InitializationOperationContext = Parameters<
  InitializationOperationDefinition["run"]
>[0];

/**
 * Loads and starts the optional development/demo mock backend.
 *
 * @remarks
 * The mock backend module is loaded dynamically so production builds avoid
 * eagerly evaluating browser worker setup.
 *
 * @param latency - Validated mock-only response delay bounds.
 *
 * @returns Promise resolving once the mock worker and fixtures are ready.
 *
 */
async function startDefaultMockBackend(
  latency: MockBackendLatencyOptions,
): Promise<void> {
  const canStartMockBackend =
    import.meta.env.DEV || import.meta.env.MODE === "demo";
  if (!canStartMockBackend) {
    return;
  }
  const { startMockBackend } =
    await import("@nexsignvault/mock-backend/browser");
  await startMockBackend(latency);
}

/**
 * Applies initial persisted theme preferences through Nex UI.
 *
 * @remarks
 * Preferences are applied before presentation mounts so the first paint uses
 * the resolved theme mode.
 *
 * @returns Nothing; the initial theme is applied synchronously.
 *
 */
function applyDefaultPreferences(): void {
  applyInitialTheme({ defaultMode: "system", theme: nexSignVaultTheme });
}

/**
 * Determines whether the current Vite build can start the mock backend.
 *
 * @remarks
 * Development builds and explicit demo mode builds may start the browser mock
 * backend; production builds never do.
 *
 * @returns Whether the build is a development or explicit demo build.
 *
 */
function isDefaultDevelopmentOrDemo(): boolean {
  return import.meta.env.DEV || import.meta.env.MODE === "demo";
}

/**
 * Creates the run callback for the infrastructure initialization operation.
 *
 * @remarks
 * The mock backend starts only for mock API mode in development or demo builds
 * and awaits readiness before dependent session restoration starts.
 *
 * @param startMockBackend - Resolved mock backend starter.
 *
 * @param isDevelopmentOrDemo - Whether the build may start the mock backend.
 *
 * @returns Run callback that starts optional mock infrastructure.
 *
 */
function createInfrastructureRun(
  startMockBackend: (latency: MockBackendLatencyOptions) => Promise<void>,
  isDevelopmentOrDemo: boolean,
): (context: InitializationOperationContext) => Promise<void> {
  return async (context) => {
    const config = context.getResult("configuration") as AppConfig;
    const isMockApiMode = config.apiMode === apiModes.mock;
    const shouldStartMockBackend = isMockApiMode && isDevelopmentOrDemo;
    if (shouldStartMockBackend) {
      await startMockBackend(config.mockLatency);
    }
  };
}

/**
 * Applies the restored session to runtime workspace configuration and cache.
 *
 * @remarks
 * The operation sets the active workspace identifier and seeds the session
 * query cache for that workspace before returning the identifier.
 *
 * @param context - Operation context holding completed dependency results.
 *
 * @param options - Application options containing the query client.
 *
 * @param setWorkspaceId - Resolved workspace runtime setter.
 *
 * @returns Active workspace identifier reported as the operation result.
 *
 */
function runWorkspaceOperation(
  context: InitializationOperationContext,
  options: ApplicationInitializationOptions,
  setWorkspaceId: (workspaceId: string) => void,
): string {
  const session = context.getResult("session") as Awaited<
    ReturnType<SessionPort["getCurrentSession"]>
  >;
  const workspaceId = session.activeWorkspace.id;
  setWorkspaceId(workspaceId);
  options.queryClient.setQueryData(
    currentSessionQueryKey(workspaceId),
    session,
  );
  return workspaceId;
}

/**
 * Creates the real application initialization operation plan.
 *
 * @remarks
 * Preferences, configuration, and translations run in parallel; the optional
 * mock backend starts after configuration; session restoration starts after
 * configuration and infrastructure; workspace context resolves after session
 * restoration and seeds the session query cache. Nonessential background data
 * requests are intentionally excluded from blocking startup.
 *
 * @param options - Application ports, query client, and injectable operations.
 *
 * @returns An initialization coordinator ready to start or observe.
 *
 */
export function createApplicationInitialization(
  options: ApplicationInitializationOptions,
): InitializationCoordinator {
  const getConfig = options.getConfig ?? getAppConfig;
  const waitForTranslations = options.waitForTranslations ?? (() => i18nReady);
  const applyPreferences = options.applyPreferences ?? applyDefaultPreferences;
  const startMockBackend = options.startMockBackend ?? startDefaultMockBackend;
  const isDevelopmentOrDemo =
    options.isDevelopmentOrDemo ?? isDefaultDevelopmentOrDemo();
  const setWorkspaceId = options.setWorkspaceId ?? setRuntimeWorkspaceId;
  const infrastructureRun = createInfrastructureRun(
    startMockBackend,
    isDevelopmentOrDemo,
  );
  const operations: readonly InitializationOperationDefinition[] = [
    {
      id: "preferences",
      run: () => applyPreferences(),
    },
    {
      id: "configuration",
      run: () => getConfig(),
    },
    {
      id: "translations",
      run: () => waitForTranslations(),
    },
    {
      id: "infrastructure",
      dependsOn: ["configuration"],
      run: infrastructureRun,
    },
    {
      id: "session",
      dependsOn: ["configuration", "infrastructure"],
      run: (context) => options.getCurrentSession(context.signal),
    },
    {
      id: "workspace",
      dependsOn: ["session"],
      run: (context) => runWorkspaceOperation(context, options, setWorkspaceId),
    },
  ];
  return new InitializationCoordinator(operations, {
    defaultTimeoutMs: options.defaultTimeoutMs,
  });
}
