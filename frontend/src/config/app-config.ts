import type { ValidationIssue } from "@nexsignvault/validation";
import { createZodValidator } from "@nexsignvault/validation/zod";

import {
  appConfigDefaults,
  appConfigSchema,
  apiModes,
  type AppConfig,
} from "@/config/app-config-schema.js";

/**
 * Adapts the configuration schema to the shared validation interface.
 *
 * @remarks
 * Parsing uses its validation result to report configuration issues.
 *
 */
const validateAppConfig = createZodValidator(appConfigSchema);
/**
 * Caches validated settings so all adapters share one immutable configuration.
 *
 * @remarks
 * It remains undefined until the application bootstrap requests configuration.
 *
 */
let cachedAppConfig: AppConfig | undefined;

/**
 * Reads the application settings exposed by Vite.
 *
 * @remarks
 * Values remain unvalidated until passed to the configuration parser.
 *
 * @returns The raw API mode, base URL, and locale settings.
 *
 */
function getRawAppConfig(): unknown {
  const environment = import.meta.env as Readonly<Record<string, unknown>>;
  const apiMode = environment["VITE_API_MODE"];
  const rawConfig: Record<string, unknown> = {
    apiMode,
    locale: environment["VITE_APP_LOCALE"],
  };
  const apiBaseUrl = environment["VITE_API_BASE_URL"];
  const workspaceId = environment["VITE_WORKSPACE_ID"];

  const hasApiBaseUrl = apiBaseUrl !== undefined;
  if (hasApiBaseUrl) {
    rawConfig["apiBaseUrl"] = apiBaseUrl;
  }
  const hasWorkspaceId = workspaceId !== undefined;
  if (hasWorkspaceId) {
    rawConfig["workspaceId"] = workspaceId;
  }

  const isMockApiMode = apiMode === apiModes.mock;
  if (!isMockApiMode) {
    return rawConfig;
  }

  return {
    ...rawConfig,
    mockLatency: {
      enabled: environment["VITE_MOCK_LATENCY_ENABLED"],
      maxMs: environment["VITE_MOCK_LATENCY_MAX_MS"],
      minMs: environment["VITE_MOCK_LATENCY_MIN_MS"],
    },
  };
}

/**
 * Formats validation issues for a startup error.
 *
 * @remarks
 * Each issue contributes its field and error code in the original order.
 *
 * @param issues - Configuration validation issues to summarize.
 *
 * @returns A message containing the field and code pairs.
 *
 */
function formatConfigurationErrors(issues: readonly ValidationIssue[]): string {
  const errorCodes = issues.map((issue) => `${issue.field}:${issue.errorCode}`);
  return `Invalid application configuration: ${errorCodes.join(", ")}`;
}

/**
 * Validates raw application settings.
 *
 * @remarks
 * Successful parsing applies defaults defined by the configuration schema.
 *
 * @param input - Untrusted configuration values.
 *
 * @returns The validated configuration.
 *
 * @throws {Error} If configuration validation reports any issues.
 *
 */
function parseAppConfig(input: unknown): AppConfig {
  const result = validateAppConfig.validate(input);
  const isConfigurationValid = result.success;

  if (!isConfigurationValid) {
    throw new Error(formatConfigurationErrors(result.issues));
  }

  return result.data;
}

/**
 * Resolves and caches validated configuration on first access.
 *
 * @remarks
 * Invalid environment settings throw when the app bootstraps, allowing its
 * localized startup error path to render before application components mount.
 *
 * @returns The validated environment configuration.
 *
 */
export function getAppConfig(): AppConfig {
  return (cachedAppConfig ??= parseAppConfig(getRawAppConfig()));
}

/**
 * Updates the runtime workspace scope shared by application HTTP adapters.
 *
 * @remarks
 * It preserves validated configuration values while switching only the active
 * workspace identifier used by subsequent requests and cache scopes.
 *
 * @param workspaceId - Workspace selected from the validated session response.
 *
 * @returns Nothing; future adapter reads use the updated immutable configuration.
 *
 */
export function setRuntimeWorkspaceId(workspaceId: string): void {
  const current = getAppConfig();
  cachedAppConfig = { ...current, workspaceId };
}

/**
 * Constructs the envelope API endpoint for the configured mode.
 *
 * @remarks
 * Mock mode uses the browser origin; HTTP mode resolves the API path against
 * the configured base URL.
 *
 * @returns The absolute envelope endpoint URL.
 *
 */
export function getEnvelopeApiUrl(): string {
  const config = getAppConfig();
  const isMockApiMode = config.apiMode === apiModes.mock;

  if (isMockApiMode) {
    return new URL(
      `${appConfigDefaults.mockApiBaseUrl}/envelopes`,
      window.location.origin,
    ).toString();
  }

  return new URL("/api/envelopes", config.apiBaseUrl).toString();
}

/**
 * Constructs the versioned envelope collection endpoint.
 *
 * @remarks
 * Mock mode targets the browser origin; HTTP mode targets the configured API.
 *
 * @returns The absolute envelope list endpoint URL.
 *
 */
export function getEnvelopeListApiUrl(): string {
  const config = getAppConfig();
  const isMockApiMode = config.apiMode === apiModes.mock;

  if (isMockApiMode) {
    return new URL(
      `${appConfigDefaults.mockApiBaseUrl}/v1/envelopes`,
      window.location.origin,
    ).toString();
  }

  return new URL("/api/v1/envelopes", config.apiBaseUrl).toString();
}

/**
 * Constructs the versioned document collection endpoint.
 *
 * @remarks
 * Documents use the same configured API origin as the envelope collection.
 *
 * @returns The absolute workspace document endpoint URL.
 *
 */
export function getDocumentApiUrl(): string {
  return new URL("/api/v1/documents", getEnvelopeListApiUrl()).toString();
}

/**
 * Constructs the versioned workspace global-search endpoint.
 *
 * @remarks
 * Mock mode targets the browser origin; HTTP mode targets the configured API.
 *
 * @returns The absolute global-search endpoint URL.
 *
 */
export function getGlobalSearchApiUrl(): string {
  const config = getAppConfig();
  const isMockApiMode = config.apiMode === apiModes.mock;

  if (isMockApiMode) {
    return new URL(
      `${appConfigDefaults.mockApiBaseUrl}/v1/search`,
      window.location.origin,
    ).toString();
  }

  return new URL("/api/v1/search", config.apiBaseUrl).toString();
}
